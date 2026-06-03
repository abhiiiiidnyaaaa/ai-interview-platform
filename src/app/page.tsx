"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Target, Zap, BarChart3, GitBranch, Terminal, MessageSquare, LayoutDashboard, Video } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background relative overflow-hidden">
      {/* ── Abstract Floating 3D Elements (Behance Style) ── */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        
        {/* Deep ambient glows */}
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-accent/10 blur-[150px] rounded-full" />
        <div className="absolute bottom-0 left-0 w-[800px] h-[800px] bg-primary/10 blur-[150px] rounded-full" />
        
        {/* Golden Torus/Donut (simulated with CSS) */}
        <motion.div 
          animate={{ rotate: 360, y: [0, -30, 0] }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute top-[15%] right-[10%] md:right-[20%] w-24 h-24 rounded-full border-[16px] border-amber-500/80 shadow-[0_0_40px_rgba(245,158,11,0.6)] mix-blend-screen blur-[1px]"
        />

        {/* Small floating spheres */}
        <motion.div 
          animate={{ y: [0, 40, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[40%] left-[15%] w-12 h-12 rounded-full bg-emerald-400/90 shadow-[0_0_30px_rgba(52,211,153,0.8)] mix-blend-screen blur-[2px]"
        />
        
        <motion.div 
          animate={{ y: [0, -20, 0], x: [0, 20, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-[20%] right-[30%] w-8 h-8 rounded-full bg-blue-500/90 shadow-[0_0_30px_rgba(59,130,246,0.8)] mix-blend-screen blur-[1px]"
        />

        <motion.div 
          animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[25%] left-[30%] w-6 h-6 rounded-full bg-amber-400/80 shadow-[0_0_20px_rgba(251,191,36,0.8)] mix-blend-screen"
        />

        {/* Very large soft purple glow in the center */}
        <div className="absolute top-[50%] left-[50%] -translate-x-1/2 -translate-y-1/2 w-[1000px] h-[1000px] bg-accent/5 blur-[200px] rounded-full" />
      </div>

      {/* ── Header ── */}
      <header className="px-6 lg:px-14 h-24 flex items-center border-b border-white/[0.03] bg-background/30 backdrop-blur-3xl sticky top-0 z-50">
        <Link href="/" className="flex items-center gap-3 font-bold text-xl tracking-tight z-10">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center text-sm font-black text-white shadow-[0_0_15px_rgba(6,182,212,0.4)]">
            <svg className="w-6 h-6 text-white drop-shadow-md" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <span className="font-black text-2xl tracking-wider text-white uppercase drop-shadow-md">SYNAPSE</span>
        </Link>
        <nav className="ml-auto flex gap-4 sm:gap-6 items-center z-10">
          <Link href="/login" className="text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors">
            Sign In
          </Link>
          <Link href="/register">
            <Button className="rounded-full glow-primary bg-gradient-to-r from-primary to-accent text-white border-none px-6 shadow-lg shadow-primary/20">
              Get Started
            </Button>
          </Link>
        </nav>
      </header>

      {/* ── Hero Section ── */}
      <main className="flex-1 relative z-10">
        <section className="w-full pt-20 pb-20 md:pt-32 md:pb-32 flex flex-col items-center justify-center relative">
          
          <div className="container px-4 md:px-6 relative z-10 flex flex-col items-center text-center">
            
            {/* Main Headline (Behance Style) */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: "easeOut" }}
              className="text-5xl md:text-[5rem] lg:text-[6rem] font-black tracking-tight max-w-5xl mx-auto text-white drop-shadow-2xl leading-[1.1]"
            >
              Master <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Your Next</span> <br /> Technical Interview
            </motion.h1>
            
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1, ease: "easeOut" }}
              className="mx-auto max-w-[700px] text-xl md:text-2xl text-muted-foreground mt-8 font-medium"
            >
              Generate insights with depth and scale using AI interviewers. Experience the most advanced preparation platform.
            </motion.p>

            {/* Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2, ease: "easeOut" }}
              className="flex flex-col sm:flex-row gap-4 mt-12"
            >
              <Link href="/register">
                <Button size="lg" className="rounded-full text-lg h-14 px-10 font-bold glow-primary-strong bg-gradient-to-r from-primary to-accent border-none text-white hover:scale-105 transition-transform">
                  Start Practicing Free
                </Button>
              </Link>
              <Link href="/login">
                <Button size="lg" variant="outline" className="rounded-full text-lg h-14 px-10 font-bold border-white/10 bg-white/[0.03] text-foreground hover:bg-white/[0.08] transition-colors">
                  View Demo
                </Button>
              </Link>
            </motion.div>

            {/* Partner Cloud */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1, delay: 0.5 }}
              className="mt-24 pt-10 border-t border-white/[0.03] w-full max-w-4xl flex flex-wrap justify-center gap-12 opacity-40 grayscale hover:grayscale-0 transition-all duration-500"
            >
              <div className="flex items-center gap-2 font-bold text-lg"><GitBranch /> GitHub</div>
              <div className="flex items-center gap-2 font-bold text-lg"><Terminal /> Bash</div>
              <div className="flex items-center gap-2 font-bold text-lg"><MessageSquare /> Slack</div>
              <div className="flex items-center gap-2 font-bold text-lg"><LayoutDashboard /> Trello</div>
              <div className="flex items-center gap-2 font-bold text-lg"><Video /> WebRTC</div>
            </motion.div>

          </div>
        </section>

        {/* ── Glassmorphic Features Section ── */}
        <section className="w-full py-24 relative z-10">
          <div className="container px-4 md:px-6 mx-auto text-center">
            
            {/* Section Header styled like a floating card */}
            <div className="inline-block p-[1px] rounded-3xl bg-gradient-to-b from-white/20 to-transparent mb-16 shadow-2xl shadow-accent/10">
              <div className="bg-card/40 backdrop-blur-xl px-10 py-6 rounded-3xl border border-white/5">
                <h2 className="text-4xl font-bold text-foreground">
                  Instant Insights, <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-purple-400">Simplified</span>
                </h2>
                <p className="text-muted-foreground mt-3 max-w-2xl mx-auto">
                  Let AI handle the heavy lifting for you, providing actionable insights in minutes instead of weeks.
                </p>
              </div>
            </div>

            <div className="grid gap-6 md:gap-8 lg:grid-cols-3 max-w-6xl mx-auto">
              {[
                {
                  title: "Role-Specific Scenarios",
                  description: "Practice Frontend, Backend, Full-Stack, and DevOps interviews tailored to your exact experience level.",
                  icon: <Target className="w-7 h-7 text-primary" />
                },
                {
                  title: "Real-time AI Feedback",
                  description: "Get instant, actionable feedback on technical accuracy, communication style, and completeness.",
                  icon: <Zap className="w-7 h-7 text-emerald-400" />
                },
                {
                  title: "Comprehensive Analytics",
                  description: "Track your progress over time, identify weak topics, and focus your preparation where it matters most.",
                  icon: <BarChart3 className="w-7 h-7 text-accent" />
                }
              ].map((feature, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-100px" }}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                  className="flex flex-col text-left space-y-4 p-8 rounded-[2rem] glass-card hover:border-white/10 transition-all duration-500 group relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-white/[0.04] to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  
                  <div className="w-14 h-14 rounded-2xl bg-white/[0.03] border border-white/[0.05] flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-500 relative z-10">
                    {feature.icon}
                  </div>
                  
                  <div className="relative z-10 pt-2">
                    <h3 className="text-xl font-bold mb-2 text-white">{feature.title}</h3>
                    <p className="text-muted-foreground leading-relaxed text-sm">{feature.description}</p>
                  </div>
                  
                  {/* Subtle corner glow in cards */}
                  <div className="absolute -bottom-8 -right-8 w-32 h-32 bg-primary/20 blur-3xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
