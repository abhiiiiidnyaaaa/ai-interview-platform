import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  try {
    const payload = getUserFromRequest(request);
    if (!payload) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

    const user = await prisma.user.findUnique({ where: { id: payload.userId } });
    if (!user || user.role !== "hr" || !user.organizationId) {
      return NextResponse.json({ success: false, error: "Forbidden: Not an HR Admin" }, { status: 403 });
    }

    const { jobId } = await params;

    // Verify job belongs to their org
    const job = await prisma.jobListing.findUnique({
      where: { id: jobId, organizationId: user.organizationId },
      include: {
        rounds: { orderBy: { stepNumber: 'asc' } },
        applications: {
          include: {
            user: { select: { id: true, name: true, email: true } },
            interviews: {
              include: { 
                _count: { select: { questions: true } },
                jobRound: { select: { name: true, stepNumber: true } }
              },
              orderBy: { createdAt: 'desc' }
            }
          },
          orderBy: { updatedAt: 'desc' }
        }
      }
    });

    if (!job) {
      return NextResponse.json({ success: false, error: "Job not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: job });
  } catch (error) {
    console.error("Fetch job details error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
