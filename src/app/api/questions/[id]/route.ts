import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { evaluateAnswer } from "@/lib/gemini";

// PATCH - Submit answer to a question and update it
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

    const { id: questionId } = await params;
    const body = await request.json();
    const { answer, timeSpent } = body;

    if (!questionId || !answer) {
      return NextResponse.json(
        { success: false, error: "Question ID and answer are required" },
        { status: 400 }
      );
    }

    // Get the question and verify ownership
    const question = await prisma.question.findFirst({
      where: { id: questionId },
      include: {
        interview: {
          select: {
            userId: true,
            role: true,
            difficulty: true,
            status: true,
          },
        },
      },
    });

    if (!question || question.interview.userId !== payload.userId) {
      return NextResponse.json(
        { success: false, error: "Question not found" },
        { status: 404 }
      );
    }

    if (question.interview.status !== "IN_PROGRESS") {
      return NextResponse.json(
        { success: false, error: "Interview is no longer active" },
        { status: 400 }
      );
    }

    // Detect if the question is an MCQ
    const isMCQ = question.questionText?.includes("A)") && question.questionText?.includes("B)") && question.questionText?.includes("C)") && question.questionText?.includes("D)");

    // Evaluate answer using AI
    const evaluation = await evaluateAnswer(
      question.questionText,
      answer,
      question.interview.role,
      question.interview.difficulty,
      isMCQ
    );

    // Update question with answer and evaluation
    const updatedQuestion = await prisma.question.update({
      where: { id: questionId },
      data: {
        userAnswer: answer,
        aiFeedback: evaluation.feedback,
        idealAnswer: evaluation.idealAnswer,
        score: evaluation.score,
        accuracy: evaluation.accuracy,
        completeness: evaluation.completeness,
        communication: evaluation.communication,
        timeSpent: timeSpent || null,
      },
    });

    return NextResponse.json({
      success: true,
      data: updatedQuestion,
      message: "Answer submitted and evaluated",
    });
  } catch (error) {
    console.error("Submit answer error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to evaluate answer. Please try again." },
      { status: 500 }
    );
  }
}
