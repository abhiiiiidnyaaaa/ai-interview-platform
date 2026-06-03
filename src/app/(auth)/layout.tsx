"use client";

import Link from "next/link";
import { motion } from "framer-motion";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      {/* ── Abstract Floating 3D Elements (Behance Style) ── */}
      <div className="fixed inset-0 -z-30 bg-background overflow-hidden pointer-events-none">
        {/* Subtle grid */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />
        
        {/* Deep ambient glows */}
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-accent/10 blur-[150px] rounded-full" />
        <div className="absolute bottom-0 left-0 w-[800px] h-[800px] bg-primary/10 blur-[150px] rounded-full" />
        
        {/* Golden Torus/Donut */}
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

      {/* ── Top Logo ── */}
      <header className="absolute top-0 inset-x-0 h-24 px-6 lg:px-14 flex items-center z-50 pointer-events-none">
        <Link href="/" className="flex items-center gap-3 font-bold text-xl tracking-tight pointer-events-auto">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center text-sm font-black text-white shadow-[0_0_15px_rgba(6,182,212,0.4)]">
            <svg className="w-6 h-6 text-white drop-shadow-md" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <span className="font-black text-2xl tracking-wider text-white uppercase drop-shadow-md">SYNAPSE</span>
        </Link>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center relative z-10 w-full pt-20">
        {children}
      </main>
    </div>
  );
}
