import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import path from "path";
import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY || "dummy" });
const MODEL = "llama-3.3-70b-versatile";

export async function POST(request: NextRequest) {
  let mcpClient: Client | null = null;
  
  try {
    const payload = getUserFromRequest(request);
    if (!payload) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

    const { prompt, jobId } = await request.json();
    if (!prompt || !jobId) return NextResponse.json({ success: false, error: "Missing prompt or jobId" }, { status: 400 });

    // Connect to local MCP Server
    const transport = new StdioClientTransport({
      command: "node",
      args: [path.join(process.cwd(), "mcp-server", "index.mjs")],
    });
    mcpClient = new Client({ name: "hr-copilot", version: "1.0.0" }, { capabilities: {} });
    await mcpClient.connect(transport);

    const systemPrompt = `You are an AI HR Copilot for an ATS. Your job is to help recruiters find candidates. You must use the search_candidates tool if asked to find or show candidates. The current Job ID is ${jobId}. Be concise, helpful, and answer directly based on the data provided without narrating your search process.`;

    // 1. Initial Call to Groq with Tools
    const completion = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt }
      ],
      tools: [
        {
          type: "function",
          function: {
            name: "search_candidates",
            description: "Query the ATS database to find candidates matching specific criteria.",
            parameters: {
              type: "object",
              properties: {
                minScore: { type: "number", description: "Minimum AI match score (0-100)" },
                stage: { type: "string", description: "Filter by ATS stage (e.g., 'APPLIED', 'ASSESSMENT', 'REVIEW', 'INTERVIEWING', 'OFFERED', 'HIRED', 'REJECTED')" },
                limit: { type: "number", description: "Max candidates to return" }
              }
            }
          }
        }
      ],
      tool_choice: "auto"
    });

    const message = completion.choices[0]?.message;
    let finalText = message?.content || "";

    // 2. Check if Groq called a tool
    if (message?.tool_calls && message.tool_calls.length > 0) {
      const toolCall = message.tool_calls[0];
      
      if (toolCall.function.name === "search_candidates") {
        const args = JSON.parse(toolCall.function.arguments);
        const toolArgs = {
          jobId,
          minScore: args.minScore,
          stage: args.stage,
          limit: args.limit || 5
        };

        // Execute MCP Tool
        const mcpResult: any = await mcpClient.callTool({
          name: "search_candidates",
          arguments: toolArgs
        });

        if (mcpResult.isError) {
          throw new Error(mcpResult.content?.[0]?.text || "MCP Tool Failed");
        }

        // 3. Send the result back to Groq
        const secondCompletion = await groq.chat.completions.create({
          model: MODEL,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: prompt },
            message, // The assistant's tool call message
            {
              role: "tool",
              tool_call_id: toolCall.id,
              content: JSON.stringify({ candidates: JSON.parse(mcpResult.content[0].text) })
            }
          ]
        });

        finalText = secondCompletion.choices[0]?.message?.content || "";
      }
    }

    // Safely close the transport
    if (transport) {
      try {
        transport.close();
      } catch (e) {
        console.error("Error closing transport:", e);
      }
    }

    // Strip out any hallucinatory function XML tags that the model might leak
    finalText = finalText.replace(/<function\b[^>]*>[\s\S]*?<\/function>/gi, '').trim();

    return NextResponse.json({
      success: true,
      text: finalText,
    });

  } catch (error) {
    console.error("Copilot Error:", error);
    if (mcpClient) {
        try { mcpClient.transport?.close(); } catch(e){}
    }
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
