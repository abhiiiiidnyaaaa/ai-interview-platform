import { z } from "zod";

export const registerSchema = z.object({
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(50, "Name must be at most 50 characters"),
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(100, "Password must be at most 100 characters"),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const interviewSetupSchema = z.object({
  role: z.enum([
    "frontend",
    "backend",
    "fullstack",
    "devops",
    "mobile",
    "data_science",
    "ml_engineer",
  ]),
  difficulty: z.enum(["easy", "medium", "hard"]),
  type: z.enum(["technical", "hr", "behavioral", "system_design"]),
  format: z.string().optional(),
  questionCount: z.number().min(3).max(20).default(5),
  githubUsername: z.string().optional(),
  resumePath: z.string().optional(),
});

export const submitAnswerSchema = z.object({
  questionId: z.string().uuid(),
  answer: z.string().min(1, "Answer cannot be empty"),
  timeSpent: z.number().optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type InterviewSetupInput = z.infer<typeof interviewSetupSchema>;
export type SubmitAnswerInput = z.infer<typeof submitAnswerSchema>;
