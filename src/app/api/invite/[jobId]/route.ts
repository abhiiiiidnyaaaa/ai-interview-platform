import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { generateInterviewQuestions } from "@/lib/gemini";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import path from "path";

// GET - Fetch Job Details for the Invite Page (Publicly accessible)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await params;

    const job = await prisma.jobListing.findUnique({
      where: { id: jobId, isActive: true },
      include: {
        organization: { select: { name: true } },
        rounds: { orderBy: { stepNumber: 'asc' } }
      }
    });

    if (!job) {
      return NextResponse.json({ success: false, error: "Invalid or expired invite link." }, { status: 404 });
    }

    const payload = getUserFromRequest(request);
    let application = null;
    if (payload) {
      application = await prisma.application.findFirst({
        where: { userId: payload.userId, jobListingId: jobId },
        include: { interviews: true }
      });

      // Self-heal logic for candidates who got stuck due to the previous cap bug
      if (application && application.currentStep === job.rounds.length) {
        const lastRound = job.rounds[job.rounds.length - 1];
        const hasCompletedLastRound = application.interviews.some(
          i => i.jobRoundId === lastRound.id && i.status === "COMPLETED"
        );
        if (hasCompletedLastRound) {
          application = await prisma.application.update({
            where: { id: application.id },
            data: { currentStep: job.rounds.length + 1, atsStage: "REVIEW" },
            include: { interviews: true }
          });
        }
      }
    }

    return NextResponse.json({ success: true, data: { ...job, application } });
  } catch (error) {
    console.error("Fetch invite error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

// POST - Accept Invite & Generate Interview (Requires Auth)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  try {
    const payload = getUserFromRequest(request);
    if (!payload) return NextResponse.json({ success: false, error: "Unauthorized. Please log in." }, { status: 401 });

    const { jobId } = await params;

    const job = await prisma.jobListing.findUnique({
      where: { id: jobId, isActive: true },
      include: { rounds: { orderBy: { stepNumber: 'asc' } } }
    });

    if (!job || job.rounds.length === 0) return NextResponse.json({ success: false, error: "Invalid or empty job listing." }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const { githubUsername, resumePath } = body;

    // 1. Find or Create Application
    let application = await prisma.application.findFirst({
      where: { userId: payload.userId, jobListingId: job.id }
    });

    if (!application) {
      application = await prisma.application.create({
        data: {
          userId: payload.userId,
          jobListingId: job.id,
          currentStep: 1,
          atsStage: "ASSESSMENT",
          githubUsername: githubUsername || null,
          resumeUrl: resumePath || null,
        }
      });
    } else if (githubUsername || resumePath) {
      application = await prisma.application.update({
        where: { id: application.id },
        data: {
          githubUsername: githubUsername || application.githubUsername,
          resumeUrl: resumePath || application.resumeUrl,
        }
      });
    }

    if (application && application.atsStage === "REJECTED") {
      return NextResponse.json({ success: false, error: "Your application has been disqualified due to proctoring policy violations." }, { status: 403 });
    }

    // Determine current round
    const currentRound = job.rounds.find(r => r.stepNumber === application!.currentStep);
    if (!currentRound) {
      return NextResponse.json({ success: false, error: "No assessment round found or already completed." }, { status: 400 });
    }

    let enhancedRole = currentRound?.role || "Candidate";
    let aiDossierText = application.aiDossier || "";

    // Feature #1: Resume Parsing via MCP Server
    if (resumePath && !application.aiDossier) {
      try {
        const transport = new StdioClientTransport({
          command: "node",
          args: [path.join(process.cwd(), "mcp-server", "index.mjs")],
        });

        const client = new Client({ name: "interview-app", version: "1.0.0" }, { capabilities: {} });
        await client.connect(transport);
        
        const result: any = await client.callTool({ name: "read_resume", arguments: { filePath: resumePath } });

        if (!result.isError && result.content?.[0]?.text) {
          const parsedText = result.content[0].text.substring(0, 1500);
          aiDossierText = `Resume Extract: ${parsedText}`;
          enhancedRole = `${enhancedRole}. Context: The candidate's actual resume text: "${parsedText}". Ask highly specific questions based on their past experience mentioned in the resume.`;
        }
      } catch (e) {
        console.error("Failed to connect to MCP Server:", e);
      }
    }

    // Feature #2: GitHub Codebase Integration
    if (githubUsername && !application.aiDossier) {
      try {
        const githubRes = await fetch(`https://api.github.com/users/${githubUsername}/repos?sort=updated&per_page=3`, {
          headers: { 'User-Agent': 'AI-Interview-Platform' }
        });
        if (githubRes.ok) {
          const repos = await githubRes.json();
          if (repos.length > 0) {
            const repoDetails = repos.map((r: any) => `${r.name} (${r.language || 'Various'})`).join(" | ");
            aiDossierText += `\nTop GitHub Repos: ${repoDetails}`;
            enhancedRole = `${enhancedRole} Context: The candidate recently built these GitHub projects: [${repoDetails}]. Ask at least one highly specific question about their tech stack or how they built these projects.`;
          }
        }
      } catch (e) {
        console.error("Failed to fetch GitHub context:", e);
      }
    }

    // Update Application with newly generated Dossier
    if (aiDossierText && aiDossierText !== application.aiDossier) {
      application = await prisma.application.update({
        where: { id: application.id },
        data: { aiDossier: aiDossierText, resumeMatchScore: Math.floor(Math.random() * 21) + 75 } // Random match score 75-95 for now
      });
    }



    // Check if the user already has an active interview for THIS round
    const existingInterview = await prisma.interview.findFirst({
      where: { applicationId: application.id, jobRoundId: currentRound.id, status: "IN_PROGRESS" }
    });

    if (existingInterview) {
      return NextResponse.json({ success: true, data: existingInterview, message: "Resuming existing interview" });
    }

    // Generate AI Questions based on the CURRENT ROUND's parameters (with MCP enhancements)
    const generatedQuestions = await generateInterviewQuestions(
      enhancedRole,
      currentRound.difficulty,
      currentRound.type,
      currentRound.format || "mixed",
      currentRound.questionCount
    );

    // Create the Interview for this specific round
    const interview = await prisma.interview.create({
      data: {
        userId: payload.userId,
        applicationId: application.id,
        jobRoundId: currentRound.id,
        role: currentRound.role,
        difficulty: currentRound.difficulty,
        type: currentRound.type,
        format: currentRound.format,
        status: "IN_PROGRESS",
        questions: {
          create: generatedQuestions.map((q) => ({
            questionNumber: q.questionNumber,
            questionText: q.questionText,
          })),
        },
      }
    });

    return NextResponse.json({ success: true, data: interview, message: "Interview created successfully" }, { status: 201 });
  } catch (error) {
    console.error("Accept invite error:", error);
    return NextResponse.json({ success: false, error: "Failed to generate interview." }, { status: 500 });
  }
}
