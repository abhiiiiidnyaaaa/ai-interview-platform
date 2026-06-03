"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getScoreColor, getScoreBgColor, formatDuration } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";

export default function ResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const unwrappedParams = use(params);
  const id = unwrappedParams.id;
  const { user } = useAuthStore();
  const [interview, setInterview] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchResults() {
      try {
        const res = await fetch(`/api/interview/${id}`);
        const data = await res.json();
        if (res.ok) {
          setInterview(data.data);
        }
      } catch (error) {
        console.error("Failed to load results", error);
      } finally {
        setIsLoading(false);
      }
    }
    fetchResults();
  }, [id]);

  if (isLoading) {
    return <div className="flex h-64 items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>;
  }

  if (!interview) return <div>Interview not found</div>;

  const percentage = interview.maxScore ? Math.round((interview.totalScore / interview.maxScore) * 100) : 0;

  const exportToPDF = () => {
    try {
      // Inject print styles dynamically to hide UI and format the PDF perfectly
      const style = document.createElement('style');
      style.innerHTML = `
        @media print {
          @page { margin: 1cm; size: auto; }
          
          /* Force everything to black text on white background */
          body, #report-container, main, html { background: white !important; color: black !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          * { 
            color: black !important; 
            text-shadow: none !important; 
            border-color: #e5e7eb !important;
          }
          
          /* Reset dark mode card backgrounds to white or very light gray */
          .bg-card, .glass-card, .bg-black\\/60, .bg-black\\/40, .bg-black\\/20, [class*="bg-"] { 
            background-color: white !important; 
            background: white !important; 
            border: 1px solid #e5e7eb !important; 
          }
          
          /* Keep specific accent colors for emphasis (like green/red/primary) */
          .text-primary, .text-emerald-400, .text-emerald-500, .text-destructive, .text-amber-400, .text-\\[\\#10b981\\] { 
            color: inherit !important; /* Allow these to be overridden specifically below */
          }
          .text-emerald-400, .text-emerald-500 { color: #059669 !important; font-weight: bold !important; }
          .text-destructive { color: #dc2626 !important; font-weight: bold !important; }
          .text-amber-400 { color: #d97706 !important; font-weight: bold !important; }
          .text-primary { color: #2563eb !important; }
          
          /* Hide all buttons and navigation elements */
          button, nav, aside, .no-print { display: none !important; }
          
          /* Allow multi-page printing by resetting height and overflow */
          html, body, main { 
            height: auto !important; 
            min-height: auto !important; 
            overflow: visible !important; 
          }
          
          /* Only show the report container */
          body * { visibility: hidden; }
          #report-container, #report-container * { visibility: visible; }
          
          /* Use normal flow so it spans multiple pages natively */
          #report-container { 
            position: relative !important; 
            width: 100% !important; 
            margin: 0 !important; 
            padding: 0 !important; 
          }
          
          /* Ensure elements do not break awkwardly across pages */
          .card, .border, .mb-8 { break-inside: avoid; page-break-inside: avoid; }
        }
      `;
      document.head.appendChild(style);
      
      // Trigger native browser print dialogue (allows Save as PDF)
      window.print();
      
      // Cleanup styles after print dialog closes
      setTimeout(() => {
        document.head.removeChild(style);
      }, 2000);
    } catch (err) {
      console.error('Failed to export PDF', err);
      alert('Failed to generate PDF. Please try again.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12" id="report-container">
      {/* Header Summary */}
      <div className="flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl font-bold tracking-tight">Interview Results</h1>
            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 uppercase">
              {interview.role}
            </Badge>
          </div>
          <p className="text-muted-foreground">
            {interview.user?.name && <span className="font-bold text-white mr-2">{interview.user.name}</span>}
            Completed on {new Date(interview.createdAt).toLocaleDateString()} • Duration: {formatDuration(interview.duration || 0)}
          </p>
        </div>
        <div className="flex gap-3">
          {(user as any)?.role === "hr" && (
            <Button variant="outline" onClick={exportToPDF} className="bg-[#3b82f6]/10 text-[#60a5fa] border-[#3b82f6]/20 hover:bg-[#3b82f6]/20">
              Export to PDF
            </Button>
          )}
          {(!interview.application && (user as any)?.role !== "hr") && (
            <Button variant="outline" onClick={exportToPDF} className="bg-[#3b82f6]/10 text-[#60a5fa] border-[#3b82f6]/20 hover:bg-[#3b82f6]/20">
              Export to PDF
            </Button>
          )}
          <Link href={(user as any)?.role === "hr" && interview.application ? `/hr/jobs/${interview.application.jobListing.id}` : "/dashboard"}>
            <Button variant="outline">Back</Button>
          </Link>
        </div>
      </div>

      {/* Main Score & Feedback */}
      <div className="grid md:grid-cols-3 gap-6">
        <Card className={`col-span-1 border-white/10 shadow-[0_8px_30px_rgb(0,0,0,0.4)] backdrop-blur-xl bg-black/40 ring-1 ring-white/5`}>
          <CardContent className="flex flex-col items-center justify-center h-full p-8 text-center">
            <div className={`text-6xl font-bold mb-2 ${getScoreColor(interview.totalScore, interview.maxScore)} drop-shadow-md`}>
              {percentage}%
            </div>
            <div className="text-white/80 font-medium uppercase tracking-widest text-sm">Overall Score</div>
            <div className="mt-6 text-sm">
              {percentage >= 80 ? "Excellent performance! You're ready for the real thing." :
               percentage >= 60 ? "Good job, but there's room for improvement." :
               "Keep practicing! Focus on the fundamentals."}
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-2 border-white/10 shadow-[0_8px_30px_rgb(0,0,0,0.4)] backdrop-blur-xl bg-black/40 ring-1 ring-white/5">
          <CardHeader className="border-b border-white/5 pb-4">
            <CardTitle className="text-primary font-bold tracking-wide uppercase text-sm flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
              Expert Review
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg leading-relaxed text-foreground/90">
              {interview.feedback}
            </p>
            <div className="grid sm:grid-cols-2 gap-6 mt-8">
              <div className="space-y-3">
                <h4 className="font-semibold flex items-center gap-2 text-[#10b981]">
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                  Key Strengths
                </h4>
                <ul className="space-y-2">
                  {interview.strengths?.map((s: string, i: number) => (
                    <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                      <span className="text-[#10b981] mt-1">•</span> {s}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="space-y-3">
                <h4 className="font-semibold flex items-center gap-2 text-[#f59e0b]">
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                  Areas to Improve
                </h4>
                <ul className="space-y-2">
                  {interview.weaknesses?.map((w: string, i: number) => (
                    <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                      <span className="text-[#f59e0b] mt-1">•</span> {w}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Question Breakdown */}
      <h2 className="text-2xl font-bold mt-12 mb-6">Detailed Breakdown</h2>
      <div className="space-y-6">
        {interview.questions.map((q: any) => (
          <Card key={q.id} className="overflow-hidden border-white/10 shadow-[0_8px_30px_rgb(0,0,0,0.3)] backdrop-blur-xl bg-black/40 ring-1 ring-white/5">
            <div className="bg-secondary/30 p-4 border-b border-border/50 flex flex-col sm:flex-row justify-between gap-4">
              <div className="flex items-start gap-3">
                <Badge variant="outline" className="mt-0.5">Q{q.questionNumber}</Badge>
                <div className="font-medium">{q.questionText}</div>
              </div>
              <div className="shrink-0 flex items-center gap-2 bg-background px-3 py-1.5 rounded-md border shadow-sm">
                <span className="text-xs text-muted-foreground uppercase font-semibold">Score</span>
                <span className={`font-bold ${getScoreColor(q.score, q.maxScore)}`}>{q.score}/{q.maxScore}</span>
              </div>
            </div>
            
            <div className="p-6 grid md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">Your Answer</h4>
                  <div className="space-y-4">
                    {(() => {
                      if (!q.userAnswer) return <div className="p-4 rounded-lg bg-secondary/10 border text-sm italic text-muted-foreground">No answer provided.</div>;
                      
                      const codeMatch = q.userAnswer.match(/Code Submitted:\n([\s\S]*?)(?=\n\nWritten Response:)/);
                      const textMatch = q.userAnswer.match(/Written Response:\n([\s\S]*?)(?=\n\nTerminal Output:)/);
                      const terminalMatch = q.userAnswer.match(/Terminal Output:\n([\s\S]*?)(?=\n\nSpoken Transcript:)/);
                      const transcriptMatch = q.userAnswer.match(/Spoken Transcript:\n([\s\S]*)$/);

                      const code = codeMatch ? codeMatch[1].trim() : "";
                      const text = textMatch ? textMatch[1].trim() : "";
                      const terminal = terminalMatch ? terminalMatch[1].trim() : "";
                      const transcript = transcriptMatch ? transcriptMatch[1].trim() : "";

                      const showCode = code && code !== "// Write your solution here...";
                      
                      return (
                        <>
                          {showCode && (
                            <div className="bg-black/60 rounded-xl overflow-hidden border border-white/5 relative">
                              <div className="absolute top-0 right-0 px-2 py-1 bg-white/10 text-[10px] font-mono text-muted-foreground rounded-bl-lg">Code Extracted</div>
                              <pre className="p-4 text-xs font-mono text-[#4ade80] overflow-x-auto whitespace-pre-wrap">{code}</pre>
                            </div>
                          )}
                          {text && (
                            <div className="rounded-lg border border-border/50 bg-secondary/10 p-4 text-sm leading-relaxed text-white/90">
                              {text}
                            </div>
                          )}
                          {transcript && transcript !== "No spoken answer provided." && (
                            <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 text-sm italic leading-relaxed text-primary/80">
                              <span className="block text-[10px] font-bold uppercase tracking-wider mb-1 not-italic opacity-70">Spoken Answer:</span>
                              "{transcript}"
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>
                
                <div className="flex gap-4 p-4 rounded-lg bg-background border">
                  <div className="flex-1 text-center">
                    <div className="text-xl font-bold">{q.accuracy || 0}/10</div>
                    <div className="text-xs text-muted-foreground">Accuracy</div>
                  </div>
                  <div className="w-px bg-border"></div>
                  <div className="flex-1 text-center">
                    <div className="text-xl font-bold">{q.completeness || 0}/10</div>
                    <div className="text-xs text-muted-foreground">Completeness</div>
                  </div>
                  <div className="w-px bg-border"></div>
                  <div className="flex-1 text-center">
                    <div className="text-xl font-bold">{q.communication || 0}/10</div>
                    <div className="text-xs text-muted-foreground">Communication</div>
                  </div>
                </div>
              </div>
              
              <div className="space-y-6">
                <div>
                  <h4 className="text-sm font-semibold text-primary uppercase tracking-wider mb-2">Expert Review</h4>
                  <p className="text-sm leading-relaxed text-white/80">{q.aiFeedback}</p>
                  {q.idealAnswer && (
                    <div className="mt-4">
                      <h4 className="text-sm font-semibold text-[#10b981] uppercase tracking-wider mb-2">Ideal Answer</h4>
                      <div className="p-4 rounded-lg border border-[#10b981]/20 bg-[#10b981]/5 text-sm leading-relaxed">
                        {q.idealAnswer}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
