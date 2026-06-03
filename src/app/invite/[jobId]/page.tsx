"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuthStore } from "@/stores/auth.store";
import { Briefcase, Building, Clock, BrainCircuit, Play, Upload, Code, Video, Calendar } from "lucide-react";

export default function InvitePage({ params }: { params: Promise<{ jobId: string }> }) {
  const router = useRouter();
  const { jobId } = use(params);
  const { isAuthenticated } = useAuthStore();
  
  const [job, setJob] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [githubUsername, setGithubUsername] = useState("");
  const [resumeFile, setResumeFile] = useState<File | null>(null);

  useEffect(() => {
    async function fetchJob() {
      try {
        const res = await fetch(`/api/invite/${jobId}`);
        const data = await res.json();
        
        if (res.ok) {
          setJob(data.data);
        } else {
          setError(data.error);
        }
      } catch (err) {
        setError("Failed to load invite details.");
      } finally {
        setIsLoading(false);
      }
    }
    fetchJob();
  }, [jobId]);

  const handleStartInterview = async () => {
    if (!isAuthenticated) {
      // Redirect to login, then come back here
      router.push(`/login?redirect=/invite/${jobId}`);
      return;
    }

    setIsStarting(true);
    let resumePath = "";

    try {
      if (resumeFile) {
        const formData = new FormData();
        formData.append("file", resumeFile);
        const uploadRes = await fetch("/api/upload-resume", {
          method: "POST",
          body: formData,
        });
        if (uploadRes.ok) {
          const uploadData = await uploadRes.json();
          resumePath = uploadData.filePath;
        }
      }

      const res = await fetch(`/api/invite/${jobId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ githubUsername, resumePath })
      });
      const data = await res.json();
      
      if (res.ok) {
        // Redirect directly to the locked interview session!
        router.push(`/interview/${data.data.id}`);
      } else {
        setError(data.error);
        setIsStarting(false);
      }
    } catch (err) {
      setError("Failed to start the interview.");
      setIsStarting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full"></div>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="glass-card max-w-lg w-full p-10 rounded-3xl text-center space-y-6">
          <div className="w-20 h-20 bg-destructive/20 rounded-full flex items-center justify-center mx-auto text-destructive">
            <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-white">Invite Invalid</h1>
          <p className="text-muted-foreground text-lg">{error || "This invite link is either invalid or the campaign has been closed by the organization."}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(59,130,246,0.15),transparent_50%)]" />
      
      <main className="flex-1 flex flex-col justify-center p-4 md:p-8 max-w-7xl mx-auto w-full">
        <div className="glass-card w-full rounded-[2.5rem] p-8 md:p-12 shadow-[0_0_50px_rgba(0,0,0,0.5)] border border-white/10 relative overflow-hidden">
          {/* Top subtle glow */}
          <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
            {/* LEFT COLUMN: Header & Pipeline Roadmap */}
            <div className="lg:col-span-7 flex flex-col justify-center space-y-10">
              <div className="text-left space-y-4">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/20 to-accent/20 border border-primary/30 text-primary mb-2 shadow-[0_0_20px_rgba(59,130,246,0.3)]">
                  <Briefcase size={32} />
                </div>
                <h1 className="text-4xl md:text-5xl font-black text-white drop-shadow-lg leading-tight">
                  You've Been Invited
                </h1>
                <p className="text-xl text-muted-foreground">
                  to an AI-proctored technical assessment by <strong className="text-white">{job.organization.name}</strong>.
                </p>
              </div>

              <div className="bg-black/40 border border-white/5 rounded-3xl p-8 space-y-6 text-left">
                <div>
                  <h2 className="text-2xl font-bold text-white mb-1">{job.title}</h2>
                  <p className="text-primary font-semibold tracking-wide uppercase text-sm mb-6">Assessment Pipeline Roadmap</p>
                </div>

                <div className="space-y-4 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:ml-[1.25rem] md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-primary/50 before:to-transparent">
                  {job.rounds?.map((round: any, idx: number) => {
                    const stepNum = round.stepNumber;
                    const currentStep = job.application?.currentStep || 1;
                    
                    const isCompleted = stepNum < currentStep;
                    const isActive = stepNum === currentStep;
                    const isLocked = stepNum > currentStep;
                    
                    return (
                    <div key={idx} className={`relative flex items-center justify-between md:justify-normal group ${isActive ? 'is-active' : ''}`}>
                      <div className={`flex items-center justify-center w-10 h-10 rounded-full border-4 border-black font-bold shrink-0 z-10 transition-colors ${isCompleted ? 'bg-emerald-500 text-white' : isActive ? 'bg-primary text-white shadow-[0_0_0_2px_rgba(59,130,246,0.3)]' : 'bg-zinc-800 text-zinc-500'}`}>
                        {isCompleted ? "✓" : (idx + 1)}
                      </div>
                      
                      <div className={`w-[calc(100%-3rem)] md:w-full p-4 rounded-2xl border ml-4 shadow-lg transition-colors ${isActive ? 'bg-white/10 border-primary/50' : 'bg-white/5 border-white/5'}`}>
                        <div className="flex items-center justify-between mb-1">
                          <h3 className={`font-bold text-lg ${isLocked ? 'text-white/50' : 'text-white'}`}>{round.name}</h3>
                          <Badge variant="outline" className={`${isCompleted ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : isActive ? 'bg-accent/10 text-accent border-accent/20' : 'bg-zinc-500/10 text-zinc-500 border-zinc-500/20'} text-[10px]`}>
                            {isCompleted ? "Completed" : isLocked ? "Locked" : `${round.questionCount} Qs`}
                          </Badge>
                        </div>
                        <div className={`flex flex-wrap gap-2 mt-2 ${isLocked ? 'opacity-50' : ''}`}>
                          <span className="text-xs font-mono text-muted-foreground capitalize">{round.type}</span>
                          <span className="text-xs font-mono text-muted-foreground">•</span>
                          <span className="text-xs font-mono text-muted-foreground capitalize">{round.format}</span>
                          <span className="text-xs font-mono text-muted-foreground">•</span>
                          <span className="text-xs font-mono text-amber-400/80 capitalize">{round.difficulty}</span>
                        </div>
                        
                        {isActive && job.application && (
                          <Button 
                            size="sm" 
                            onClick={handleStartInterview} 
                            disabled={isStarting}
                            className="mt-4 w-full bg-primary hover:bg-primary/90 text-white font-bold"
                          >
                            {isStarting ? "Generating..." : "Take Test"} <Play size={14} className="ml-2" fill="currentColor" />
                          </Button>
                        )}
                      </div>
                    </div>
                  )})}
                </div>
                
                <div className="flex justify-center pt-4">
                  <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 font-bold tracking-widest text-[10px]">
                    PROCTORED PIPELINE
                  </Badge>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Profile & Actions */}
            <div className="lg:col-span-5 flex flex-col justify-center space-y-6">
              {!job.application && (
                <div className="bg-black/40 border border-white/5 rounded-3xl p-8 space-y-6 text-left shadow-xl">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-full bg-accent/20 text-accent flex items-center justify-center">
                      <BrainCircuit size={20} />
                    </div>
                    <h3 className="text-xl font-bold text-white">Candidate Profile</h3>
                  </div>
                  
                  <div className="space-y-6">
                    <div className="space-y-3">
                      <label className="text-sm font-bold text-white/80 flex items-center gap-2">
                        <Code size={16} /> GitHub Username <span className="text-[10px] uppercase font-bold text-muted-foreground ml-auto bg-white/5 px-2 py-1 rounded-sm">Optional</span>
                      </label>
                      <input 
                        type="text" 
                        placeholder="e.g. torvalds" 
                        value={githubUsername}
                        onChange={(e) => setGithubUsername(e.target.value)}
                        className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary transition-colors"
                      />
                    </div>
                    <div className="space-y-3">
                      <label className="text-sm font-bold text-white/80 flex items-center gap-2">
                        <Upload size={16} /> Resume PDF <span className="text-[10px] uppercase font-bold text-muted-foreground ml-auto bg-white/5 px-2 py-1 rounded-sm">Optional</span>
                      </label>
                      <input 
                        type="file" 
                        accept=".pdf"
                        onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                        className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-primary transition-colors file:mr-4 file:py-1 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-primary/20 file:text-primary hover:file:bg-primary/30"
                      />
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-primary/5 border border-primary/10">
                    <p className="text-xs text-primary/80 leading-relaxed font-medium">Uploading these will allow our AI to hyper-personalize your technical questions based on your actual past experience and projects.</p>
                  </div>
                </div>
              )}

              <div className="text-center space-y-6">
                {!isAuthenticated && (
                  <div className="bg-amber-400/10 border border-amber-400/20 rounded-2xl p-4">
                    <p className="text-sm text-amber-400 font-semibold">
                      You will be asked to log in or create a candidate account before starting.
                    </p>
                  </div>
                )}
                
                {job.application?.currentStep > job.rounds?.length ? (
                  <div className="space-y-4">
                    {/* Status Card based on ATS Stage */}
                    {job.application.atsStage === "REJECTED" ? (
                      <div className="p-8 bg-rose-500/10 border border-rose-500/20 rounded-3xl flex flex-col items-center gap-3">
                        <div className="w-20 h-20 bg-rose-500/20 text-rose-500 rounded-full flex items-center justify-center font-bold text-3xl">!</div>
                        <h3 className="text-2xl font-bold text-white mt-4">Status Update</h3>
                        <p className="text-rose-400/80 text-sm">After careful consideration, we have decided to move forward with other candidates. We wish you the best!</p>
                      </div>
                    ) : job.application.atsStage === "OFFERED" ? (
                      <div className="p-8 bg-emerald-500/10 border border-emerald-500/20 rounded-3xl flex flex-col items-center gap-3 relative overflow-hidden">
                        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-emerald-500 to-transparent opacity-50" />
                        <div className="w-20 h-20 bg-emerald-500 text-white rounded-full flex items-center justify-center font-bold text-4xl shadow-[0_0_30px_rgba(16,185,129,0.4)]">🎉</div>
                        <h3 className="text-2xl font-bold text-white mt-4">Offer Extended!</h3>
                        <p className="text-emerald-400/80 text-sm">Congratulations! Please check your email for the official offer letter details.</p>
                      </div>
                    ) : job.application.atsStage === "VERIFICATION" ? (
                      <div className="p-8 bg-cyan-500/10 border border-cyan-500/20 rounded-3xl flex flex-col items-center gap-3">
                        <div className="w-20 h-20 bg-cyan-500/20 text-cyan-500 rounded-full flex items-center justify-center font-bold text-3xl">🛡️</div>
                        <h3 className="text-2xl font-bold text-white mt-4">Background Verification</h3>
                        <p className="text-cyan-400/80 text-sm">We are currently verifying your details. HR will be in touch soon.</p>
                      </div>
                    ) : job.application.atsStage === "HIRED" ? (
                      <div className="p-8 bg-teal-500/20 border border-teal-500/40 rounded-3xl flex flex-col items-center gap-3">
                        <div className="w-20 h-20 bg-teal-500 text-white rounded-full flex items-center justify-center font-bold text-4xl shadow-[0_0_40px_rgba(20,184,166,0.6)]">💼</div>
                        <h3 className="text-3xl font-black text-white mt-4">Welcome Aboard!</h3>
                        <p className="text-teal-400 font-bold text-sm">You are officially hired. We can&apos;t wait to start working with you.</p>
                      </div>
                    ) : (
                      <div className="p-8 bg-blue-500/10 border border-blue-500/20 rounded-3xl flex flex-col items-center gap-3">
                        <div className="w-20 h-20 bg-blue-500 text-white rounded-full flex items-center justify-center font-bold text-4xl shadow-[0_0_30px_rgba(59,130,246,0.4)]">✓</div>
                        <h3 className="text-2xl font-bold text-white mt-4">Application Submitted!</h3>
                        <p className="text-blue-400/80 text-sm">Your AI interviews are complete and your application is currently under review.</p>
                      </div>
                    )}                    {job.application.humanInterviewDate && (
                      <div className="p-8 bg-fuchsia-500/10 border border-fuchsia-500/20 rounded-3xl flex flex-col items-center gap-4 relative overflow-hidden">
                        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-fuchsia-500 to-transparent opacity-50" />
                        <div className="w-16 h-16 bg-fuchsia-500/20 text-fuchsia-400 rounded-2xl flex items-center justify-center font-bold text-2xl border border-fuchsia-500/30">
                          <Video size={28} />
                        </div>
                        <div className="text-center">
                          <h3 className="text-xl font-black text-white">Final Interview Scheduled</h3>
                          <p className="text-muted-foreground text-sm mt-1">You have been invited to a live human interview!</p>
                        </div>
                        
                        <div className="flex gap-4 w-full mt-2">
                          <div className="flex-1 bg-black/40 border border-white/5 rounded-xl p-4 text-center">
                            <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider mb-1 flex justify-center items-center gap-1"><Calendar size={10} /> Date & Time</div>
                            <div className="text-white font-bold">{new Date(job.application.humanInterviewDate).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</div>
                          </div>
                        </div>

                        {job.application.humanInterviewLink && (
                          <a href={job.application.humanInterviewLink} target="_blank" rel="noopener noreferrer" className="w-full mt-2">
                            <Button size="lg" className="w-full bg-fuchsia-600 hover:bg-fuchsia-500 text-white font-bold h-14 rounded-xl text-lg shadow-[0_0_20px_rgba(217,70,239,0.4)] transition-transform hover:scale-105">
                              <Video size={18} className="mr-2" /> Join Meeting Link
                            </Button>
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                ) : !job.application && (
                  <Button 
                    size="lg" 
                    onClick={handleStartInterview} 
                    disabled={isStarting}
                    className="w-full h-[4.5rem] rounded-2xl text-xl font-black bg-gradient-to-r from-primary to-blue-600 hover:from-primary hover:to-blue-500 text-white shadow-[0_0_40px_rgba(59,130,246,0.3)] hover:shadow-[0_0_50px_rgba(59,130,246,0.5)] hover:scale-[1.02] transition-all duration-300"
                  >
                    {isStarting ? (
                      <div className="flex items-center gap-3">
                        <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin" />
                        Generating Assessment...
                      </div>
                    ) : (
                      <div className="flex items-center justify-center gap-3">
                        {isAuthenticated ? "Begin Assessment" : "Login & Begin"} <Play size={20} fill="currentColor" />
                      </div>
                    )}
                  </Button>
                )}
                
                {(!job.application || job.application?.currentStep <= job.rounds?.length) && (
                  <p className="text-xs text-muted-foreground font-medium max-w-sm mx-auto opacity-70">
                    Ensure you are in a quiet environment. Your webcam and browser activity will be monitored during the assessment.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
