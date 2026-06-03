"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/stores/auth.store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Users, Copy, CheckCircle2, LayoutDashboard, Briefcase, ChevronRight } from "lucide-react";
import { INTERVIEW_ROLES, INTERVIEW_TYPES, DIFFICULTY_LEVELS, INTERVIEW_FORMATS } from "@/lib/utils";

export default function HRDashboardPage() {
  const user = useAuthStore((state) => state.user);
  const [jobs, setJobs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Create Job Modal State
  const [isCreating, setIsCreating] = useState(false);
  const [newJob, setNewJob] = useState<{ title: string; rounds: any[] }>({
    title: "",
    rounds: [
      {
        name: "Technical Assessment",
        role: "frontend",
        type: "technical",
        difficulty: "medium",
        format: "mixed",
        questionCount: 5
      }
    ]
  });

  const [copiedLink, setCopiedLink] = useState<string | null>(null);

  const fetchJobs = async () => {
    try {
      const res = await fetch("/api/hr/jobs");
      if (res.ok) {
        const data = await res.json();
        setJobs(data.data);
      }
    } catch (error) {
      console.error("Failed to fetch jobs", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  const handleCreateJob = async () => {
    if (!newJob.title.trim()) return alert("Title is required!");
    
    try {
      const res = await fetch("/api/hr/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newJob)
      });
      if (res.ok) {
        setIsCreating(false);
        fetchJobs();
        setNewJob({ 
          title: "", 
          rounds: [{
            name: "Technical Assessment", role: "frontend", type: "technical", difficulty: "medium", format: "mixed", questionCount: 5
          }] 
        });
      } else {
        alert("Failed to create job listing.");
      }
    } catch (error) {
      console.error("Error creating job:", error);
    }
  };

  const copyToClipboard = (jobId: string) => {
    const inviteLink = `${window.location.origin}/invite/${jobId}`;
    navigator.clipboard.writeText(inviteLink);
    setCopiedLink(jobId);
    setTimeout(() => setCopiedLink(null), 3000);
  };

  if (isLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="animate-spin w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full"></div>
      </div>
    );
  }

  return (
    <div className="space-y-12 pb-24">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 mb-4 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-sm font-semibold">
            <LayoutDashboard size={16} /> HR Command Center
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-gradient leading-tight">
            Manage Campaigns
          </h1>
          <p className="text-muted-foreground mt-2 text-lg">
            Create job listings, generate invite links, and review candidates.
          </p>
        </div>
        <Button 
          onClick={() => setIsCreating(true)}
          className="glow-primary bg-primary text-white font-bold h-12 px-6 rounded-full shadow-[0_0_20px_rgba(59,130,246,0.3)] hover:scale-105 transition-transform"
        >
          <Plus className="mr-2 h-5 w-5" /> New Job Campaign
        </Button>
      </div>

      {/* Create Job Form (Inline) */}
      {isCreating && (
        <div className="glass-card rounded-[2rem] p-8 border border-primary/30 shadow-[0_0_50px_rgba(59,130,246,0.15)] animate-in fade-in slide-in-from-top-4">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold flex items-center gap-3">
              <Briefcase className="text-primary" /> Create New Listing
            </h2>
            <Button variant="ghost" onClick={() => setIsCreating(false)} className="text-muted-foreground hover:text-white">Cancel</Button>
          </div>
          
          {/* AI JD Parsing Section */}
          <div className="mb-8 p-6 rounded-2xl bg-gradient-to-r from-primary/10 to-transparent border border-primary/20">
            <h3 className="text-sm font-bold text-primary mb-3 flex items-center gap-2">✨ AI Campaign Generator (Multi-Round)</h3>
            <textarea 
              placeholder="Paste the raw Job Description here. The AI will automatically construct a Multi-Round Assessment sequence for you..."
              className="w-full h-24 bg-black/40 border border-white/10 rounded-xl p-4 text-sm text-white focus:outline-none focus:border-primary transition-colors resize-none mb-3 placeholder:text-muted-foreground/50"
              id="jd-input"
            />
            <Button 
              onClick={async () => {
                const jdText = (document.getElementById('jd-input') as HTMLTextAreaElement).value;
                if (!jdText.trim()) return alert("Please paste a Job Description first.");
                
                const btn = document.getElementById('parse-btn');
                if (btn) btn.innerHTML = "Parsing with MCP... <div class='ml-2 animate-spin w-4 h-4 border-2 border-white/20 border-t-white rounded-full'></div>";
                
                try {
                  const res = await fetch("/api/hr/parse-jd", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ jdText })
                  });
                  if (res.ok) {
                    const data = await res.json();
                    setNewJob({ title: data.data.title, rounds: data.data.rounds });
                  }
                } catch (e) {
                  console.error(e);
                } finally {
                  if (btn) btn.innerHTML = "Auto-fill Configuration";
                }
              }}
              id="parse-btn"
              className="bg-white/10 hover:bg-white/20 text-white border border-white/10 rounded-lg text-sm h-9 px-4 flex items-center"
            >
              Auto-fill Configuration
            </Button>
          </div>
          
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold text-white/80">Job Title</label>
              <input 
                type="text" 
                placeholder="e.g. Senior React Developer" 
                value={newJob.title}
                onChange={(e) => setNewJob({ ...newJob, title: e.target.value })}
                className="bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary transition-colors"
              />
            </div>

            <div className="border border-white/10 rounded-2xl overflow-hidden">
              <div className="bg-white/5 px-6 py-3 border-b border-white/10 flex justify-between items-center">
                <h3 className="font-bold text-white">Assessment Pipeline</h3>
              </div>
              <div className="p-6 grid gap-4">
                {newJob.rounds.map((round, idx) => (
                  <div key={idx} className="bg-black/40 border border-white/10 p-4 rounded-xl flex flex-col md:flex-row gap-4 items-center">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/20 text-primary font-bold shrink-0">
                      {idx + 1}
                    </div>
                    <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Round Name</p>
                        <p className="font-semibold text-white">{round.name}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Type</p>
                        <p className="font-semibold text-white capitalize">{round.type} ({round.format})</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Difficulty</p>
                        <p className="font-semibold text-amber-400 capitalize">{round.difficulty}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Questions</p>
                        <p className="font-semibold text-white">{round.questionCount}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          
          <div className="mt-8 flex justify-end">
            <Button onClick={handleCreateJob} className="bg-primary text-white font-bold h-12 px-8 rounded-xl hover:bg-primary/90">
              Create Campaign
            </Button>
          </div>
        </div>
      )}

      {/* Active Jobs List */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {jobs.length === 0 && !isCreating ? (
          <div className="col-span-full py-20 flex flex-col items-center justify-center text-muted-foreground/50 border border-dashed border-white/10 rounded-3xl bg-white/[0.01]">
            <Briefcase size={48} className="mb-4 opacity-50" />
            <p className="text-lg">No active campaigns.</p>
            <p className="text-sm">Create one to start inviting candidates!</p>
          </div>
        ) : (
          jobs.map((job) => (
            <div key={job.id} className="glass-card rounded-[2rem] p-6 border border-white/10 hover:border-primary/40 transition-all duration-300 group flex flex-col">
              <div className="flex justify-between items-start mb-4">
                <div className="flex flex-col gap-1">
                  <h3 className="text-xl font-bold text-white leading-tight">{job.title}</h3>
                  <div className="flex gap-2 text-xs text-muted-foreground font-mono mt-1">
                    <span className="capitalize text-primary/80">{job.rounds?.length || 1} Assessment Rounds</span>
                  </div>
                </div>
                <Badge variant={job.isActive ? "default" : "secondary"} className={job.isActive ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" : ""}>
                  {job.isActive ? "Active" : "Closed"}
                </Badge>
              </div>

              <div className="flex items-center gap-3 py-4 border-y border-white/[0.04] my-auto">
                <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center">
                  <Users size={18} className="text-blue-400" />
                </div>
                <div className="flex flex-col">
                  <span className="text-2xl font-black text-white">{job._count?.applications || 0}</span>
                  <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Candidates Processing</span>
                </div>
              </div>

              <div className="flex items-center gap-3 mt-6">
                <Button 
                  onClick={() => copyToClipboard(job.id)}
                  variant="outline" 
                  className="flex-1 bg-white/5 border-white/10 hover:bg-white/10 text-white font-semibold rounded-xl h-11"
                >
                  {copiedLink === job.id ? <><CheckCircle2 className="mr-2 h-4 w-4 text-emerald-400" /> Copied!</> : <><Copy className="mr-2 h-4 w-4" /> Copy Invite Link</>}
                </Button>
                <Link href={`/hr/jobs/${job.id}`}>
                  <Button className="w-11 h-11 p-0 bg-primary/20 hover:bg-primary text-primary hover:text-white rounded-xl transition-colors">
                    <ChevronRight size={20} />
                  </Button>
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
