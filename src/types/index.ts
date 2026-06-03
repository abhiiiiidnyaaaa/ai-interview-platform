export type InterviewStatusType = "IN_PROGRESS" | "COMPLETED" | "ABANDONED";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  bio: string | null;
  role?: string;
  organizationId?: string | null;
  createdAt: string;
}

export interface InterviewSummary {
  id: string;
  role: string;
  difficulty: string;
  type: string;
  status: InterviewStatusType;
  totalScore: number | null;
  maxScore: number | null;
  duration: number | null;
  createdAt: string;
  questionCount: number;
}

export interface InterviewDetail extends InterviewSummary {
  feedback: string | null;
  strengths: string[] | null;
  weaknesses: string[] | null;
  questions: QuestionDetail[];
}

export interface QuestionDetail {
  id: string;
  questionNumber: number;
  questionText: string;
  userAnswer: string | null;
  aiFeedback: string | null;
  idealAnswer: string | null;
  score: number | null;
  maxScore: number;
  accuracy: number | null;
  completeness: number | null;
  communication: number | null;
  timeSpent: number | null;
}

export interface DashboardStats {
  totalInterviews: number;
  completedInterviews: number;
  averageScore: number;
  bestScore: number;
  totalQuestionsAnswered: number;
  recentInterviews: InterviewSummary[];
  scoreOverTime: Array<{ date: string; score: number }>;
  topicBreakdown: Array<{ topic: string; avgScore: number; count: number }>;
  radarStats?: Array<{ subject: string; score: number; fullMark: number }>;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
