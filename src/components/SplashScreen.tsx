"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

const CodeRain = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const letters = "01=>{}[]();:asyncfunctionawaitfetchconstletvarimportfromAIReactNeural</>";
    const fontSize = 16;
    const columns = canvas.width / fontSize;

    const drops: number[] = [];
    for (let x = 0; x < columns; x++) drops[x] = 1;

    const draw = () => {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.15)'; // Match standard dark bg fade
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#06b6d4'; // cyan
      ctx.font = `bold ${fontSize}px monospace`;

      for (let i = 0; i < drops.length; i++) {
        const text = letters.charAt(Math.floor(Math.random() * letters.length));
        ctx.fillText(text, i * fontSize, drops[i] * fontSize);

        if (drops[i] * fontSize > canvas.height && Math.random() > 0.95) {
          drops[i] = 0;
        }
        drops[i]++;
      }
    };

    const interval = setInterval(draw, 35);
    return () => clearInterval(interval);
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 z-0 opacity-30 mix-blend-screen pointer-events-none" />;
};

export function SplashScreen() {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    // Hide splash screen after 3 seconds
    const timer = setTimeout(() => {
      setIsVisible(false);
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          key="splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.1, filter: "blur(15px)" }}
          transition={{ duration: 1, ease: "easeInOut" }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background overflow-hidden perspective-[1000px]"
        >
          {/* AI Code Rain Background */}
          <CodeRain />

          {/* Background Ambient Glow */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-cyan-500/20 blur-[150px] rounded-full pointer-events-none mix-blend-screen z-0" />
          
          <div className="relative z-10 flex flex-col items-center gap-8">
            {/* Logo Icon */}
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", bounce: 0.5, duration: 1.5 }}
              className="w-32 h-32 rounded-[2rem] bg-gradient-to-br from-cyan-400 to-blue-700 flex items-center justify-center shadow-[0_0_80px_rgba(6,182,212,0.6)] border-2 border-white/20"
            >
              <svg className="w-16 h-16 text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.8)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </motion.div>
            
            {/* Massive Swinging Text */}
            <div className="flex flex-col items-center perspective-[1000px]">
              <motion.div 
                initial={{ rotateX: 90, opacity: 0, y: -50 }}
                animate={{ rotateX: 0, opacity: 1, y: 0 }}
                transition={{ 
                  type: "spring", 
                  stiffness: 150, 
                  damping: 10,
                  mass: 1.5,
                  delay: 0.3
                }}
                style={{ transformOrigin: "top center" }}
              >
                <h1 className="font-black text-7xl md:text-[8rem] tracking-[0.15em] text-transparent bg-clip-text bg-gradient-to-b from-white via-white to-white/40 uppercase drop-shadow-[0_0_30px_rgba(255,255,255,0.5)]">
                  SYNAPSE
                </h1>
              </motion.div>
              
              <motion.div 
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: "100%", opacity: 1 }}
                transition={{ duration: 1.5, delay: 0.8, ease: "circInOut" }}
                className="h-[3px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent mt-4 shadow-[0_0_15px_rgba(6,182,212,0.8)]"
              />
            </div>
            
            {/* Loading text */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1, duration: 0.5 }}
              className="flex items-center gap-3 mt-6"
            >
              <div className="w-2 h-2 bg-cyan-400 rounded-full animate-ping" />
              <p className="text-cyan-400/90 font-black tracking-widest text-lg uppercase drop-shadow-[0_0_10px_rgba(6,182,212,0.8)]">
                Booting Neural Interface...
              </p>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
