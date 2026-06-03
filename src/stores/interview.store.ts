import { create } from "zustand";
import { QuestionDetail } from "@/types";

interface InterviewState {
  // Setup
  role: string;
  difficulty: string;
  type: string;
  questionCount: number;

  // Session
  interviewId: string | null;
  questions: QuestionDetail[];
  currentQuestionIndex: number;
  isGenerating: boolean;
  isSubmitting: boolean;
  isCompleted: boolean;

  // Timer
  timePerQuestion: number; // seconds
  timeRemaining: number;

  // Actions
  setSetup: (setup: {
    role: string;
    difficulty: string;
    type: string;
    questionCount: number;
  }) => void;
  setInterviewId: (id: string) => void;
  setQuestions: (questions: QuestionDetail[]) => void;
  setCurrentQuestionIndex: (index: number) => void;
  setIsGenerating: (generating: boolean) => void;
  setIsSubmitting: (submitting: boolean) => void;
  setIsCompleted: (completed: boolean) => void;
  setTimeRemaining: (time: number) => void;
  updateQuestion: (index: number, data: Partial<QuestionDetail>) => void;
  reset: () => void;
}

const initialState = {
  role: "",
  difficulty: "",
  type: "",
  questionCount: 5,
  interviewId: null,
  questions: [],
  currentQuestionIndex: 0,
  isGenerating: false,
  isSubmitting: false,
  isCompleted: false,
  timePerQuestion: 120,
  timeRemaining: 120,
};

export const useInterviewStore = create<InterviewState>()((set) => ({
  ...initialState,

  setSetup: (setup) =>
    set({
      ...setup,
      timePerQuestion: setup.difficulty === "easy" ? 90 : setup.difficulty === "medium" ? 120 : 180,
      timeRemaining: setup.difficulty === "easy" ? 90 : setup.difficulty === "medium" ? 120 : 180,
    }),

  setInterviewId: (id) => set({ interviewId: id }),
  setQuestions: (questions) => set({ questions }),
  setCurrentQuestionIndex: (index) => set({ currentQuestionIndex: index }),
  setIsGenerating: (generating) => set({ isGenerating: generating }),
  setIsSubmitting: (submitting) => set({ isSubmitting: submitting }),
  setIsCompleted: (completed) => set({ isCompleted: completed }),
  setTimeRemaining: (time) => set({ timeRemaining: time }),

  updateQuestion: (index, data) =>
    set((state) => {
      const questions = [...state.questions];
      questions[index] = { ...questions[index], ...data };
      return { questions };
    }),

  reset: () => set(initialState),
}));
