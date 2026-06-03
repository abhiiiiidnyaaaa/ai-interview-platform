"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { INTERVIEW_ROLES, INTERVIEW_TYPES, DIFFICULTY_LEVELS, INTERVIEW_FORMATS } from "@/lib/utils";

export default function InterviewSetupPage() {
  const router = useRouter();

  const [role, setRole] = useState("frontend");
  const [type, setType] = useState("technical");
  const [difficulty, setDifficulty] = useState("medium");
  const [format, setFormat] = useState("mixed");
  const [questionCount, setQuestionCount] = useState(5);
  const [githubUsername, setGithubUsername] = useState("");
  const [resumeFile, setResumeFile] = useState<File | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [error, setError] = useState("");

  const handleStart = async () => {
    setIsLoading(true);
    setLoadingProgress(0);
    setError("");

    const progressInterval = setInterval(() => {
      setLoadingProgress((prev) => {
        if (prev >= 95) return prev;
        const jump = Math.random() * 20;
        return Math.min(prev + jump, 95);
      });
    }, 400);

    try {
      let resumePath = undefined;

      // 1. Upload Resume via MCP Upload Route
      if (resumeFile) {
        const formData = new FormData();
        formData.append("file", resumeFile);
        const uploadRes = await fetch("/api/upload-resume", {
          method: "POST",
          body: formData,
        });

        const uploadData = await uploadRes.json();
        if (!uploadRes.ok) throw new Error(uploadData.error || "Failed to upload resume");
        resumePath = uploadData.filePath;
      }

      // 2. Start Interview
      const payload: any = { role, type, difficulty, format, questionCount };
      if (githubUsername.trim()) payload.githubUsername = githubUsername.trim();
      if (resumePath) payload.resumePath = resumePath;

      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to start interview");
      }

      clearInterval(progressInterval);
      setLoadingProgress(100);

      setTimeout(() => {
        router.push(`/interview/${data.data.id}`);
      }, 400);
    } catch (err: any) {
      clearInterval(progressInterval);
      setError(err.message);
      setIsLoading(false);
      setLoadingProgress(0);
    }
  };

  return (
    <div className="w-full px-8 xl:px-16 2xl:px-24 space-y-16 pb-24">
      {/* ── Header ── */}
      <div className="flex flex-col items-center text-center max-w-3xl mx-auto mb-10 pt-8">
        <div className="inline-flex items-center gap-3 px-4 py-1.5 rounded-full bg-accent/20 border border-accent/40 text-accent text-sm font-black tracking-widest uppercase mb-6 shadow-[0_0_20px_rgba(168,85,247,0.3)] hover:scale-105 transition-transform cursor-default">
          <span className="w-2 h-2 rounded-full bg-accent animate-ping" />
          System Active
        </div>
        <h1 className="text-6xl md:text-7xl font-extrabold tracking-tight text-white drop-shadow-[0_0_25px_rgba(255,255,255,0.4)] leading-tight">
          Build Your Experience
        </h1>
        <p className="text-white/90 mt-6 text-2xl font-bold max-w-3xl leading-relaxed">
          Mix and match your perfect setup. We'll conjure up a super-personalized AI interviewer to chat with you! No stress, just flow.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm font-medium animate-in fade-in slide-in-from-top-4">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* ────── 1. Role ────── */}
        <div className="md:col-span-2 glass-card rounded-[2rem] overflow-hidden border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
          <div className="px-8 pt-8 pb-4 border-b border-white/[0.04] flex items-center gap-4 bg-black/20">
            <span className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/20 text-primary text-lg font-black shadow-[0_0_15px_rgba(59,130,246,0.4)]">1</span>
            <div>
              <h2 className="text-2xl font-bold text-white drop-shadow-md">Select Your Role</h2>
              <p className="text-sm text-white/60 mt-0.5">Which engineering discipline are you conquering today?</p>
            </div>
          </div>
          <div className="p-8">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-4">
              {INTERVIEW_ROLES.map((r) => (
                <button
                  key={r.value}
                  onClick={() => setRole(r.value)}
                  className={`flex flex-col items-center justify-center p-6 rounded-2xl border transition-all duration-500 hover:-translate-y-2 relative overflow-hidden group ${role === r.value
                      ? "border-primary bg-primary/20 text-white shadow-[0_0_30px_rgba(59,130,246,0.4)] scale-[1.05] z-10"
                      : "border-white/[0.08] bg-black/40 text-muted-foreground hover:border-primary/40 hover:bg-primary/10 hover:text-white"
                    }`}
                >
                  {role === r.value && <div className="absolute inset-0 bg-primary/30 blur-[20px] rounded-full animate-pulse" />}
                  <span className={`text-4xl mb-4 transition-transform duration-300 ${role === r.value ? 'scale-110 drop-shadow-[0_0_12px_rgba(255,255,255,0.8)]' : 'group-hover:scale-110 group-hover:text-primary group-hover:drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]'} relative z-10`}>{r.icon}</span>
                  <span className={`text-sm font-extrabold text-center leading-tight relative z-10 ${role === r.value ? 'tracking-wide' : ''}`}>{r.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ────── 2. Interview Type ────── */}
        <div className="glass-card rounded-[2rem] overflow-hidden border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
          <div className="px-8 pt-8 pb-4 border-b border-white/[0.04] flex items-center gap-4 bg-black/20">
            <span className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/20 text-primary text-lg font-black shadow-[0_0_15px_rgba(59,130,246,0.4)]">2</span>
            <div>
              <h2 className="text-2xl font-bold text-white drop-shadow-md">Combat Format</h2>
              <p className="text-sm text-white/60 mt-0.5">Choose your preferred battleground.</p>
            </div>
          </div>
          <div className="p-8 space-y-4">
            {INTERVIEW_TYPES.map((t) => (
              <button
                key={t.value}
                onClick={() => setType(t.value)}
                className={`w-full flex items-center gap-5 p-5 rounded-2xl border transition-all duration-300 text-left group overflow-hidden relative ${type === t.value
                    ? "border-emerald-500/50 bg-emerald-500/10 shadow-[inset_4px_0_0_#10b981,0_0_20px_rgba(16,185,129,0.15)]"
                    : "border-white/[0.06] bg-black/40 hover:border-emerald-500/30 hover:bg-emerald-500/5"
                  }`}
              >
                {type === t.value && <div className="absolute inset-0 bg-emerald-500/10 blur-[20px] rounded-full animate-pulse" />}
                <span className={`text-3xl shrink-0 transition-transform duration-300 relative z-10 ${type === t.value ? 'text-emerald-400 scale-110 drop-shadow-[0_0_10px_rgba(16,185,129,0.6)]' : 'text-white/50 group-hover:scale-110 group-hover:text-emerald-400'}`}>{t.icon}</span>
                <div className="relative z-10">
                  <div className={`font-extrabold text-lg tracking-wide ${type === t.value ? "text-emerald-400 drop-shadow-sm" : "text-white/80"}`}>
                    {t.label}
                  </div>
                  <div className={`text-sm mt-1 font-medium ${type === t.value ? "text-emerald-400/80" : "text-white/40"}`}>
                    {t.description}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* ────── 3. Question Format ────── */}
        <div className="md:col-span-2 glass-card rounded-[2rem] overflow-hidden border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
          <div className="px-8 pt-8 pb-4 border-b border-white/[0.04] flex items-center gap-4 bg-black/20">
            <span className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/20 text-primary text-lg font-black shadow-[0_0_15px_rgba(59,130,246,0.4)]">3</span>
            <div>
              <h2 className="text-2xl font-bold text-white drop-shadow-md">Question Format</h2>
              <p className="text-sm text-white/60 mt-0.5">How do you want to be evaluated?</p>
            </div>
          </div>
          <div className="p-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              {INTERVIEW_FORMATS.map((f) => (
                <button
                  key={f.value}
                  onClick={() => setFormat(f.value)}
                  className={`flex flex-col items-center justify-center p-6 rounded-2xl border transition-all duration-300 relative group overflow-hidden ${format === f.value
                      ? "border-primary bg-primary/20 text-white shadow-[0_0_20px_rgba(59,130,246,0.3)] scale-[1.03] z-10"
                      : "border-white/[0.08] bg-black/40 text-muted-foreground hover:border-primary/40 hover:bg-primary/10 hover:text-white"
                    }`}
                >
                  {format === f.value && <div className="absolute inset-0 bg-primary/20 blur-[20px] rounded-full animate-pulse" />}
                  <span className={`text-3xl mb-3 transition-transform duration-300 relative z-10 ${format === f.value ? 'scale-110 drop-shadow-[0_0_10px_rgba(255,255,255,0.6)] text-white' : 'group-hover:scale-110 group-hover:text-primary text-white/50'}`}>{f.icon}</span>
                  <span className={`text-base font-extrabold text-center relative z-10 tracking-wide ${format === f.value ? 'text-white drop-shadow-md' : 'text-white/80'}`}>{f.label}</span>
                  <span className={`text-xs mt-1 text-center font-medium relative z-10 ${format === f.value ? 'text-white/90' : 'text-white/40'}`}>{f.description}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ────── 4 & 5. Difficulty + Questions ────── */}
        <div className="space-y-8 flex flex-col">
          {/* Difficulty */}
          <div className="glass-card rounded-[2rem] overflow-hidden flex-1 border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
            <div className="px-8 pt-8 pb-4 border-b border-white/[0.04] flex items-center gap-4 bg-black/20">
              <span className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/20 text-primary text-lg font-black shadow-[0_0_15px_rgba(59,130,246,0.4)]">4</span>
              <div>
                <h2 className="text-3xl font-extrabold text-white drop-shadow-md">Pick Your Intensity</h2>
                <p className="text-lg text-white/70 mt-1 font-medium">How challenging should this be?</p>
              </div>
            </div>
            <div className="p-8 space-y-4">
              {DIFFICULTY_LEVELS.map((d) => (
                <button
                  key={d.value}
                  onClick={() => setDifficulty(d.value)}
                  className={`w-full flex justify-between items-center p-5 rounded-2xl border transition-all duration-300 group overflow-hidden relative ${difficulty === d.value
                      ? `border-${d.color}-500/60 bg-${d.color}-500/15 shadow-[inset_4px_0_0_var(--tw-shadow-color),0_0_20px_var(--tw-shadow-color)] shadow-${d.color}-500/30`
                      : `border-white/[0.06] bg-black/40 hover:border-${d.color}-500/30 hover:bg-${d.color}-500/5`
                    }`}
                >
                  {difficulty === d.value && <div className={`absolute inset-0 bg-${d.color}-500/20 blur-[20px] rounded-full animate-pulse`} />}
                  <div className="flex flex-col text-left relative z-10">
                    <span className={`font-extrabold text-lg tracking-wide ${difficulty === d.value ? `text-${d.color}-400 drop-shadow-sm` : 'text-white/80 group-hover:text-white'}`}>{d.label}</span>
                    <span className={`text-sm mt-1 font-medium ${difficulty === d.value ? `text-${d.color}-400/80` : 'text-white/40'}`}>{d.description}</span>
                  </div>
                  <div className={`w-6 h-6 rounded-full border-[3px] transition-all relative z-10 ${difficulty === d.value ? `border-${d.color}-400 bg-${d.color}-500 shadow-[0_0_12px_var(--tw-shadow-color)] shadow-${d.color}-500 scale-110` : "border-white/20 group-hover:border-white/40"}`} />
                </button>
              ))}
            </div>
          </div>

          {/* Question Count */}
          <div className="glass-card rounded-[2rem] overflow-hidden border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
            <div className="px-8 pt-8 pb-4 border-b border-white/[0.04] flex items-center gap-4 bg-black/20">
              <span className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/20 text-primary text-lg font-black shadow-[0_0_15px_rgba(59,130,246,0.4)]">5</span>
              <div>
                <h2 className="text-3xl font-extrabold text-white drop-shadow-md">How Many Rounds?</h2>
                <p className="text-lg text-white/70 mt-1 font-medium">Slide to set the duration.</p>
              </div>
            </div>
            <div className="p-8">
              <div className="flex items-center gap-8">
                <input
                  type="range"
                  min="3"
                  max="20"
                  value={questionCount}
                  onChange={(e) => setQuestionCount(parseInt(e.target.value))}
                  className="flex-1 accent-primary h-2 cursor-pointer bg-white/10 rounded-full appearance-none outline-none focus:ring-2 focus:ring-primary/50 hover:bg-white/20 transition-all"
                  style={{ backgroundImage: `linear-gradient(to right, #3b82f6 ${(questionCount - 3) / 17 * 100}%, transparent 0)` }}
                />
                <div className="w-20 h-20 shrink-0 flex items-center justify-center rounded-2xl bg-primary/20 border-2 border-primary/40 font-black text-4xl text-primary drop-shadow-[0_0_15px_rgba(59,130,246,0.5)]">
                  {questionCount}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ────── 6. Context Integration ────── */}
        <div className="md:col-span-2 glass-card rounded-[2rem] overflow-hidden relative border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
          {/* Top glow line */}
          <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-transparent via-primary to-transparent opacity-70" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.1),transparent_50%)] pointer-events-none" />

          <div className="px-8 pt-8 pb-4 border-b border-white/[0.04] flex items-center gap-4 bg-black/20 relative z-10">
            <span className="flex items-center justify-center w-10 h-10 rounded-full bg-primary text-primary-foreground text-lg font-black shadow-[0_0_20px_rgba(59,130,246,0.8)]">6</span>
            <div className="flex items-center gap-4">
              <h2 className="text-2xl font-bold text-white drop-shadow-md">Arsenal Integration</h2>
              <Badge variant="secondary" className="font-black text-[10px] tracking-widest bg-primary/20 text-primary border border-primary/30 shadow-[0_0_10px_rgba(59,130,246,0.3)]">OPTIONAL</Badge>
            </div>
          </div>
          <p className="px-10 pt-8 text-xl text-white/90 max-w-4xl relative z-10 font-bold leading-relaxed">
            Want to make it ultra-personal? Drop your GitHub or resume below! We'll magically spin up questions based on the cool stuff you've actually built!
          </p>
          <div className="p-10 relative z-10">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              <div className="flex flex-col gap-4">
                <Label htmlFor="github" className="font-black text-lg text-white drop-shadow-md ml-2 tracking-wide">GitHub Username</Label>
                <input
                  id="github"
                  type="text"
                  placeholder="e.g. torvalds"
                  value={githubUsername}
                  onChange={(e) => setGithubUsername(e.target.value)}
                  className="flex h-20 w-full rounded-[2rem] border-4 border-white/10 bg-white/5 px-8 py-2 text-xl font-bold shadow-[inset_0_4px_10px_rgba(0,0,0,0.4)] focus-visible:outline-none focus-visible:border-pink-500 focus-visible:bg-pink-500/10 transition-all text-white placeholder:text-white/20 hover:bg-white/10"
                />
              </div>
              <div className="flex flex-col gap-4">
                <Label htmlFor="resume" className="font-black text-lg text-white drop-shadow-md ml-2 tracking-wide">Upload Resume (PDF)</Label>
                <div className="relative group">
                  <input
                    id="resume"
                    type="file"
                    accept=".pdf"
                    onChange={(e) => e.target.files && setResumeFile(e.target.files[0])}
                    className="flex h-20 w-full rounded-[2rem] border-4 border-white/10 bg-white/5 px-8 py-5 text-xl font-bold shadow-[inset_0_4px_10px_rgba(0,0,0,0.4)] file:border-0 file:bg-primary file:text-white file:font-black file:h-12 file:px-6 file:mr-6 file:rounded-full hover:file:bg-primary/90 file:transition-colors focus-visible:outline-none focus-visible:border-pink-500 transition-all cursor-pointer text-white/60 hover:bg-white/10"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Start Button ── */}
      <div className="flex flex-col items-center justify-center pt-12 pb-8">
        <Button
          size="lg"
          onClick={handleStart}
          disabled={isLoading}
          className="h-20 px-12 w-full max-w-lg text-2xl rounded-full font-black hover:scale-[1.03] hover:-translate-y-1 transition-all duration-300 bg-gradient-to-r from-cyan-500 to-blue-600 text-white border-4 border-cyan-300/30 shadow-[0_0_50px_rgba(6,182,212,0.4)] relative overflow-hidden group disabled:opacity-100 disabled:cursor-wait hover:shadow-[0_0_80px_rgba(59,130,246,0.6)]"
        >
          {/* Progress Bar Background */}
          {isLoading && (
            <div 
              className="absolute left-0 top-0 bottom-0 bg-white/25 transition-all duration-300 ease-out z-0"
              style={{ width: `${loadingProgress}%` }}
            />
          )}

          <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-out z-0" />
          {!isLoading && <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.3)_50%,transparent_75%)] bg-[length:250%_250%,100%_100%] animate-[shimmer_3s_infinite] z-0" />}
          
          <span className="relative z-10 flex items-center justify-between w-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
            {isLoading ? (
              <>
                <div className="flex items-center gap-4">
                  <svg className="animate-spin h-6 w-6 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="6"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>Loading...</span>
                </div>
                <span className="font-mono text-xl">{Math.round(loadingProgress)}%</span>
              </>
            ) : (
              <span className="w-full text-center">Start Experience</span>
            )}
          </span>
        </Button>
        <p className="mt-8 text-center text-cyan-400/80 font-black tracking-[0.2em] uppercase text-sm">
          Jump in, have fun, and crush this interview.
        </p>
      </div>
    </div>
  );
}
