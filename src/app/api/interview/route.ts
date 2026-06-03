import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { interviewSetupSchema } from "@/lib/validations";
import { generateInterviewQuestions } from "@/lib/gemini";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import path from "path";

// POST - Create new interview
export async function POST(request: NextRequest) {
  try {
    const payload = getUserFromRequest(request);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validation = interviewSetupSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.issues[0].message },
        { status: 400 }
      );
    }

    const { role, difficulty, type, format, questionCount, githubUsername, resumePath } = validation.data;

    let enhancedRole: string = role;

    // Feature #1: Resume Parsing via MCP Server
    if (resumePath) {
      try {
        const transport = new StdioClientTransport({
          command: "node",
          args: [path.join(process.cwd(), "mcp-server", "index.mjs")],
        });

        const client = new Client(
          { name: "interview-app", version: "1.0.0" },
          { capabilities: {} }
        );

        await client.connect(transport);
        
        const result: any = await client.callTool({
          name: "read_resume",
          arguments: { filePath: resumePath }
        });

        console.log("MCP SERVER RESULT:", result);

        if (!result.isError && result.content?.[0]?.text) {
          const parsedText = result.content[0].text.substring(0, 1500); // Limit chars to not overflow Llama context
          enhancedRole = `${enhancedRole}. Context: The candidate's actual resume text: "${parsedText}". Ask highly specific questions based on their past experience mentioned in the resume.`;
        } else if (result.isError) {
          console.error("MCP Server returned an error:", result.content?.[0]?.text);
        }
      } catch (e) {
        console.error("Failed to connect to MCP Server:", e);
      }
    }

    // Feature #2: GitHub Codebase Integration
    if (githubUsername) {
      console.log(`[GitHub Integration] Fetching repositories for user: ${githubUsername}`);
      try {
        const githubRes = await fetch(`https://api.github.com/users/${githubUsername}/repos?sort=updated&per_page=3`, {
          headers: { 'User-Agent': 'AI-Interview-Platform' }
        });
        
        console.log(`[GitHub Integration] Response status: ${githubRes.status} ${githubRes.statusText}`);
        
        if (githubRes.ok) {
          const repos = await githubRes.json();
          console.log(`[GitHub Integration] Found ${repos.length} public repositories.`);
          
          if (repos.length > 0) {
            const repoDetails = repos.map((r: any) => `${r.name} (${r.language || 'Various'}): ${r.description || 'No description'}`).join(" | ");
            console.log(`[GitHub Integration] Extracted repo details: ${repoDetails}`);
            
            enhancedRole = `${enhancedRole} Context: The candidate recently built these GitHub projects: [${repoDetails}]. Ask at least one highly specific question about their tech stack or how they built these projects.`;
          } else {
            console.log(`[GitHub Integration] User has no public repositories.`);
          }
        } else {
          const errorText = await githubRes.text();
          console.error(`[GitHub Integration] Error fetching repos:`, errorText);
        }
      } catch (e) {
        console.error("[GitHub Integration] Failed to fetch GitHub context:", e);
      }
    }

    // Debugging: Print the exact prompt being sent to Groq
    console.log("=========================================");
    console.log("FINAL PROMPT SENT TO GROQ:");
    console.log(enhancedRole);
    console.log("=========================================");

    // Generate questions using AI
    const generatedQuestions = await generateInterviewQuestions(
      enhancedRole,
      difficulty,
      type,
      format,
      questionCount
    );

    // Create interview with questions in a transaction
    const interview = await prisma.interview.create({
      data: {
        userId: payload.userId,
        role,
        difficulty,
        type,
        format,
        status: "IN_PROGRESS",
        questions: {
          create: generatedQuestions.map((q) => ({
            questionNumber: q.questionNumber,
            questionText: q.questionText,
          })),
        },
      },
      include: {
        questions: {
          orderBy: { questionNumber: "asc" },
        },
      },
    });

    return NextResponse.json(
      {
        success: true,
        data: interview,
        message: "Interview created successfully",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create interview error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create interview. Please try again." },
      { status: 500 }
    );
  }
}

// GET - List user's interviews
export async function GET(request: NextRequest) {
  try {
    const payload = getUserFromRequest(request);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const status = searchParams.get("status");

    const where: Record<string, unknown> = { userId: payload.userId };
    if (status) where.status = status;

    const [interviews, total] = await Promise.all([
      prisma.interview.findMany({
        where,
        include: {
          _count: { select: { questions: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.interview.count({ where }),
    ]);

    const formattedInterviews = interviews.map((interview: any) => ({
      id: interview.id,
      role: interview.role,
      difficulty: interview.difficulty,
      type: interview.type,
      status: interview.status,
      totalScore: interview.totalScore,
      maxScore: interview.maxScore,
      duration: interview.duration,
      createdAt: interview.createdAt.toISOString(),
      questionCount: interview._count.questions,
    }));

    return NextResponse.json({
      success: true,
      data: {
        interviews: formattedInterviews,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error("List interviews error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
