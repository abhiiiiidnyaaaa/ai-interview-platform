"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/auth.store";
import { DashboardStats } from "@/types";
import { formatDate, getScoreColor } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip, LineChart, Line, XAxis, YAxis, CartesianGrid, PieChart, Pie, Cell } from "recharts";
import { LayoutDashboard, CheckCircle2, Trophy, BrainCircuit, Play, History, Flame, TrendingUp, Target } from "lucide-react";

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await fetch("/api/dashboard");
        if (res.ok) {
          const data = await res.json();
          setStats(data.data);
        }
      } catch (error) {
        console.error("Failed to load dashboard stats", error);
      } finally {
        setIsLoading(false);
      }
    }

    fetchStats();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="relative">
          <div className="w-16 h-16 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
          <div className="absolute inset-0 w-16 h-16 rounded-full bg-primary/20 blur-xl animate-pulse" />
        </div>
      </div>
    );
  }

  const statCards = [
    { label: "Total Interviews", value: stats?.totalInterviews || 0, color: "from-blue-500/30 to-blue-500/5", accent: "bg-blue-500/20 text-blue-400", icon: <LayoutDashboard size={24} /> },
    { label: "Completed", value: stats?.completedInterviews || 0, color: "from-emerald-500/30 to-emerald-500/5", accent: "bg-emerald-500/20 text-emerald-400", icon: <CheckCircle2 size={24} /> },
    { label: "Average Score", value: `${stats?.averageScore || 0}%`, color: "from-accent/30 to-accent/5", accent: "bg-accent/20 text-accent", icon: <Trophy size={24} /> },
    { label: "Questions Answered", value: stats?.totalQuestionsAnswered || 0, color: "from-primary/30 to-primary/5", accent: "bg-primary/20 text-primary", icon: <BrainCircuit size={24} /> },
  ];

  const quotes = [
    "The future belongs to those who prepare for it today.",
    "Every mock interview is a step closer to your dream career.",
    "Data reveals the path; persistence walks it.",
    "Shape your own future by mastering the skills of tomorrow."
  ];

  // Derived Chart Data
  const lineChartData = stats?.recentInterviews
    ?.filter((i: any) => i.status === "COMPLETED" && i.totalScore !== null)
    .map((i: any) => ({
      date: new Date(i.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      score: Math.round(((i.totalScore as number) / (i.maxScore as number)) * 100),
    })).reverse() || [];

  const pieColors = ["#3b82f6", "#10b981", "#ef4444"];
  const difficultyCounts = stats?.recentInterviews?.reduce((acc: any, curr: any) => {
    acc[curr.difficulty] = (acc[curr.difficulty] || 0) + 1;
    return acc;
  }, {});
  const pieChartData = difficultyCounts ? Object.keys(difficultyCounts).map((key) => ({
    name: key.charAt(0).toUpperCase() + key.slice(1),
    value: difficultyCounts[key],
  })) : [];

  return (
    <div className="space-y-16">
      {/* ── Welcome ── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 relative z-10">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 mb-4 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-sm font-semibold">
            <Flame size={16} /> Welcome to Synapse
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-gradient leading-tight drop-shadow-lg">
            Good to see you, {user?.name}
          </h1>
          <p className="text-muted-foreground mt-3 text-lg font-medium">
            Ready to push your limits today?
          </p>
        </div>
        <Link href="/interview/setup">
          <Button size="lg" className="rounded-full px-8 h-12 font-bold text-base glow-primary hover:glow-primary-strong transition-all duration-500 bg-gradient-to-r from-primary to-accent text-white border-none shadow-[0_0_20px_rgba(28,155,255,0.4)] hover:scale-105">
            <Play size={18} fill="currentColor" className="mr-2" />
            Launch AI Interview
          </Button>
        </Link>
      </div>

      {/* ── Stat Cards (Kept Together) ── */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4 relative z-10">
        {statCards.map((s, i) => (
          <div
            key={s.label}
            className="glass-card rounded-2xl p-6 flex flex-col gap-4 group hover:scale-[1.03] transition-all duration-300 cursor-default relative overflow-hidden shadow-lg"
            style={{ animationDelay: `${i * 100}ms` }}
          >
            <div className={`absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r ${s.color} opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
            <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <div className="flex items-center justify-between relative z-10">
              <span className="text-sm font-bold text-muted-foreground tracking-wide uppercase">{s.label}</span>
              <span className={`w-14 h-14 rounded-xl flex items-center justify-center shadow-lg ${s.accent}`}>{s.icon}</span>
            </div>
            <span className="text-5xl font-black tracking-tighter text-foreground drop-shadow-md relative z-10">{s.value}</span>
          </div>
        ))}
      </div>

      {/* ── Growth Journey (Zig-Zag Visualizations) ── */}
      <div className="pt-8 space-y-16 relative z-10">
        
        {/* Zig-Zag Row 1: Quote (Left) + Radar Chart (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="flex flex-col justify-center p-8 lg:pr-16 text-center lg:text-left order-2 lg:order-1">
            <h3 className="text-4xl font-bold text-white drop-shadow-md italic leading-snug font-serif">
              "{quotes[0]}"
            </h3>
            <p className="mt-6 text-lg text-white/90">
              Your skill dimensions are mapped out based on every technical answer you provide. Watch your web grow as you conquer new topics.
            </p>
          </div>

          <div className="glass-card rounded-3xl flex flex-col overflow-hidden shadow-2xl order-1 lg:order-2 group hover:border-primary/30 transition-colors duration-500">
            <div className="px-6 pt-6 pb-4 border-b border-white/[0.04]">
              <h2 className="text-xl font-bold flex items-center gap-2"><BrainCircuit className="text-accent" /> Skill Breakdown</h2>
              <p className="text-sm text-muted-foreground mt-1">Performance metrics across dimensions.</p>
            </div>
            <div className="flex-1 flex items-center justify-center min-h-[380px] p-4 relative">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,var(--color-primary)/0.05,transparent_70%)] pointer-events-none" />
              {stats?.radarStats && stats.radarStats.length > 0 && stats.radarStats[0].score > 0 ? (
                <ResponsiveContainer width="100%" height={340}>
                  <RadarChart cx="50%" cy="50%" outerRadius="70%" data={stats.radarStats}>
                    <PolarGrid stroke="rgba(255,255,255,0.1)" strokeOpacity={0.5} />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: "rgba(255,255,255,0.6)", fontSize: 13, fontWeight: 600 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "rgba(10, 15, 30, 0.9)", borderColor: "rgba(255,255,255,0.1)", borderRadius: "12px", backdropFilter: "blur(10px)" }}
                      itemStyle={{ color: "var(--color-primary)", fontWeight: "bold" }}
                    />
                    <Radar name="Your Score" dataKey="score" stroke="var(--color-primary)" strokeWidth={3} fill="var(--color-primary)" fillOpacity={0.3} />
                  </RadarChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-muted-foreground/40 italic text-center text-sm flex flex-col items-center gap-4 py-10">
                  <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center opacity-50"><Trophy size={32} /></div>
                  Complete an interview to unlock your skill radar.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Zig-Zag Row 2: Session History (Left) + Quote (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="glass-card rounded-3xl flex flex-col overflow-hidden shadow-2xl order-2 lg:order-1 group hover:border-accent/30 transition-colors duration-500">
            <div className="px-6 pt-6 pb-4 border-b border-white/[0.04]">
              <h2 className="text-xl font-bold flex items-center gap-2"><History className="text-primary" /> Session History</h2>
              <p className="text-sm text-muted-foreground mt-1">Your latest mock interview sessions.</p>
            </div>
            <div className="p-4 flex-1">
              {!stats?.recentInterviews?.length ? (
                <div className="flex flex-col items-center justify-center h-full min-h-[250px] text-muted-foreground/40 gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center opacity-50"><History size={32} /></div>
                  <span className="text-sm">No interviews yet. Ready to start?</span>
                </div>
              ) : (
                <div className="space-y-3">
                  {stats.recentInterviews.map((interview) => (
                    <div key={interview.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-5 rounded-xl bg-white/[0.02] border border-white/[0.04] hover:border-primary/30 hover:bg-white/[0.05] transition-all duration-300 group/item">
                      <div className="flex flex-col gap-1.5 mb-3 sm:mb-0">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="capitalize text-lg font-bold text-foreground drop-shadow-sm">{interview.role}</span>
                          <Badge variant="outline" className="capitalize text-[10px] tracking-widest font-bold bg-primary/10 text-primary border-primary/20 px-2 py-0.5 glow-primary/20">
                            {interview.type}
                          </Badge>
                          <Badge variant={interview.difficulty === 'hard' ? 'destructive' : interview.difficulty === 'medium' ? 'default' : 'secondary'} className={`capitalize text-[10px] tracking-widest font-bold px-2 py-0.5 ${interview.difficulty === 'hard' ? 'bg-destructive/20 text-destructive border-destructive/30' : ''}`}>
                            {interview.difficulty}
                          </Badge>
                        </div>
                      <span className="text-xs text-muted-foreground font-mono flex items-center gap-1.5">
                        {formatDate(interview.createdAt)} <span className="opacity-30">•</span> {interview.questionCount} questions
                      </span>
                    </div>
                    <div className="flex items-center gap-5">
                      {interview.status === "COMPLETED" && interview.totalScore !== null && interview.maxScore !== null ? (
                        <div className="text-right">
                          <div className={`text-3xl font-black tracking-tighter drop-shadow-md ${getScoreColor(interview.totalScore, interview.maxScore)}`}>
                            {Math.round((interview.totalScore / interview.maxScore) * 100)}%
                          </div>
                        </div>
                      ) : (
                        <Badge variant="outline" className="bg-amber-500/10 text-amber-400 border-amber-500/20 px-3 py-1 shadow-[0_0_12px_rgba(245,158,11,0.15)] font-bold">
                          {interview.status.replace("_", " ")}
                        </Badge>
                      )}
                      <Link href={interview.status === "COMPLETED" ? `/results/${interview.id}` : `/interview/${interview.id}`}>
                        <Button
                          variant={interview.status === "COMPLETED" ? "ghost" : "default"}
                          size="sm"
                          className={interview.status === "COMPLETED"
                            ? "text-muted-foreground group-hover:text-white group-hover:bg-primary/20 transition-all duration-300 rounded-lg"
                            : "glow-primary bg-gradient-to-r from-primary to-accent text-white border-none rounded-lg hover:scale-105 transition-transform"
                          }
                        >
                          {interview.status === "COMPLETED" ? "Review" : "Resume"}
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        
        {/* Quote Side (Row 2) */}
        <div className="flex flex-col justify-center p-8 lg:pl-16 text-center lg:text-left order-1 lg:order-2">
          <h3 className="text-4xl font-bold text-white drop-shadow-md italic leading-snug font-serif text-right">
            "{quotes[1]}"
          </h3>
          <p className="mt-6 text-lg text-white/90 text-right">
            Review your past performance, learn from your mistakes, and step into every actual interview with undeniable confidence.
          </p>
        </div>
      </div>

      {/* Zig-Zag Row 3: Quote (Left) + Line Chart (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div className="flex flex-col justify-center p-8 lg:pr-16 text-center lg:text-left order-2 lg:order-1">
          <h3 className="text-4xl font-bold text-white drop-shadow-md italic leading-snug font-serif">
            "{quotes[2]}"
          </h3>
          <p className="mt-6 text-lg text-white/90">
            Track your score progression over time. Identify trends, push through plateaus, and witness your growth with every session you conquer.
          </p>
        </div>

        <div className="glass-card rounded-3xl flex flex-col overflow-hidden shadow-2xl order-1 lg:order-2 group hover:border-blue-500/30 transition-colors duration-500">
          <div className="px-6 pt-6 pb-4 border-b border-white/[0.04]">
            <h2 className="text-xl font-bold flex items-center gap-2"><TrendingUp className="text-blue-400" /> Score Progression</h2>
            <p className="text-sm text-muted-foreground mt-1">Your recent interview scores over time.</p>
          </div>
          <div className="flex-1 flex items-center justify-center min-h-[340px] p-4 relative">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.05),transparent_70%)] pointer-events-none" />
            {lineChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={lineChartData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="date" stroke="rgba(255,255,255,0.3)" tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 12 }} />
                  <YAxis domain={[0, 100]} stroke="rgba(255,255,255,0.3)" tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "rgba(10, 15, 30, 0.9)", borderColor: "rgba(255,255,255,0.1)", borderRadius: "12px", backdropFilter: "blur(10px)" }}
                    itemStyle={{ color: "#3b82f6", fontWeight: "bold" }}
                  />
                  <Line type="monotone" dataKey="score" stroke="#3b82f6" strokeWidth={4} dot={{ r: 6, fill: "#3b82f6", stroke: "#0f172a", strokeWidth: 2 }} activeDot={{ r: 8 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-muted-foreground/40 italic text-center text-sm flex flex-col items-center gap-4 py-10">
                <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center opacity-50"><TrendingUp size={32} /></div>
                Complete an interview to start tracking progress.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Zig-Zag Row 4: Pie Chart (Left) + Quote (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div className="glass-card rounded-3xl flex flex-col overflow-hidden shadow-2xl order-2 lg:order-1 group hover:border-emerald-500/30 transition-colors duration-500">
          <div className="px-6 pt-6 pb-4 border-b border-white/[0.04]">
            <h2 className="text-xl font-bold flex items-center gap-2"><Target className="text-emerald-400" /> Challenge Distribution</h2>
            <p className="text-sm text-muted-foreground mt-1">Breakdown of difficulties you've faced.</p>
          </div>
          <div className="flex-1 flex items-center justify-center min-h-[340px] p-4 relative">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(16,185,129,0.05),transparent_70%)] pointer-events-none" />
            {pieChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={110}
                    paddingAngle={5}
                    dataKey="value"
                    stroke="none"
                  >
                    {pieChartData.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={pieColors[index % pieColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: "rgba(10, 15, 30, 0.9)", borderColor: "rgba(255,255,255,0.1)", borderRadius: "12px", backdropFilter: "blur(10px)", color: "#fff" }}
                    itemStyle={{ color: "#fff", fontWeight: "bold" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-muted-foreground/40 italic text-center text-sm flex flex-col items-center gap-4 py-10">
                <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center opacity-50"><Target size={32} /></div>
                Start an interview to see your difficulty distribution.
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col justify-center p-8 lg:pl-16 text-center lg:text-left order-1 lg:order-2">
          <h3 className="text-4xl font-bold text-white drop-shadow-md italic leading-snug font-serif text-right">
            "{quotes[3]}"
          </h3>
          <p className="mt-6 text-lg text-white/90 text-right">
            Diversify the challenges you tackle. Step out of your comfort zone, master higher difficulties, and build a resilient engineering mindset.
          </p>
        </div>
      </div>

      </div>
    </div>
  );
}
