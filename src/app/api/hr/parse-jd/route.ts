import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import path from "path";

export async function POST(request: NextRequest) {
  try {
    const payload = getUserFromRequest(request);
    if (!payload) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { jdText } = await request.json();

    if (!jdText) {
      return NextResponse.json({ success: false, error: "Job description text is required" }, { status: 400 });
    }

    // Connect to MCP Server to parse JD
    const transport = new StdioClientTransport({
      command: "node",
      args: [path.join(process.cwd(), "mcp-server", "index.mjs")],
    });

    const client = new Client(
      { name: "interview-app-jd-parser", version: "1.0.0" },
      { capabilities: {} }
    );

    await client.connect(transport);
    
    const result: any = await client.callTool({
      name: "parse_job_description",
      arguments: { jdText }
    });

    if (result.isError) {
      throw new Error(result.content?.[0]?.text || "Failed to parse job description");
    }

    const parsedConfig = JSON.parse(result.content[0].text);

    // Transform the parsed single config into a multi-round ATS pipeline sequence
    const roundsSequence = [
      {
        name: "Aptitude & Reasoning",
        role: "Logical Reasoning",
        difficulty: "medium",
        type: "aptitude",
        format: "mcq",
        questionCount: 3
      },
      {
        name: "Technical Screening",
        role: parsedConfig.role,
        difficulty: parsedConfig.difficulty,
        type: "technical",
        format: "mcq",
        questionCount: 5
      },
      {
        name: "Deep Technical & Coding",
        role: parsedConfig.role,
        difficulty: parsedConfig.difficulty,
        type: parsedConfig.type,
        format: parsedConfig.format, // Usually coding or mixed
        questionCount: 4
      }
    ];

    return NextResponse.json({
      success: true,
      data: {
        title: parsedConfig.title,
        rounds: roundsSequence
      },
    });
  } catch (error) {
    console.error("Parse JD error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
