import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const payload = getUserFromRequest(request);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const userId = payload.userId;

    // Get interview counts (excluding HR campaigns)
    const [totalInterviews, completedInterviews] = await Promise.all([
      prisma.interview.count({ where: { userId, applicationId: null } }),
      prisma.interview.count({
        where: { userId, status: "COMPLETED", applicationId: null },
      }),
    ]);

    // Get completed interviews with scores
    const completedWithScores = await prisma.interview.findMany({
      where: {
        userId,
        status: "COMPLETED",
        totalScore: { not: null },
        applicationId: null,
      },
      select: {
        totalScore: true,
        maxScore: true,
        role: true,
        type: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    // Calculate averages
    const scores = completedWithScores.map((i: any) =>
      i.maxScore ? ((i.totalScore || 0) / i.maxScore) * 100 : 0
    );
    const averageScore =
      scores.length > 0
        ? Math.round(scores.reduce((a: number, b: number) => a + b, 0) / scores.length)
        : 0;
    const bestScore = scores.length > 0 ? Math.round(Math.max(...scores)) : 0;

    // Total questions answered
    const totalQuestionsAnswered = await prisma.question.count({
      where: {
        interview: { userId, applicationId: null },
        userAnswer: { not: null },
      },
    });

    // Recent interviews
    const recentInterviews = await prisma.interview.findMany({
      where: { userId, applicationId: null },
      include: {
        _count: { select: { questions: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    });

    // Score over time (last 10 completed)
    const scoreOverTime = completedWithScores.slice(0, 10).reverse().map((i: any) => ({
      date: i.createdAt.toISOString().split("T")[0],
      score: i.maxScore
        ? Math.round(((i.totalScore || 0) / i.maxScore) * 100)
        : 0,
    }));

    // Topic breakdown
    const topicMap = new Map<string, { total: number; count: number }>();
    completedWithScores.forEach((i: any) => {
      const key = `${i.role} - ${i.type}`;
      const existing = topicMap.get(key) || { total: 0, count: 0 };
      topicMap.set(key, {
        total:
          existing.total +
          (i.maxScore
            ? ((i.totalScore || 0) / i.maxScore) * 100
            : 0),
        count: existing.count + 1,
      });
    });

    const topicBreakdown = Array.from(topicMap.entries()).map(
      ([topic, data]) => ({
        topic,
        avgScore: Math.round(data.total / data.count),
        count: data.count,
      })
    );

    // Get average radar stats
    const allAnsweredQuestions = await prisma.question.findMany({
      where: {
        interview: { userId, status: "COMPLETED", applicationId: null },
        accuracy: { not: null },
      },
      select: {
        accuracy: true,
        completeness: true,
        communication: true,
      }
    });

    let avgAccuracy = 0;
    let avgCompleteness = 0;
    let avgCommunication = 0;
    
    if (allAnsweredQuestions.length > 0) {
      const sum = allAnsweredQuestions.reduce((acc: any, q: any) => {
        return {
          accuracy: acc.accuracy + (q.accuracy || 0),
          completeness: acc.completeness + (q.completeness || 0),
          communication: acc.communication + (q.communication || 0),
        }
      }, { accuracy: 0, completeness: 0, communication: 0 });

      avgAccuracy = Math.round((sum.accuracy / allAnsweredQuestions.length) * 10); // Scale 10 to 100 for radar
      avgCompleteness = Math.round((sum.completeness / allAnsweredQuestions.length) * 10);
      avgCommunication = Math.round((sum.communication / allAnsweredQuestions.length) * 10);
    }
    
    const radarStats = [
      { subject: 'Accuracy', score: avgAccuracy, fullMark: 100 },
      { subject: 'Completeness', score: avgCompleteness, fullMark: 100 },
      { subject: 'Communication', score: avgCommunication, fullMark: 100 },
    ];

    return NextResponse.json({
      success: true,
      data: {
        radarStats,
        totalInterviews,
        completedInterviews,
        averageScore,
        bestScore,
        totalQuestionsAnswered,
        recentInterviews: recentInterviews.map((i: any) => ({
          id: i.id,
          role: i.role,
          difficulty: i.difficulty,
          type: i.type,
          status: i.status,
          totalScore: i.totalScore,
          maxScore: i.maxScore,
          duration: i.duration,
          createdAt: i.createdAt.toISOString(),
          questionCount: i._count.questions,
        })),
        scoreOverTime,
        topicBreakdown,
      },
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
