import json
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from llama_cpp import Llama

app = FastAPI(title="Local AI Interviewer API")

# Path to the GGUF model you are downloading from Colab
# We will place the downloaded file in the same directory and name it "model.gguf"
MODEL_PATH = "model.gguf"

# Initialize the model (will load into memory when server starts)
try:
    print(f"Loading model from {MODEL_PATH}...")
    llm = Llama(
        model_path=MODEL_PATH,
        n_gpu_layers=-1, # Use all available GPU layers if present, else CPU
        n_ctx=2048,      # Max context window
        verbose=False
    )
    print("✅ Model loaded successfully!")
except Exception as e:
    print(f"⚠️ Warning: Model not found at {MODEL_PATH}. API will return errors until model is placed.")
    llm = None

# --- Request Models ---

class GenerateQuestionsRequest(BaseModel):
    role: str
    difficulty: str
    type: str
    questionCount: int

class EvaluateAnswerRequest(BaseModel):
    question: str
    answer: str
    role: str

class GenerateFeedbackRequest(BaseModel):
    role: str
    type: str
    qaPairs: List[Dict[str, Any]]

# --- API Endpoints ---

@app.post("/generate-questions")
async def generate_questions(req: GenerateQuestionsRequest):
    if not llm:
        raise HTTPException(status_code=500, detail="Model not loaded. Please ensure model.gguf is present.")
    
    prompt = f"""<|im_start|>system
You are an expert technical recruiter. Generate exactly {req.questionCount} interview questions for a {req.difficulty} level {req.role} role. The interview type is {req.type}. 
Output the response as a strict JSON array of strings. Do not include markdown blocks or any other text.<|im_end|>
<|im_start|>user
Generate the questions.<|im_end|>
<|im_start|>assistant
["""
    
    response = llm(
        prompt,
        max_tokens=500,
        stop=["<|im_end|>"],
        temperature=0.7
    )
    
    raw_text = '["' + response["choices"][0]["text"]
    
    try:
        # Attempt to parse the JSON string back into a Python list
        questions = json.loads(raw_text)
        return {"questions": questions}
    except Exception as e:
        # Fallback parsing if LLM messes up JSON format
        print("Failed to parse JSON directly, falling back to regex/split", e)
        return {"questions": [q.strip(' "') for q in raw_text.replace('[', '').replace(']', '').split('","')]}


@app.post("/evaluate-answer")
async def evaluate_answer(req: EvaluateAnswerRequest):
    if not llm:
        raise HTTPException(status_code=500, detail="Model not loaded.")
        
    prompt = f"""<|im_start|>system
You are an expert technical interviewer. Evaluate the candidate's answer based on Accuracy, Completeness, and Communication. Provide an overall score out of 10, brief feedback, and an ideal answer.
Output strictly as JSON with keys: "score" (number), "accuracy" (number), "completeness" (number), "communication" (number), "feedback" (string), "idealAnswer" (string).<|im_end|>
<|im_start|>user
Role: {req.role}
Question: {req.question}
Candidate Answer: {req.answer}<|im_end|>
<|im_start|>assistant
{{"""

    response = llm(
        prompt,
        max_tokens=500,
        stop=["<|im_end|>"],
        temperature=0.1 # Low temperature for more deterministic evaluations
    )
    
    raw_text = "{" + response["choices"][0]["text"]
    
    try:
        evaluation = json.loads(raw_text)
        return {"evaluation": evaluation}
    except Exception as e:
        print("Failed to parse evaluation JSON", e)
        raise HTTPException(status_code=500, detail="Model returned invalid JSON format.")


@app.post("/generate-feedback")
async def generate_feedback(req: GenerateFeedbackRequest):
    if not llm:
        raise HTTPException(status_code=500, detail="Model not loaded.")
    
    # Simplify the transcript so it doesn't blow up the context window
    transcript = "\n".join([f"Q: {qa['question']}\nA: {qa['answer']}" for qa in req.qaPairs])
    
    prompt = f"""<|im_start|>system
You are an expert technical interviewer reviewing a completed {req.role} interview session.
Analyze the following Q&A transcript and provide overall feedback.
Output strictly as JSON with keys: "feedback" (string summary), "strengths" (list of strings), "weaknesses" (list of strings).<|im_end|>
<|im_start|>user
Transcript:
{transcript}<|im_end|>
<|im_start|>assistant
{{"""

    response = llm(
        prompt,
        max_tokens=500,
        stop=["<|im_end|>"],
        temperature=0.3
    )
    
    raw_text = "{" + response["choices"][0]["text"]
    
    try:
        feedback = json.loads(raw_text)
        return {"feedback": feedback}
    except Exception as e:
        print("Failed to parse overall feedback JSON", e)
        raise HTTPException(status_code=500, detail="Model returned invalid JSON format.")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
