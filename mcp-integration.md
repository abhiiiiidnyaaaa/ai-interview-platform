# Model Context Protocol (MCP) Integration Guide

This document provides a detailed, step-by-step breakdown of how the Model Context Protocol (MCP) was integrated into our AI Applicant Tracking System (ATS), where it is used, and why we built it from scratch.

## 1. What is the MCP Server in our Architecture?
Instead of hardcoding complex backend integrations directly into our Next.js API routes, we built a **standalone Node.js MCP Server** (`mcp-server/index.mjs`). 

The Model Context Protocol acts as a standardized "bridge" that allows an AI (like our HR Copilot) to securely call functions on our backend. By isolating these tools in an MCP server, we ensure that the AI only has access to strictly defined capabilities, improving security and separation of concerns.

## 2. Step-by-Step Implementation

### Step 1: Server Initialization
Inside `mcp-server/index.mjs`, we initialize a standard MCP Server using the official `@modelcontextprotocol/sdk`. We configure it to use the `StdioServerTransport`, meaning it communicates via standard input/output streams rather than exposing a vulnerable HTTP port.

### Step 2: Defining the "Capabilities" (Tools)
We mapped out exactly what the AI needs to do and registered four specific tools using `server.setRequestHandler(ListToolsRequestSchema, ...)`:

1. **`read_resume`**: 
   * **Input**: Absolute file path to a PDF.
   * **Logic**: Uses `pdf-parse-new` and the native `fs` module to extract raw text from candidate resumes.
   * **Why**: Next.js edge functions struggle with native PDF parsing binaries. Isolating this in the MCP server allows robust file-system operations.
2. **`search_candidates`**:
   * **Input**: Search parameters (ATS stage, minimum score).
   * **Logic**: Connects directly to our Prisma database (`PrismaClient`) to run complex queries.
   * **Why**: Allows the AI HR Copilot to dynamically answer questions like "Who passed the technical round?" without needing to dump the entire database into the AI's prompt context.
3. **`notify_hr`**:
   * **Input**: Candidate Name, Score, HR Email.
   * **Logic**: An automated webhook trigger that simulates sending an email to the HR team.
   * **Why**: Lets the AI act autonomously when a candidate finishes an exam.
4. **`parse_job_description`**:
   * **Input**: Raw Job Description string.
   * **Logic**: Parses the text to determine the optimal technical questions and difficulty for the interview.

### Step 3: Tool Execution & Error Handling
We registered the execution logic using `server.setRequestHandler(CallToolRequestSchema, ...)` which listens for requests from the Next.js API, executes the corresponding tool (e.g., querying Prisma), and returns the JSON result back to the AI context window.

## 3. Where is it Used in the Project?

The primary consumer of this MCP server is the **HR AI Copilot** located in `src/app/api/hr/copilot/route.ts`.

**The Flow:**
1. The HR Recruiter types a command into the Copilot UI: *"Read Ayush's resume and tell me if he knows React."*
2. The Next.js API receives the prompt. The AI realizes it needs external data, so it requests to use the `read_resume` tool.
3. The Next.js API spins up the MCP server process (via stdio) and forwards the tool request.
4. The MCP Server executes the native PDF parsing and returns the text string to the Next.js API.
5. The AI reads the returned text and streams the final conversational answer back to the recruiter on the frontend.

## 4. Why We Built a Custom MCP Server
* **Security**: The Next.js API does not need to expose raw database queries or file-system paths. The MCP server acts as a strict firewall.
* **Modularity**: If we want to switch our AI provider from OpenAI to Gemini or Anthropic tomorrow, we do not need to rewrite any of our backend tools. The MCP protocol is universally understood by modern LLMs.
* **Native Capabilities**: Node.js APIs inside Next.js often run into environment issues (Edge vs Node runtime). A standalone MCP server guarantees full access to standard Node binaries (like PDF parsing and file system reads).
