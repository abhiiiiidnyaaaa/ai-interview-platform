import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ appId: string }> }
) {
  try {
    const payload = getUserFromRequest(request);
    if (!payload) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

    const user = await prisma.user.findUnique({ where: { id: payload.userId } });
    if (!user || user.role !== "hr") {
      return NextResponse.json({ success: false, error: "Forbidden: Not an HR Admin" }, { status: 403 });
    }

    const { appId } = await params;

    const notes = await prisma.applicationNote.findMany({
      where: { applicationId: appId },
      include: {
        author: { select: { name: true, avatar: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ success: true, data: notes });
  } catch (error) {
    console.error("Fetch application notes error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ appId: string }> }
) {
  try {
    const payload = getUserFromRequest(request);
    if (!payload) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

    const user = await prisma.user.findUnique({ where: { id: payload.userId } });
    if (!user || user.role !== "hr") {
      return NextResponse.json({ success: false, error: "Forbidden: Not an HR Admin" }, { status: 403 });
    }

    const { appId } = await params;
    const body = await request.json();
    const { content } = body;

    if (!content || typeof content !== "string" || content.trim().length === 0) {
      return NextResponse.json({ success: false, error: "Content is required" }, { status: 400 });
    }

    const newNote = await prisma.applicationNote.create({
      data: {
        applicationId: appId,
        authorId: user.id,
        content: content.trim()
      },
      include: {
        author: { select: { name: true, avatar: true } }
      }
    });

    return NextResponse.json({ success: true, data: newNote });
  } catch (error) {
    console.error("Create application note error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
