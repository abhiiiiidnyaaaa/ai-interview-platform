# System Architecture & Application Flow

This document outlines the entire end-to-end architecture, technology stack, data models, and feature workflows for the AI Applicant Tracking System (ATS).

## 1. Technology Stack
* **Frontend**: Next.js 14 (App Router), React, Tailwind CSS, Lucide Icons.
* **Backend API**: Next.js Server Actions & API Routes.
* **Database Layer**: Prisma ORM with a MySQL/PostgreSQL relational database.
* **AI & Extensibility**: Custom Model Context Protocol (MCP) Node.js Server.
* **Security & Auth**: Custom User/Role validation middleware.

## 2. Core Database Entities (Data Flow)
The Prisma schema maps the entire interview ecosystem:
1. **`Organization`**: The top-level tenant.
2. **`Job`**: Campaigns created by HR (has rounds, criteria, and generates `inviteLinks`).
3. **`User`**: Both HR admins and Candidates.
4. **`Application`**: Links a Candidate (`User`) to a `Job`. Tracks the `atsStage` (Kanban column), AI Match Score, and Human Evaluation notes.
5. **`Interview` & `Question`**: Each assessment round has an `Interview` record, which contains an array of `Question` records tracking the AI prompt, candidate transcript, code submission, score, and cheating flags.

## 3. End-to-End Feature Workflows

### Phase 1: Job Creation & Onboarding
1. **Job Campaign Creation**: HR creates a Job in the Dashboard, specifying required skills, AI difficulty, and assessment rounds. The system generates a secure, unique `inviteLink`.
2. **Candidate Onboarding**: The candidate clicks the invite link (`/invite/[jobId]`). If they are not logged in, they are redirected to signup, and the `jobId` is preserved in local state.
3. **AI Dossier Generation**: The candidate uploads their Resume and GitHub username. The backend parses this data and generates an "AI Match Score" evaluating their fit against the Job criteria.

### Phase 2: The AI Interview Assessment
1. **Dynamic Question Engine**: The AI generates highly personalized technical/behavioral questions based on both the Job Description and the candidate's uploaded Resume.
2. **Proctored Environment (`/interview/[id]`)**: The candidate enters a split-screen UI (Webcam/Audio on the left, Code Editor / Chat on the right). 
3. **Anti-Cheat System**: The frontend continuously tracks tab-switching and copy-pasting. The backend evaluates these triggers and assigns a `trustScore`. Extreme violations result in an immediate auto-rejection.
4. **Automated Grading**: Upon finishing a question, the AI evaluates the transcript and code, outputting a precise score and feedback array to the database.

### Phase 3: The HR Pipeline (ATS Kanban Board)
When HR logs into their Job Campaign Dashboard, they manage candidates via a dynamic Kanban pipeline tracking `atsStage`:

1. **APPLIED / ASSESSMENT**: Candidates currently taking the test.
2. **REVIEW**: Candidates who finished their AI interviews. HR can review the AI Dossier, average scores, and transcripts.
3. **INTERVIEWING**: HR schedules a Google Meet/Zoom by clicking the "Schedule" button. This updates the `humanInterviewDate` in the database. Post-interview, HR clicks "Evaluate" to log a Human Score (1-10) and notes.
4. **OFFERED**: When a candidate is dragged into this column, the system intercepts the action and opens an **Extend Offer Modal**. HR inputs Salary and Start Date, and an automated Offer Email is generated.
5. **VERIFICATION**: Candidates accepting the offer are dragged here, instantly triggering an automated webhook email requesting their Identity and Degree documents for background checks.
6. **HIRED**: Final confirmation. The candidate is locked into this column, disabling checkboxes, drag-and-drop, and bulk actions to preserve strict data integrity.
7. **REJECTED**: Dragging a candidate here fires an automated polite rejection email webhook.

### Phase 4: Candidate Transparency & Reporting
1. **Dynamic Candidate Portal**: When a candidate logs back into their invite link, the UI dynamically reflects their `atsStage` in real-time (e.g., displaying a celebratory "Offer Extended" card or a "Background Verification" badge).
2. **PDF Exports**: HR can click "Export Report" to generate high-fidelity, paginated, black-and-white PDFs of candidate transcripts and AI feedback for stakeholders.
3. **CSV Bulk Actions**: HR can use the **Export CSV** tool to download pipeline analytics, or the **Import & Invite CSV** tool to parse a spreadsheet of emails and automatically dispatch hundreds of BCC invite links instantly.

## Summary
The system is built on a unidirectional flow: **Sourcing -> AI Evaluation -> Human Validation -> Automated Onboarding**. Every interaction is logged in the relational database, ensuring a single source of truth across both the HR and Candidate portals.
