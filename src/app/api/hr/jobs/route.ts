import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";

// GET - List all job listings for the HR's organization
export async function GET(request: NextRequest) {
  try {
    const payload = getUserFromRequest(request);
    if (!payload) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

    const user = await prisma.user.findUnique({ where: { id: payload.userId } });
    if (!user || user.role !== "hr" || !user.organizationId) {
      return NextResponse.json({ success: false, error: "Forbidden: Not an HR Admin" }, { status: 403 });
    }

    const jobs = await prisma.jobListing.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { applications: true } },
        rounds: { orderBy: { stepNumber: 'asc' } }
      }
    });

    return NextResponse.json({ success: true, data: jobs });
  } catch (error) {
    console.error("Fetch jobs error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

// POST - Create a new Job Listing
export async function POST(request: NextRequest) {
  try {
    const payload = getUserFromRequest(request);
    if (!payload) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

    const user = await prisma.user.findUnique({ where: { id: payload.userId } });
    if (!user || user.role !== "hr" || !user.organizationId) {
      return NextResponse.json({ success: false, error: "Forbidden: Not an HR Admin" }, { status: 403 });
    }

    const body = await request.json();
    const { title, rounds } = body;

    if (!title || !rounds || !Array.isArray(rounds) || rounds.length === 0) {
      return NextResponse.json({ success: false, error: "Missing required fields or rounds" }, { status: 400 });
    }

    const job = await prisma.jobListing.create({
      data: {
        organizationId: user.organizationId,
        title,
        isActive: true,
        rounds: {
          create: rounds.map((r: any, index: number) => ({
            stepNumber: index + 1,
            name: r.name || `Round ${index + 1}`,
            role: r.role,
            difficulty: r.difficulty,
            type: r.type,
            format: r.format || "mixed",
            questionCount: r.questionCount || 5,
          }))
        }
      },
      include: { rounds: true }
    });

    return NextResponse.json({ success: true, data: job, message: "Job listing created successfully" }, { status: 201 });
  } catch (error) {
    console.error("Create job error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
