# The MCP Server: Explained Like You Are 5 Years Old! 🎈

Imagine you have a super-smart friend named **"Brain"** (this is our AI Copilot). Brain knows almost everything in the world and loves answering questions! 

But there is one big problem: **Brain is trapped inside a glass box.** 
Brain has no eyes to read your computer files, and no hands to open your database. Brain can only talk.

So, how do we let Brain read candidate resumes or search our database?
We build Brain a **Robot Body**! 🤖 

In our project, this Robot Body is called the **MCP Server** (Model Context Protocol Server).

---

## What is MCP?
**MCP** stands for **Model Context Protocol**. 
Think of it like a special "walkie-talkie language." It is a safe set of rules that lets Brain (the AI) talk to our Robot Body (the server) and say: *"Hey Robot, please use your hands to open that PDF file for me and tell me what it says!"*

Instead of downloading someone else's generic robot, **we built our own custom robot from scratch** inside the `mcp-server/index.mjs` file!

---

## How We Designed Our Robot (The Tools)

When we built our MCP Server, we gave it **four specific tools** (let's call them Robot Hands). The AI is *only* allowed to use these four hands. It cannot do anything else.

1. 📄 **The "Read Resume" Hand (`read_resume`)**
   * **What it does:** It grabs a raw PDF file from the computer, reads all the text inside it, and hands the text back to Brain.
   * **Why we need it:** Brain can't read PDFs natively. Our robot body uses a special tool (`pdf-parse-new`) to read it for him.
2. 🔍 **The "Search Candidates" Hand (`search_candidates`)**
   * **What it does:** It puts on glasses and looks inside our Prisma Database to find candidates who have high scores or are in the "HIRED" stage.
3. 📧 **The "Notify HR" Hand (`notify_hr`)**
   * **What it does:** It pushes a button to send a background email/notification to the HR team.
4. 🧠 **The "Read Job Description" Hand (`parse_job_description`)**
   * **What it does:** It takes a long, messy text about a job and organizes it into a neat list of skills for the interview.

---

## How Are We Using It? (Step-by-Step Flow)

Let's pretend a Recruiter goes to our HR Dashboard and asks the AI Copilot: 
> *"Tell me if Ayush has experience with React based on his resume!"*

Here is exactly what happens behind the scenes, step-by-step:

### Step 1: The Request
The Next.js website hears the Recruiter's question and passes it to Brain (the AI).

### Step 2: The Realization
Brain realizes: *"Uh oh, I don't know who Ayush is, and I don't have eyes to read his resume PDF!"*

### Step 3: Waking up the Robot (MCP Server)
Brain uses the walkie-talkie (MCP) to talk to the Next.js website. It says: *"I need to use the **`read_resume`** tool!"*
Our Next.js website safely wakes up our custom Node.js MCP server using a secure, invisible wire called `stdio` (Standard Input/Output). 

### Step 4: Doing the Chore
The MCP Server puts on its hard-hat, goes into the computer's hard drive, finds Ayush's PDF file, and extracts all the text out of it.

### Step 5: Giving the Info Back
The MCP Server uses the walkie-talkie to send all that raw text back to Brain. 

### Step 6: The Final Answer
Now that Brain has the text, he reads it quickly and says back to the Recruiter: *"Yes! According to the resume I just read, Ayush has 3 years of React experience!"*

---

## Why Did We Build This?

You might ask: *"Why didn't we just let Next.js read the PDF directly?"*

1. **Security (Putting the AI on a leash):** We don't want the AI to accidentally delete files or mess up our database. By building an MCP server, we put the AI in a safe "sandbox." It can ONLY do the 4 chores we explicitly programmed it to do.
2. **Heavy Lifting:** Next.js is meant to be a fast website. Reading complex PDFs or running heavy database queries can slow it down. By passing this heavy work to our separate MCP Server, the website stays lightning-fast!
