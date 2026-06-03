import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import fs from "fs";
import { PrismaClient } from "../src/generated/prisma/index.js";

const prisma = new PrismaClient();

// 1. Initialize the MCP Server
const server = new Server(
  {
    name: "resume-mcp-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// 2. Register the 'read_resume' Tool
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "read_resume",
        description: "Extract raw text content from a PDF resume.",
        inputSchema: {
          type: "object",
          properties: {
            filePath: {
              type: "string",
              description: "The absolute path to the PDF file to read.",
            },
          },
          required: ["filePath"],
        },
      },
      {
        name: "notify_hr",
        description: "Send a mock webhook/email to HR notifying them of a candidate's completed assessment.",
        inputSchema: {
          type: "object",
          properties: {
            candidateName: { type: "string" },
            jobTitle: { type: "string" },
            score: { type: "number" },
            hrEmail: { type: "string" },
          },
          required: ["candidateName", "jobTitle", "score", "hrEmail"],
        },
      },
      {
        name: "parse_job_description",
        description: "Parse a raw Job Description text to determine the optimal technical interview configuration.",
        inputSchema: {
          type: "object",
          properties: {
            jdText: { type: "string" },
          },
          required: ["jdText"],
        },
      },
      {
        name: "search_candidates",
        description: "Query the ATS database to find candidates matching specific criteria (like minimum AI score or specific stage).",
        inputSchema: {
          type: "object",
          properties: {
            jobId: { type: "string", description: "The Job ID to scope the search to." },
            minScore: { type: "number", description: "Minimum AI match score (0-100)." },
            stage: { type: "string", description: "Filter by ATS stage (e.g., 'APPLIED', 'ASSESSMENT', 'REVIEW', 'INTERVIEWING', 'OFFERED', 'HIRED', 'REJECTED')." },
            limit: { type: "number", description: "Max candidates to return (default 5)." },
          },
          required: ["jobId"],
        },
      },
    ],
  };
});

// 3. Handle Tool Execution
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name === "read_resume") {
    try {
      const filePath = request.params.arguments.filePath;

      if (!fs.existsSync(filePath)) {
        throw new Error(`File not found at path: ${filePath}`);
      }

      const dataBuffer = fs.readFileSync(filePath);

      // Dynamically import to bypass ESM/CJS resolution issues
      const pdfParseModule = await import("pdf-parse-new");

      let data;
      if (typeof pdfParseModule.default === 'function') {
        data = await pdfParseModule.default(dataBuffer);
      } else if (typeof pdfParseModule === 'function') {
        data = await pdfParseModule(dataBuffer);
      } else if (pdfParseModule.default && typeof pdfParseModule.default.default === 'function') {
        data = await pdfParseModule.default.default(dataBuffer);
      } else {
        throw new Error(`Failed to resolve pdf-parse-new function. Module keys: ${Object.keys(pdfParseModule).join(',')}`);
      }

      return {
        content: [
          {
            type: "text",
            text: data.text,
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Error reading resume: ${error.message}`,
          },
        ],
        isError: true,
      };
    }
  }

  if (request.params.name === "notify_hr") {
    try {
      const { candidateName, jobTitle, score, hrEmail } = request.params.arguments;

      const subject = `Synapse: Candidate Completed Interview - ${jobTitle}`;
      const textBody = `${candidateName} has completed their technical assessment for the ${jobTitle} role.\n\nOverall Score: ${score}%\n\nPlease log in to your Synapse HR Dashboard to view the full AI evaluation, code submissions, and transcript.`;

      // If SMTP credentials exist, send a real email!
      if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
        // Dynamically import nodemailer
        const nodemailer = await import("nodemailer");

        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: parseInt(process.env.SMTP_PORT || "587"),
          secure: process.env.SMTP_PORT === "465",
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        });

        await transporter.sendMail({
          from: `"Synapse AI Platform" <${process.env.SMTP_USER}>`,
          to: hrEmail,
          subject: subject,
          text: textBody,
        });

        console.error(`[REAL EMAIL] Successfully sent email to ${hrEmail}`);
      } else {
        // Fallback to mock logging if no SMTP config is found
        console.error(`[MOCK WEBHOOK - NO SMTP CONFIG FOUND]`);
        console.error(`To: ${hrEmail}`);
        console.error(`Subject: ${subject}`);
        console.error(`Body: ${textBody}`);
      }

      return {
        content: [
          {
            type: "text",
            text: `Successfully sent interview completion notification to ${hrEmail} for candidate ${candidateName}.`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Error sending notification: ${error.message}`,
          },
        ],
        isError: true,
      };
    }
  }

  if (request.params.name === "parse_job_description") {
    try {
      const { jdText } = request.params.arguments;
      const lowerJD = jdText.toLowerCase();

      // Default configuration
      const config = {
        title: "Auto-Generated Campaign",
        role: "fullstack",
        type: "technical",
        difficulty: "medium",
        format: "mixed",
        questionCount: 5
      };


      // 2. Parse Role
      if (lowerJD.includes("frontend") || lowerJD.includes("react") || lowerJD.includes("ui") || lowerJD.includes("vue")) {
        config.role = "frontend";
      } else if (lowerJD.includes("backend") || lowerJD.includes("node") || lowerJD.includes("api") || lowerJD.includes("database")) {
        config.role = "backend";
      } else if (lowerJD.includes("data scientist") || lowerJD.includes("machine learning") || lowerJD.includes("python") || lowerJD.includes("ai")) {
        config.role = "data_scientist";
      } else if (lowerJD.includes("devops") || lowerJD.includes("aws") || lowerJD.includes("docker") || lowerJD.includes("kubernetes")) {
        config.role = "devops";
      }

      // 3. Parse Type
      if (lowerJD.includes("system design") || lowerJD.includes("architecture") || lowerJD.includes("scalable")) {
        config.type = "system_design";
      } else if (lowerJD.includes("behavioral") || lowerJD.includes("culture") || lowerJD.includes("soft skills") || lowerJD.includes("leadership")) {
        config.type = "behavioral";
      }

      // 4. Parse Difficulty
      if (lowerJD.includes("senior") || lowerJD.includes("lead") || lowerJD.includes("principal") || lowerJD.includes("architect") || lowerJD.includes("5+ years") || lowerJD.includes("7+ years")) {
        config.difficulty = "hard";
      } else if (lowerJD.includes("junior") || lowerJD.includes("entry") || lowerJD.includes("intern") || lowerJD.includes("graduate") || lowerJD.includes("0-2 years")) {
        config.difficulty = "easy";
      }

      // 5. Parse Format
      if (lowerJD.includes("multiple choice") || lowerJD.includes("mcq")) {
        config.format = "mcq";
      } else if (lowerJD.includes("coding challenge") || lowerJD.includes("leetcode") || lowerJD.includes("hacker rank")) {
        config.format = "coding";
      } else if (lowerJD.includes("verbal") || lowerJD.includes("explanation")) {
        config.format = "text";
      }

      // 1. Generate a Clean Title based on Difficulty and Role (replaces raw input)
      const roleDisplay = config.role === "frontend" ? "Frontend Engineer"
        : config.role === "backend" ? "Backend Engineer"
          : config.role === "data_scientist" ? "Data Scientist"
            : config.role === "devops" ? "DevOps Engineer"
              : "Software Engineer";

      const difficultyDisplay = config.difficulty === "hard" ? "Senior "
        : config.difficulty === "easy" ? "Junior "
          : "";

      config.title = `${difficultyDisplay}${roleDisplay}`;

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(config),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: error.message }),
          },
        ],
        isError: true,
      };
    }
  }
  if (request.params.name === "search_candidates") {
    try {
      const { jobId, minScore, stage, limit = 5 } = request.params.arguments;

      const whereClause = {
        jobListingId: jobId,
        ...(minScore !== undefined ? { resumeMatchScore: { gte: minScore } } : {}),
        ...(stage ? { atsStage: stage } : {})
      };

      const candidates = await prisma.application.findMany({
        where: whereClause,
        include: {
          user: { select: { name: true, email: true } },
          interviews: {
            select: { totalScore: true, maxScore: true, status: true }
          }
        },
        take: limit,
        orderBy: { resumeMatchScore: 'desc' }
      });

      // Format for the AI to read easily
      const formatted = candidates.map(c => ({
        id: c.id,
        name: c.user.name,
        email: c.user.email,
        matchScore: c.resumeMatchScore,
        stage: c.atsStage,
        interviewsCompleted: c.interviews.filter(i => i.status === "COMPLETED").length
      }));

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(formatted, null, 2),
          }
        ]
      };
    } catch (error) {
      return {
        isError: true,
        content: [{ type: "text", text: `Error searching candidates: ${error.message}` }],
      };
    }
  }

  throw new Error("Tool not found");
});

// 4. Start the server using Standard I/O (stdio) transport
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Resume MCP Server running on stdio"); // Using stderr so it doesn't pollute stdout communication
}

main().catch(console.error);
