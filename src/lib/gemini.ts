import Groq from "groq-sdk";

// We swapped Gemini out for Groq, but kept the filename the same 
// so we don't have to rewrite imports across the entire app!
const apiKey = process.env.GROQ_API_KEY;

if (!apiKey) {
  console.warn("GROQ_API_KEY is not set. AI functions will fail if executed.");
}

const groq = new Groq({ apiKey: apiKey || "dummy-key" });
// We use llama-3.1-8b-instant because it is highly performant and the latest free tier model on Groq.
const MODEL = "llama-3.1-8b-instant";

export interface GeneratedQuestion {
  questionNumber: number;
  questionText: string;
}

export interface AnswerEvaluation {
  score: number;
  accuracy: number;
  completeness: number;
  communication: number;
  feedback: string;
  idealAnswer: string;
}

export interface InterviewFeedback {
  overallFeedback: string;
  strengths: string[];
  weaknesses: string[];
  totalScore: number;
  maxScore: number;
}

/**
 * Generate interview questions using Groq / Llama 3
 */
export async function generateInterviewQuestions(
  role: string,
  difficulty: string,
  type: string,
  format: string = "mixed",
  count: number = 5
): Promise<GeneratedQuestion[]> {
  if (!apiKey) throw new Error("GROQ_API_KEY is missing in your environment variables. Please add it!");

  const formatInstruction = format === "mcq" 
    ? "The format of the questions MUST be Multiple Choice (MCQ). Each question string MUST end with exactly 4 options formatted strictly as: \\nA) [Option 1]\\nB) [Option 2]\\nC) [Option 3]\\nD) [Option 4]"
    : format === "coding"
    ? "The format of the questions MUST be Coding. The user will have a code editor, so provide problems that require writing algorithms or functions."
    : format === "descriptive"
    ? "The format of the questions MUST be Descriptive. Ask theoretical, architectural, or situational questions that require a text explanation without writing code."
    : "The format should be a Mix of coding and descriptive questions.";

  const exampleJson = format === "mcq"
    ? '{ "questions": ["What is a closure?\\nA) A function\\nB) A variable\\nC) A block\\nD) A loop"] }'
    : '{ "questions": ["How do you optimize a React app?", "Explain closures in JS."] }';

  const prompt = `You are an expert technical interviewer at a top tech company. 
Generate exactly ${count} highly relevant interview questions for a ${difficulty} level ${role} role focusing on ${type} concepts.
Ensure the questions are challenging and test deep understanding.

${formatInstruction}

Return ONLY valid JSON with a single key "questions" containing an array of strings.
Example: ${exampleJson}`;
  
  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: "You are a JSON generating API." },
        { role: "user", content: prompt }
      ],
      model: MODEL,
      temperature: 0.7,
      response_format: { type: "json_object" }
    });

    const content = chatCompletion.choices[0]?.message?.content || '{"questions":[]}';
    const parsed = JSON.parse(content);
    const rawQuestions = parsed.questions || [];
    
    return rawQuestions.slice(0, count).map((q: string, i: number) => ({
      questionNumber: i + 1,
      questionText: q
    }));
  } catch (error) {
    console.error("Failed to generate questions via Groq:", error);
    throw new Error("AI generation failed. Please try again.");
  }
}

/**
 * Evaluate a user's answer to an interview question
 */
export async function evaluateAnswer(
  question: string,
  answer: string,
  role: string,
  difficulty: string,
  isMCQ: boolean = false
): Promise<AnswerEvaluation> {
  if (!apiKey) throw new Error("GROQ_API_KEY is missing in your environment variables.");

  const evaluationRules = isMCQ 
    ? `CRITICAL EVALUATION RULES - YOU MUST FOLLOW THESE FOR MULTIPLE CHOICE QUESTIONS (MCQ):
1. The candidate is ONLY expected to provide the correct option (e.g., "A) ..."). Do NOT penalize them for being brief or not providing code examples.
2. If they chose the right option, they get a 10/10 for accuracy, completeness, and communication.
3. If they chose the wrong option, they get a 0 for accuracy, completeness, and communication.
4. In your feedback, briefly explain why the correct option is right and why the chosen one is wrong (if applicable).
5. The "idealAnswer" must state the correct option and a short explanation.`
    : `CRITICAL EVALUATION RULES - YOU MUST FOLLOW THESE:
1. NO FALSE PRAISE. Be brutally honest, rigorous, and highly critical. Do not compliment poor answers.
2. ACCURACY IS PARAMOUNT. Verify the code/logic. If it does not actually solve the problem, has syntax errors, or is factually incorrect, the score MUST be severely penalized (0-3).
3. If the answer is irrelevant, a joke, or completely wrong, give a score of 0 for all metrics.
4. If the Candidate's Answer is empty, blank, or just contains boilerplate (e.g. "// Write your solution here..."), you MUST give a score of 0.
5. In your "feedback", provide specific, hard technical reasons for why they lost points. Do not be polite if the answer is bad.`;

  const prompt = `You are an elite, highly critical senior Staff Engineer evaluating a candidate.
Evaluate the following candidate's answer strictly based on technical accuracy, completeness, and communication.
Role: ${role}
Difficulty: ${difficulty}
Question: ${question}
Candidate's Answer: ${answer}

${evaluationRules}

Return ONLY valid JSON with these exact keys and types:
- "score" (number out of 10)
- "accuracy" (number out of 10)
- "completeness" (number out of 10)
- "communication" (number out of 10)
- "feedback" (string: your specific actionable feedback on the answer)
- "idealAnswer" (string: what a perfect 10/10 answer would look like)`;

  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: "You output JSON." },
        { role: "user", content: prompt }
      ],
      model: MODEL,
      temperature: 0.5,
      response_format: { type: "json_object" }
    });

    const content = chatCompletion.choices[0]?.message?.content || '{}';
    return JSON.parse(content) as AnswerEvaluation;
  } catch (error) {
    console.error("Failed to evaluate answer via Groq:", error);
    throw new Error("AI evaluation failed. Please try again.");
  }
}

/**
 * Generate overall interview feedback
 */
export async function generateInterviewFeedback(
  role: string,
  difficulty: string,
  type: string,
  questionsAndAnswers: Array<{ question: string; answer: string; score: number }>
): Promise<InterviewFeedback> {
  if (!apiKey) throw new Error("GROQ_API_KEY is missing in your environment variables.");

  const qaString = questionsAndAnswers.map(qa => `Q: ${qa.question}\nA: ${qa.answer}\nScore: ${qa.score}/10`).join('\n\n');
  
  const prompt = `You are an engineering manager writing a final post-interview debrief report.
Role: ${role} (${difficulty}, ${type})
Here is the transcript of the questions and answers along with their scores:

${qaString}

Analyze their overall performance across all questions. 

Return ONLY valid JSON with these exact keys and types: 
- "overallFeedback" (string: a paragraph summarizing their performance)
- "strengths" (array of strings: 2-3 technical or communicative strengths)
- "weaknesses" (array of strings: 2-3 areas for improvement)`;

  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: "You output JSON." },
        { role: "user", content: prompt }
      ],
      model: MODEL,
      temperature: 0.5,
      response_format: { type: "json_object" }
    });

    const content = chatCompletion.choices[0]?.message?.content || '{}';
    const parsed = JSON.parse(content);
    
    const totalScore = questionsAndAnswers.reduce((sum, qa) => sum + qa.score, 0);
    const maxScore = questionsAndAnswers.length * 10;
    
    return {
      overallFeedback: parsed.overallFeedback || "Interview completed.",
      strengths: parsed.strengths || [],
      weaknesses: parsed.weaknesses || [],
      totalScore,
      maxScore
    };
  } catch (error) {
    console.error("Failed to generate overall feedback via Groq:", error);
    throw new Error("AI generation failed. Please try again.");
  }
}
