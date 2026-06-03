import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}m ${remainingSeconds}s`;
}

export function getScoreColor(score: number, maxScore: number = 10): string {
  const percentage = (score / maxScore) * 100;
  if (percentage >= 80) return "text-[#34d399]";
  if (percentage >= 60) return "text-[#fbbf24]";
  return "text-[#f87171]";
}

export function getScoreBgColor(score: number, maxScore: number = 10): string {
  const percentage = (score / maxScore) * 100;
  if (percentage >= 80) return "bg-[#10b981]/20 border-[#10b981]/30";
  if (percentage >= 60) return "bg-[#f59e0b]/20 border-[#f59e0b]/30";
  return "bg-[#ef4444]/20 border-[#ef4444]/30";
}

export function getDifficultyColor(difficulty: string): string {
  switch (difficulty) {
    case "easy":
      return "text-[#34d399] bg-[#10b981]/20 border-[#10b981]/30";
    case "medium":
      return "text-[#fbbf24] bg-[#f59e0b]/20 border-[#f59e0b]/30";
    case "hard":
      return "text-[#f87171] bg-[#ef4444]/20 border-[#ef4444]/30";
    default:
      return "text-[#94a3b8] bg-[#64748b]/20 border-[#64748b]/30";
  }
}

import { Code2, Server, Globe, Wrench, Smartphone, Database, Bot, MonitorPlay, Users, Brain, Network } from "lucide-react";
import React from "react";

export const INTERVIEW_ROLES = [
  { value: "frontend", label: "Frontend Developer", icon: <MonitorPlay size={24} /> },
  { value: "backend", label: "Backend Developer", icon: <Server size={24} /> },
  { value: "fullstack", label: "Full-Stack Developer", icon: <Globe size={24} /> },
  { value: "devops", label: "DevOps Engineer", icon: <Wrench size={24} /> },
  { value: "mobile", label: "Mobile Developer", icon: <Smartphone size={24} /> },
  { value: "data_science", label: "Data Scientist", icon: <Database size={24} /> },
  { value: "ml_engineer", label: "ML Engineer", icon: <Bot size={24} /> },
] as const;

export const INTERVIEW_FORMATS = [
  { value: "mixed", label: "Mixed", description: "A combination of everything", icon: <Network size={24} /> },
  { value: "coding", label: "Coding", description: "Write and execute code", icon: <Code2 size={24} /> },
  { value: "descriptive", label: "Descriptive", description: "Theory and explanations", icon: <Brain size={24} /> },
  { value: "mcq", label: "Multiple Choice", description: "Option-based questions", icon: <MonitorPlay size={24} /> },
] as const;

export const INTERVIEW_TYPES = [
  {
    value: "technical",
    label: "Technical",
    description: "Core concepts & problem solving",
    icon: <Code2 size={24} />,
  },
  {
    value: "hr",
    label: "HR",
    description: "Personality & cultural fit",
    icon: <Users size={24} />,
  },
  {
    value: "behavioral",
    label: "Behavioral",
    description: "Past experiences & scenarios",
    icon: <Brain size={24} />,
  },
  {
    value: "system_design",
    label: "System Design",
    description: "Architecture & scalability",
    icon: <Network size={24} />,
  },
] as const;

export const DIFFICULTY_LEVELS = [
  {
    value: "easy",
    label: "Easy",
    description: "Fundamentals & basics",
    color: "emerald",
  },
  {
    value: "medium",
    label: "Medium",
    description: "Application-level",
    color: "amber",
  },
  {
    value: "hard",
    label: "Hard",
    description: "Advanced & edge cases",
    color: "red",
  },
] as const;
