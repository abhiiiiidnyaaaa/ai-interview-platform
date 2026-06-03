import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { generateInterviewFeedback } from "@/lib/gemini";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import path from "path";

// GET - Get interview details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = getUserFromRequest(request);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;

    const interview = await prisma.interview.findUnique({
      where: { id },
      include: {
        questions: {
          orderBy: { questionNumber: "asc" },
        },
        application: {
          include: {
            jobListing: {
              select: { 
                id: true,
                organizationId: true,
                rounds: { orderBy: { stepNumber: 'asc' } }
              }
            }
          }
        }
      },
    });

    if (!interview) {
      return NextResponse.json(
        { success: false, error: "Interview not found" },
        { status: 404 }
      );
    }

    // Authorization check
    let isAuthorized = false;
    if (interview.userId === payload.userId) {
      isAuthorized = true; // Candidate viewing their own interview
    } else if (interview.application?.jobListing?.organizationId) {
      // Check if current user is HR for this organization
      const user = await prisma.user.findUnique({ where: { id: payload.userId } });
      if (user?.role === "hr" && user?.organizationId === interview.application.jobListing.organizationId) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      return NextResponse.json(
        { success: false, error: "Unauthorized access to interview" },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        ...interview,
        strengths: interview.strengths ? JSON.parse(interview.strengths) : null,
        weaknesses: interview.weaknesses
          ? JSON.parse(interview.weaknesses)
          : null,
        createdAt: interview.createdAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("Get interview error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

// PATCH - Complete interview (generate overall feedback)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = getUserFromRequest(request);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;

    const interview = await prisma.interview.findFirst({
      where: {
        id,
        userId: payload.userId,
      },
      include: {
        questions: {
          orderBy: { questionNumber: "asc" },
        },
        user: {
          select: { name: true }
        },
        application: {
          include: {
            jobListing: {
              include: {
                rounds: true,
                organization: {
                  include: {
                    users: {
                      where: { role: "hr" },
                      take: 1
                    }
                  }
                }
              }
            }
          }
        }
      },
    });

    if (!interview) {
      return NextResponse.json(
        { success: false, error: "Interview not found" },
        { status: 404 }
      );
    }

    // Generate overall feedback
    const questionsAndAnswers = interview.questions
      .filter((q: any) => q.userAnswer)
      .map((q: any) => ({
        question: q.questionText,
        answer: q.userAnswer!,
        score: q.score || 0,
      }));

    const feedback = await generateInterviewFeedback(
      interview.role,
      interview.difficulty,
      interview.type,
      questionsAndAnswers
    );

    // Calculate duration
    const totalTimeSpent = interview.questions.reduce(
      (sum: number, q: any) => sum + (q.timeSpent || 0),
      0
    );

    const body = await request.json().catch(() => ({}));
    const { trustScore = 100, proctoringLogs = "[]" } = body;

    // Update interview
    const updatedInterview = await prisma.interview.update({
      where: { id },
      data: {
        status: "COMPLETED",
        totalScore: feedback.totalScore,
        maxScore: feedback.maxScore,
        duration: totalTimeSpent,
        feedback: feedback.overallFeedback,
        strengths: JSON.stringify(feedback.strengths),
        weaknesses: JSON.stringify(feedback.weaknesses),
        trustScore,
        proctoring: proctoringLogs
      },
      include: {
        questions: {
          orderBy: { questionNumber: "asc" },
        },
      },
    });

    // ATS Auto-Progression Engine
    if (interview.applicationId && interview.application) {
      const app = interview.application;
      const totalRounds = app.jobListing.rounds.length;

      let nextStep = app.currentStep;
      let nextStage = app.atsStage;

      // Proctoring Disqualification Check
      if (trustScore < 75) {
        nextStage = "REJECTED";
      } else {
        // Success: Advance to the next round
        nextStep = app.currentStep + 1;
        if (nextStep > totalRounds) {
          // Completed all rounds successfully
          nextStage = "REVIEW";
        }
      }

      await prisma.application.update({
        where: { id: app.id },
        data: {
          currentStep: nextStep,
          atsStage: nextStage
        }
      });
    }

    // MCP Expansion: Send webhook notification to HR if this was an HR campaign
    if (interview.application?.jobListing?.organization?.users?.[0]) {
      const hrUser = interview.application.jobListing.organization.users[0];
      try {
        const transport = new StdioClientTransport({
          command: "node",
          args: [path.join(process.cwd(), "mcp-server", "index.mjs")],
        });

        const client = new Client(
          { name: "interview-app-webhook", version: "1.0.0" },
          { capabilities: {} }
        );

        await client.connect(transport);
        
        const mcpResult: any = await client.callTool({
          name: "notify_hr",
          arguments: { 
            candidateName: interview.user?.name || "Unknown Candidate",
            jobTitle: interview.application.jobListing.title || "Job Listing",
            score: feedback.totalScore && feedback.maxScore ? Math.round((feedback.totalScore / feedback.maxScore) * 100) : 0,
            hrEmail: hrUser.email
          }
        });

        console.log("[MCP WEBHOOK RESULT]:", mcpResult);
      } catch (e) {
        console.error("Failed to trigger MCP Webhook:", e);
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        ...updatedInterview,
        strengths: feedback.strengths,
        weaknesses: feedback.weaknesses,
        createdAt: updatedInterview.createdAt.toISOString(),
      },
      message: "Interview completed successfully",
    });
  } catch (error) {
    console.error("Complete interview error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to complete interview" },
      { status: 500 }
    );
  }
}
