import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";

// PATCH - Update Application ATS Stage (For Kanban Drag and Drop)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ appId: string }> }
) {
  try {
    const payload = getUserFromRequest(request);
    if (!payload) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

    const user = await prisma.user.findUnique({ where: { id: payload.userId } });
    if (!user || user.role !== "hr" || !user.organizationId) {
      return NextResponse.json({ success: false, error: "Forbidden: Not an HR Admin" }, { status: 403 });
    }

    const { appId } = await params;
    const body = await request.json();
    const { atsStage, humanInterviewDate, humanInterviewLink } = body;

    const dataToUpdate: any = {};
    if (atsStage) dataToUpdate.atsStage = atsStage;
    if (humanInterviewDate !== undefined) dataToUpdate.humanInterviewDate = humanInterviewDate ? new Date(humanInterviewDate) : null;
    if (humanInterviewLink !== undefined) dataToUpdate.humanInterviewLink = humanInterviewLink;

    if (Object.keys(dataToUpdate).length === 0) {
      return NextResponse.json({ success: false, error: "Nothing to update" }, { status: 400 });
    }

    // Ensure the application belongs to a job in HR's organization
    const application = await prisma.application.findUnique({
      where: { id: appId },
      include: { jobListing: true }
    });

    if (!application || application.jobListing.organizationId !== user.organizationId) {
      return NextResponse.json({ success: false, error: "Application not found or unauthorized" }, { status: 404 });
    }

    const updatedApplication = await prisma.application.update({
      where: { id: appId },
      data: dataToUpdate
    });

    return NextResponse.json({ success: true, data: updatedApplication });
  } catch (error) {
    console.error("Update application stage error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
