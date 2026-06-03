"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthStore } from "@/stores/auth.store";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuthStore();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    if (!isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, router]);

  if (!isMounted || !isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col relative overflow-x-hidden">
      {/* ── Abstract Floating 3D Elements (Enhanced Glassmorphism) ── */}
      <div className="fixed inset-0 -z-30 bg-background overflow-hidden pointer-events-none">
        {/* Subtle grid */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080801a_1px,transparent_1px),linear-gradient(to_bottom,#8080801a_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,#000_80%,transparent_100%)] opacity-80" />
        
        {/* Deep ambient glows - Brighter & larger */}
        <div className="absolute top-[-10%] right-[-10%] w-[1000px] h-[1000px] bg-accent/20 blur-[200px] rounded-full mix-blend-screen" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[1200px] h-[1200px] bg-primary/20 blur-[250px] rounded-full mix-blend-screen" />
        <div className="absolute top-[40%] left-[50%] -translate-x-1/2 w-[1400px] h-[800px] bg-emerald-500/10 blur-[200px] rounded-[100%] mix-blend-screen" />
        
        {/* --- Animated Rings & Spheres --- */}
        
        {/* 1. Golden Torus/Donut */}
        <motion.div 
          animate={{ rotate: 360, y: [0, -20, 0] }}
          transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
          className="absolute top-[15%] right-[20%] w-12 h-12 rounded-full border-[6px] border-amber-500/80 shadow-[0_0_20px_rgba(245,158,11,0.7)] mix-blend-screen blur-[1px]"
        />

        {/* 2. Purple Ring */}
        <motion.div 
          animate={{ rotate: -360, x: [0, 30, 0], scale: [1, 1.1, 1] }}
          transition={{ duration: 30, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-[20%] right-[10%] w-20 h-20 rounded-full border-[3px] border-accent/60 shadow-[0_0_30px_rgba(168,85,247,0.5)] mix-blend-screen blur-[1px]"
        />

        {/* 3. Fast Cyan Ring */}
        <motion.div 
          animate={{ rotate: 360, scale: [0.8, 1, 0.8] }}
          transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
          className="absolute top-[50%] left-[10%] w-16 h-16 rounded-full border-[4px] border-cyan-400/50 shadow-[0_0_20px_rgba(34,211,238,0.6)] mix-blend-screen"
        />

        {/* 4. Small Blue Sphere */}
        <motion.div 
          animate={{ y: [0, -30, 0], x: [0, 20, 0] }}
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-[25%] left-[20%] w-10 h-10 rounded-full bg-blue-500/60 shadow-[0_0_20px_rgba(59,130,246,0.6)] mix-blend-screen blur-[1px]"
        />

        {/* 5. Small Emerald Sphere */}
        <motion.div 
          animate={{ y: [0, 20, 0], x: [0, -20, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[30%] left-[30%] w-8 h-8 rounded-full bg-emerald-400/80 shadow-[0_0_20px_rgba(52,211,153,0.9)] mix-blend-screen blur-[1px]"
        />
        
        {/* 6. Distant Pink Glowing Orb */}
        <motion.div 
          animate={{ scale: [1, 1.2, 1], opacity: [0.4, 0.8, 0.4] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[70%] right-[30%] w-6 h-6 rounded-full bg-pink-500/90 shadow-[0_0_20px_rgba(236,72,153,1)] mix-blend-screen blur-[1px]"
        />

        {/* 7. Tiny Fast Amber Sphere */}
        <motion.div 
          animate={{ y: [0, -50, 0], rotate: 360 }}
          transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
          className="absolute top-[20%] left-[45%] w-4 h-4 rounded-full bg-amber-300/90 shadow-[0_0_15px_rgba(252,211,77,0.9)] mix-blend-screen"
        />
      </div>

      {/* ── Top Navigation ── */}
      <header className="h-16 border-b border-white/[0.05] bg-card/60 backdrop-blur-2xl sticky top-0 z-50 px-6 flex items-center justify-between shadow-[0_4px_30px_rgba(0,0,0,0.5)] relative">
        {/* Left – reserved for balance */}
        <div className="flex-1 hidden sm:flex"></div>

        {/* Center – Logo */}
        <div className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center gap-6">
          <Link href={(user as any)?.role === "hr" ? "/hr/dashboard" : "/dashboard"} className="flex items-center gap-3 group">
            <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center text-sm font-black text-white shadow-[0_0_15px_rgba(6,182,212,0.4)] group-hover:shadow-[0_0_25px_rgba(6,182,212,0.8)] transition-shadow duration-500">
              <svg className="w-5 h-5 text-white drop-shadow-md" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <span className="font-black text-xl tracking-wider text-white hidden sm:block uppercase drop-shadow-md">
              SYNAPSE
            </span>
          </Link>
          
          {(user as any)?.role === "hr" && (
            <Link href="/hr/dashboard">
              <Button variant="ghost" size="sm" className="text-cyan-400 hover:bg-cyan-500/10 font-bold tracking-widest uppercase">HR Panel</Button>
            </Link>
          )}
        </div>

        {/* Right – User info */}
        <div className="flex items-center justify-end gap-5 flex-1">
          <span className="text-sm text-muted-foreground hidden md:inline-block font-medium">
            {user?.email}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => logout()}
            className="text-muted-foreground hover:text-white hover:bg-white/[0.05] border border-transparent hover:border-white/10 transition-all duration-300 rounded-lg"
          >
            Sign out
          </Button>
        </div>
      </header>

      {/* ── Main Content ── */}
      <main className="flex-1 w-full py-10 relative z-10">
        {children}
      </main>
    </div>
  );
}
