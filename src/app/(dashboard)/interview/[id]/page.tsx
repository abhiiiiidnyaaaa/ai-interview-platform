"use client";

import { useEffect, useState, use, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useInterviewStore } from "@/stores/interview.store";
import { AlertTriangle, Video, VideoOff, Mic, MicOff, Volume2, VolumeX, Flag, XCircle, ShieldAlert, FileText, Code2 } from "lucide-react";
import { Editor } from "@monaco-editor/react";

export default function InterviewSessionPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const unwrappedParams = use(params);
  const id = unwrappedParams.id;
  
  const {
    questions,
    currentQuestionIndex,
    setQuestions,
    setCurrentQuestionIndex,
    updateQuestion,
    timeRemaining,
    setTimeRemaining,
    timePerQuestion,
  } = useInterviewStore();

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [answer, setAnswer] = useState("// Write your solution here...\n");
  const [isFinishing, setIsFinishing] = useState(false);
  
  // Code execution state
  const [consoleOutput, setConsoleOutput] = useState<string[]>([]);
  const [isRunningCode, setIsRunningCode] = useState(false);
  const [transcript, setTranscript] = useState("");
  
  // Voice AI States
  const [isMuted, setIsMuted] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Anti-cheat & Webcam states
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [warnings, setWarnings] = useState(0);
  const MAX_WARNINGS = 3;
  const [violationModal, setViolationModal] = useState<{ title: string; message: string; warningCount: number } | null>(null);
  const [trustScore, setTrustScore] = useState(100);
  const [proctoringLogs, setProctoringLogs] = useState<{ event: string, timestamp: string }[]>([]);
  const [flaggedQuestions, setFlaggedQuestions] = useState<Record<number, boolean>>({});

  // New States
  const [hasStarted, setHasStarted] = useState(false);
  const [cameraError, setCameraError] = useState(false);
  const [inputMode, setInputMode] = useState<"code" | "text">("code");
  const [textAnswer, setTextAnswer] = useState("");
  const [interviewFormat, setInterviewFormat] = useState<string>("mixed");
  const [jobListingId, setJobListingId] = useState<string | null>(null);

  const toggleFlag = () => {
    setFlaggedQuestions(prev => ({ ...prev, [currentQuestionIndex]: !prev[currentQuestionIndex] }));
  };

  const triggerViolation = (reason: string, penalty: number = 10) => {
    // Decrease Trust Score
    setTrustScore(prev => Math.max(0, prev - penalty));
    
    // Log the event
    setProctoringLogs(prev => [...prev, { event: reason, timestamp: new Date().toISOString() }]);

    setWarnings((prev) => {
      const newCount = prev + 1;
      setViolationModal({
        title: "PROCTORING VIOLATION",
        message: reason,
        warningCount: newCount
      });
      if (newCount >= MAX_WARNINGS) {
         finishInterview();
      }
      return newCount;
    });
  };

  // Anti-Cheating: Real-time Event Listeners
  useEffect(() => {
    if (!hasStarted) return;

    // 1. Tab Switching / Focus Lost
    const handleVisibilityChange = () => {
      if (document.hidden) {
        triggerViolation("Tab switched or browser minimized", 15);
      }
    };
    
    const handleBlur = () => {
      triggerViolation("Window lost focus", 5);
    };

    // 2. Copy/Paste Detection
    const handlePaste = (e: ClipboardEvent) => {
      e.preventDefault();
      triggerViolation("Pasting code is not allowed", 20);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleBlur);
    document.addEventListener("paste", handlePaste);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleBlur);
      document.removeEventListener("paste", handlePaste);
    };
  }, [hasStarted]);

  // 1. Webcam Setup
  useEffect(() => {
    let activeStream: MediaStream | null = null;
    
    async function setupCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        activeStream = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setIsCameraActive(true);
          setCameraError(false);
        }
      } catch (err) {
        console.error("Camera access denied or unavailable", err);
        setIsCameraActive(false);
        setCameraError(true);
      }
    }
    
    setupCamera();

    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // Mid-interview camera monitor
  useEffect(() => {
    const monitor = setInterval(() => {
      if (hasStarted && isCameraActive && videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        const videoTrack = stream.getVideoTracks()[0];
        if (!videoTrack || videoTrack.readyState === 'ended' || !videoTrack.enabled) {
          triggerViolation("Camera disconnected mid-interview. You must maintain an active video feed.");
          setCameraError(true);
          setIsCameraActive(false);
        }
      }
    }, 5000); // Check every 5s
    
    return () => clearInterval(monitor);
  }, [hasStarted, isCameraActive]); // eslint-disable-line react-hooks/exhaustive-deps

  // 2. Anti-Cheat: Tab Switching & Copy-Paste Detection
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        triggerViolation("You have navigated away from the interview window or switched tabs.");
      }
    };

    const handleCopyPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      triggerViolation("Copy-pasting is strictly prohibited during the technical assessment.");
    };

    const disableContextMenu = (e: MouseEvent) => e.preventDefault();

    document.addEventListener("visibilitychange", handleVisibilityChange);
    document.addEventListener("contextmenu", disableContextMenu);
    document.addEventListener("copy", handleCopyPaste);
    document.addEventListener("paste", handleCopyPaste);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      document.removeEventListener("contextmenu", disableContextMenu);
      document.removeEventListener("copy", handleCopyPaste);
      document.removeEventListener("paste", handleCopyPaste);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch interview details
  useEffect(() => {
    async function loadInterview() {
      try {
        const res = await fetch(`/api/interview/${id}`);
        const data = await res.json();
        
        if (!res.ok) throw new Error(data.error);
        
        const jobListingId = data.data.application?.jobListingId || null;
        setJobListingId(jobListingId);

        if (data.data.status === "COMPLETED") {
          if (jobListingId) {
            router.push(`/invite/${jobListingId}`);
          } else {
            router.push(`/results/${id}`);
          }
          return;
        }

        setInterviewFormat(data.data.format || "mixed");
        setQuestions(data.data.questions);
        
        const firstUnanswered = data.data.questions.findIndex((q: any) => !q.userAnswer);
        setCurrentQuestionIndex(firstUnanswered >= 0 ? firstUnanswered : 0);
        
      } catch (error) {
        console.error("Failed to load interview", error);
      } finally {
        setIsLoading(false);
      }
    }
    loadInterview();
  }, [id, router, setQuestions, setCurrentQuestionIndex]);

  // Timer logic
  useEffect(() => {
    if (isLoading || isSubmitting || isFinishing || !hasStarted) return;

    if (timeRemaining === 30) {
      try {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(880, audioCtx.currentTime); // A5
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 1);
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 1);
      } catch (e) {
        console.error("Audio beep failed", e);
      }
    }

    const timer = setInterval(() => {
      setTimeRemaining(timeRemaining > 0 ? timeRemaining - 1 : 0);
    }, 1000);

    if (timeRemaining === 0 && hasStarted && !isSubmitting && !isFinishing) {
      handleNext();
    }

    return () => clearInterval(timer);
  }, [isLoading, isSubmitting, isFinishing, timeRemaining, setTimeRemaining, hasStarted]);
  
  // Voice AI (Text-to-Speech)
  useEffect(() => {
    if (!isMuted && questions[currentQuestionIndex] && "speechSynthesis" in window) {
      window.speechSynthesis.cancel(); // Stop any ongoing speech
      
      const utterance = new SpeechSynthesisUtterance(questions[currentQuestionIndex].questionText);
      // Try to use a more natural English voice if available
      const voices = window.speechSynthesis.getVoices();
      const voice = voices.find(v => v.lang.includes("en")) || voices[0];
      if (voice) utterance.voice = voice;
      
      utterance.rate = 0.95; // Slightly slower for clarity
      window.speechSynthesis.speak(utterance);
    }
    
    return () => {
      window.speechSynthesis.cancel();
    }
  }, [currentQuestionIndex, questions, isMuted]);

  // Voice AI (Speech-to-Text)
  const toggleListening = () => {
    if (!("webkitSpeechRecognition" in window) && !("SpeechRecognition" in window)) {
      alert("Your browser does not support Speech Recognition. Please use Google Chrome.");
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    recognitionRef.current = new SpeechRecognition();
    
    recognitionRef.current.continuous = true;
    recognitionRef.current.interimResults = false;
    
    recognitionRef.current.onstart = () => setIsListening(true);
    
    recognitionRef.current.onresult = (event: any) => {
      const newText = event.results[event.results.length - 1][0].transcript;
      setTranscript(prev => prev + (prev ? " " : "") + newText.trim());
    };
    
    recognitionRef.current.onerror = (event: any) => {
      console.error("Speech recognition error", event.error);
      setIsListening(false);
    };
    
    recognitionRef.current.onend = () => {
      setIsListening(false);
    };
    
    recognitionRef.current.start();
  };

  const handleRunCode = () => {
    setIsRunningCode(true);
    setConsoleOutput([]);
    
    const logs: string[] = [];
    const originalConsoleLog = console.log;
    
    console.log = (...args) => {
      logs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '));
    };

    try {
      // Improved code execution to capture return values
      const executeCode = new Function(answer);
      const result = executeCode();
      if (result !== undefined) {
        logs.push(`Returned: ${typeof result === 'object' ? JSON.stringify(result) : String(result)}`);
      }
      if (logs.length === 0) {
        logs.push("Code executed successfully (no output or return value).");
      }
    } catch (error: any) {
      logs.push(`Error: ${error.message}`);
    } finally {
      console.log = originalConsoleLog;
      setConsoleOutput(logs);
      setIsRunningCode(false);
    }
  };

  const handleNext = async () => {
    if (!answer.trim()) return;
    
    setIsSubmitting(true);
    const currentQ = questions[currentQuestionIndex];
    const timeSpent = timePerQuestion - timeRemaining;

    try {
      let finalAnswerToAI = "";
      if (isMCQ) {
        finalAnswerToAI = `Selected Option:\n${textAnswer}`;
      } else if (isCodingQuestion && inputMode === "code") {
        finalAnswerToAI = `Code Submitted:\n${answer}\n\nTerminal Output:\n${consoleOutput.join('\n')}\n\nSpoken Transcript:\n${transcript || "No spoken answer provided."}`;
      } else {
        finalAnswerToAI = `Written Response:\n${textAnswer}\n\nSpoken Transcript:\n${transcript || "No spoken answer provided."}`;
      }

      const res = await fetch(`/api/questions/${currentQ.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answer: finalAnswerToAI,
          timeSpent,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      updateQuestion(currentQuestionIndex, { userAnswer: finalAnswerToAI });
      setAnswer("// Write your solution here...\n");
      setTextAnswer("");
      setConsoleOutput([]);
      setTranscript("");

      if (currentQuestionIndex < questions.length - 1) {
        setCurrentQuestionIndex(currentQuestionIndex + 1);
        setTimeRemaining(timePerQuestion);
      } else {
        await finishInterview();
      }
    } catch (error) {
      console.error("Failed to submit answer", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const finishInterview = async () => {
    setIsFinishing(true);
    try {
      const res = await fetch(`/api/interview/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trustScore,
          proctoringLogs: JSON.stringify(proctoringLogs)
        })
      });
      if (res.ok) {
        if (jobListingId) {
          router.push(`/invite/${jobListingId}`);
        } else {
          router.push(`/results/${id}`);
        }
      }
    } catch (error) {
      console.error("Failed to complete interview", error);
      setIsFinishing(false);
    }
  };

  // Safe derived states for hooks
  const safeCurrentQ = questions[currentQuestionIndex];
  const isMCQ = safeCurrentQ?.questionText?.includes("A)") && safeCurrentQ?.questionText?.includes("B)") && safeCurrentQ?.questionText?.includes("C)") && safeCurrentQ?.questionText?.includes("D)");
  const isCodingQuestion = interviewFormat === "coding" || (interviewFormat === "mixed" && !isMCQ);

  // Auto-switch to text mode for MCQ or non-coding formats
  useEffect(() => {
    if (!isCodingQuestion && inputMode === "code") {
      setInputMode("text");
    }
  }, [isCodingQuestion, currentQuestionIndex, inputMode]);

  if (isLoading) {
    return <div className="flex h-64 items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>;
  }

  if (questions.length === 0) return <div>No questions found.</div>;

  const currentQ = questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;
  const isLastQuestion = currentQuestionIndex === questions.length - 1;

  let questionMainText = currentQ?.questionText;
  let mcqOptions: string[] = [];

  if (isMCQ) {
    const parts = currentQ.questionText.split(/(?=[A-D]\))/g);
    questionMainText = parts[0];
    mcqOptions = parts.slice(1).map((opt: string) => opt.trim());
  }

  return (
    <div className="min-h-screen -mt-8 pt-8 pb-12 relative overflow-hidden">
      {/* Premium Background Effects */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/10 via-background to-background -z-10" />
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] -z-10 animate-pulse" style={{ animationDuration: '8s' }} />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-emerald-500/5 rounded-full blur-[120px] -z-10 animate-pulse" style={{ animationDuration: '10s' }} />

      <div className="max-w-6xl mx-auto flex gap-8 items-start relative px-4">
      
      {/* Main Interview Area */}
      <div className="flex-1">
        {/* Progress Bar & Warnings */}
        <div className="mb-8">
          <div className="flex justify-between text-sm font-medium text-muted-foreground mb-3">
            <span className="bg-secondary/40 px-3 py-1 rounded-full border border-border/50">Question {currentQuestionIndex + 1} <span className="opacity-50">/ {questions.length}</span></span>
            <div className="flex items-center gap-4">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={finishInterview} 
                className="border-red-500/30 text-red-400 hover:bg-red-500/10 hover:text-red-300 rounded-full text-xs font-bold"
                disabled={isFinishing || isSubmitting}
              >
                <XCircle className="w-4 h-4 mr-1.5" /> End Interview
              </Button>
              {warnings > 0 && (
                <span className="text-destructive font-bold flex items-center gap-1 bg-destructive/10 px-3 py-1 rounded-full border border-destructive/20 shadow-[0_0_10px_rgba(220,38,38,0.2)]">
                  <AlertTriangle className="w-4 h-4" />
                  Warnings: {warnings}/{MAX_WARNINGS}
                </span>
              )}
              <span className={`px-4 py-1.5 rounded-full border shadow-sm backdrop-blur-sm flex items-center gap-2 ${timeRemaining < 30 ? "bg-destructive/10 text-destructive border-destructive/30 animate-pulse" : "bg-secondary/30 text-primary border-primary/20"}`}>
                <div className={`w-2 h-2 rounded-full ${timeRemaining < 30 ? "bg-destructive" : "bg-primary"} animate-pulse`} />
                {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, "0")}
              </span>
            </div>
          </div>
          <div className="w-full h-1.5 bg-secondary/40 rounded-full overflow-hidden shadow-inner">
            <div 
              className="h-full bg-gradient-to-r from-primary/50 to-primary transition-all duration-700 ease-out relative" 
              style={{ width: `${progress}%` }}
            >
               <div className="absolute top-0 right-0 bottom-0 w-20 bg-gradient-to-r from-transparent to-white/30" />
            </div>
          </div>
        </div>

        <Card className="border-border/40 shadow-[0_8px_30px_rgb(0,0,0,0.4)] relative flex flex-col bg-black/60 backdrop-blur-xl ring-1 ring-white/5 rounded-2xl overflow-hidden transition-all duration-300">
          <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-50" />
          
          <CardHeader className="bg-gradient-to-b from-white/[0.03] to-transparent border-b border-border/40 pb-6 shrink-0 relative z-10">
            <div className="flex items-center justify-between mb-5">
              <Badge variant="outline" className="bg-primary/5 text-primary border-primary/30 px-3 py-1 shadow-[0_0_15px_rgba(var(--primary),0.15)] backdrop-blur-md font-mono">
                Q{currentQuestionIndex + 1}
              </Badge>
              <div className="flex gap-2">
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={toggleFlag} 
                  className={`transition-all duration-300 ${flaggedQuestions[currentQuestionIndex] ? "text-amber-400 bg-amber-400/20 hover:bg-amber-400/30" : "text-muted-foreground hover:text-white"}`}
                  title={flaggedQuestions[currentQuestionIndex] ? "Unflag Question" : "Flag for Review"}
                >
                  <Flag className="w-5 h-5" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => setIsMuted(!isMuted)} title={isMuted ? "Unmute AI" : "Mute AI"}>
                  {isMuted ? <VolumeX className="w-5 h-5 text-muted-foreground" /> : <Volume2 className="w-5 h-5 text-primary" />}
                </Button>
                <Button 
                  variant={isListening ? "default" : "secondary"} 
                  size="icon" 
                  onClick={toggleListening} 
                  className={`relative overflow-hidden transition-all duration-300 ${isListening ? "bg-red-500 hover:bg-red-600 shadow-[0_0_20px_rgba(239,68,68,0.5)] border-red-400" : "bg-secondary/50 hover:bg-secondary border-border/50"}`}
                  title="Speak your answer"
                >
                  {isListening ? <MicOff className="w-5 h-5 text-white animate-pulse" /> : <Mic className="w-5 h-5" />}
                </Button>
              </div>
            </div>
            <CardTitle className="text-2xl leading-relaxed font-semibold tracking-tight text-foreground/90 whitespace-pre-wrap">
              {questionMainText}
            </CardTitle>
          </CardHeader>
          
          {/* Live Transcription Box */}
          {(transcript || isListening) && (
            <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border-b border-primary/10 p-5 text-sm text-primary-foreground flex flex-col shrink-0 relative overflow-hidden group">
               <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary shadow-[0_0_10px_rgba(var(--primary),0.8)]" />
               <div className="flex items-center gap-2 mb-3">
                 <span className="text-xs font-bold uppercase tracking-widest text-primary flex items-center gap-2">
                    <Mic className="w-3 h-3" />
                    Live Transcription
                 </span>
                 {isListening && <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.8)]" />}
               </div>
               <p className="italic text-muted-foreground leading-relaxed text-base">
                 {transcript || <span className="opacity-50">Listening for your brilliant answer...</span>}
               </p>
            </div>
          )}
          
          <CardContent className="p-0 border-b border-border/30 flex-1 flex flex-col min-h-[450px] relative bg-[#0a0a0a]">
            {/* Input Mode Tabs */}
            <div className="flex border-b border-border/20 bg-black/40 px-4 pt-2 gap-2">
              {isCodingQuestion && (
                <button 
                  onClick={() => setInputMode("code")} 
                  className={`px-4 py-2.5 rounded-t-lg text-sm font-semibold flex items-center gap-2 transition-all ${inputMode === "code" ? "bg-[#1e1e1e] text-primary border-t border-x border-border/30 shadow-[0_-2px_10px_rgba(0,0,0,0.5)]" : "text-muted-foreground hover:text-white hover:bg-white/5"}`}
                >
                  <Code2 className="w-4 h-4" /> Code Editor
                </button>
              )}
              <button 
                onClick={() => setInputMode("text")} 
                className={`px-4 py-2.5 rounded-t-lg text-sm font-semibold flex items-center gap-2 transition-all ${inputMode === "text" ? "bg-[#1e1e1e] text-primary border-t border-x border-border/30 shadow-[0_-2px_10px_rgba(0,0,0,0.5)]" : "text-muted-foreground hover:text-white hover:bg-white/5"}`}
              >
                <FileText className="w-4 h-4" /> {isMCQ ? "Multiple Choice Options" : "Written Response"}
              </button>
            </div>

            <div className="absolute inset-0 top-12 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.03)_0,transparent_100%)] pointer-events-none" />
            
            {inputMode === "code" && isCodingQuestion ? (
              <Editor
                height="300px"
                defaultLanguage="javascript"
                theme="vs-dark"
                value={answer}
                onChange={(val) => setAnswer(val || "")}
                options={{
                  minimap: { enabled: false },
                  fontSize: 16,
                  wordWrap: "on",
                  padding: { top: 24, bottom: 24 },
                  readOnly: isSubmitting || isFinishing,
                  scrollBeyondLastLine: false,
                  fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                }}
              />
            ) : isMCQ ? (
              <div className="flex-1 bg-[#1e1e1e] p-8 flex flex-col gap-4 overflow-y-auto">
                <div className="space-y-4 max-w-3xl">
                  {mcqOptions.map((opt, i) => (
                    <label key={i} className={`flex items-start gap-4 p-5 rounded-2xl border cursor-pointer transition-all ${textAnswer === opt ? "bg-primary/20 border-primary shadow-[0_0_20px_rgba(var(--primary),0.15)]" : "bg-black/20 border-white/10 hover:bg-white/5 hover:border-white/20"}`}>
                      <input 
                        type="radio" 
                        name="mcq" 
                        value={opt} 
                        checked={textAnswer === opt} 
                        onChange={() => setTextAnswer(opt)}
                        className="mt-1 w-5 h-5 accent-primary bg-black border-white/20 shrink-0"
                      />
                      <span className="text-white/90 text-lg leading-relaxed">{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            ) : (
              <textarea
                value={textAnswer}
                onChange={(e) => setTextAnswer(e.target.value)}
                placeholder="Type your written explanation or non-code answer here..."
                disabled={isSubmitting || isFinishing}
                className="w-full flex-1 bg-[#1e1e1e] text-white p-6 outline-none resize-none font-sans text-base leading-relaxed placeholder:text-muted-foreground/50 border-none focus:ring-0"
              />
            )}
            
            {/* Terminal Output */}
            {inputMode === "code" && isCodingQuestion && (
              <div className="bg-[#0a0a0a] p-5 border-t border-border/40 h-[180px] overflow-y-auto font-mono text-sm shrink-0 shadow-[inset_0_10px_20px_rgba(0,0,0,0.5)]">
                <div className="flex justify-between items-center mb-4 sticky top-0 bg-[#0a0a0a] z-10 pb-2 border-b border-border/20">
                  <span className="text-xs text-muted-foreground/70 font-semibold uppercase tracking-[0.2em] flex items-center gap-2">
                    <div className="flex gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-red-500/40" />
                      <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/40" />
                      <div className="w-2.5 h-2.5 rounded-full bg-green-500/40" />
                    </div>
                    Terminal
                  </span>
                  <Button 
                    size="sm" 
                    className="h-8 text-xs bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground border border-primary/20 shadow-sm transition-all rounded-md px-4" 
                    onClick={handleRunCode} 
                    disabled={isRunningCode || isSubmitting}
                  >
                    ▶ Run Code
                  </Button>
                </div>
                <div className="space-y-1">
                  {consoleOutput.length === 0 ? (
                    <span className="text-muted-foreground/40 italic">Click Run Code to execute your Javascript...</span>
                  ) : (
                    consoleOutput.map((log, i) => (
                      <div key={i} className={log.startsWith("Error:") ? "text-red-400" : "text-green-400"}>
                        <span className="text-muted-foreground/30 mr-2">›</span>
                        {log}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </CardContent>

          <CardFooter className="bg-black/40 border-t border-border/40 py-5 flex justify-between items-center px-6">
            <div className="text-xs font-mono text-muted-foreground/60 flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500/50" />
              {isMCQ ? "MCQ Selected" : `${answer.length} bytes written`}
            </div>
            <Button 
              size="lg"
              onClick={handleNext}
              disabled={(isMCQ ? !textAnswer : !answer.trim()) || isSubmitting || isFinishing}
              className={`rounded-full px-10 font-semibold text-sm transition-all duration-300 shadow-[0_0_20px_rgba(var(--primary),0.3)] hover:shadow-[0_0_30px_rgba(var(--primary),0.5)] ${
                isLastQuestion ? "bg-gradient-to-r from-emerald-500 to-emerald-400 hover:from-emerald-400 hover:to-emerald-300 text-black border-none" : ""
              }`}
            >
              {isSubmitting ? "Evaluating..." : isFinishing ? "Generating Report..." : isLastQuestion ? "Complete Interview ✨" : "Submit & Next ➔"}
            </Button>
          </CardFooter>
        </Card>
      </div>

      {/* Proctoring Sidebar */}
      <div className="w-[320px] shrink-0 flex flex-col gap-6 sticky top-8">
        {/* Webcam Box */}
        <Card className="overflow-hidden border-border/40 shadow-[0_8px_30px_rgb(0,0,0,0.3)] bg-black/60 backdrop-blur-xl ring-1 ring-white/5 rounded-2xl group">
          <div className="relative aspect-[4/3] bg-black flex items-center justify-center overflow-hidden">
            {!isCameraActive && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground">
                <VideoOff className="w-8 h-8 mb-2 opacity-50" />
                <span className="text-xs">Camera required</span>
              </div>
            )}
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              muted 
              className={`w-full h-full object-cover transform -scale-x-100 ${!isCameraActive ? 'opacity-0' : 'opacity-100'}`}
            />
            {/* Recording Indicator */}
            {isCameraActive && (
              <div className="absolute top-4 right-4 flex items-center gap-2 px-3 py-1.5 bg-black/80 backdrop-blur-md rounded-full border border-red-500/30 shadow-[0_0_15px_rgba(239,68,68,0.2)]">
                <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,1)]" />
                <span className="text-[10px] font-bold text-white uppercase tracking-widest">Proctoring</span>
              </div>
            )}
            
            {/* Viewfinder UI */}
            <div className="absolute inset-0 pointer-events-none border-[2px] border-transparent group-hover:border-primary/20 transition-colors duration-500 rounded-lg m-2">
               <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-primary/40 rounded-tl" />
               <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-primary/40 rounded-tr" />
               <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-primary/40 rounded-bl" />
               <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-primary/40 rounded-br" />
            </div>
          </div>
          <div className="p-4 bg-gradient-to-b from-transparent to-black/40 text-xs text-muted-foreground/80 border-t border-border/20 flex items-start gap-3">
            <div className="p-1.5 bg-primary/10 rounded-md shrink-0">
               <Video className="w-4 h-4 text-primary" />
            </div>
            <p className="leading-relaxed">Your camera and screen activity are actively monitored for interview integrity.</p>
          </div>
        </Card>

        {/* Instructions */}
        <Card className="border-border/30 shadow-xl bg-secondary/10 backdrop-blur-lg ring-1 ring-white/5 rounded-2xl">
          <CardHeader className="pb-3 border-b border-border/10">
            <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground/90">
               <div className="w-1.5 h-1.5 rounded-full bg-primary" />
               Interview Rules
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 text-xs text-muted-foreground/80 space-y-3">
            <ul className="space-y-2.5">
              <li className="flex items-start gap-2"><span className="text-primary mt-0.5">•</span> Do not navigate away from this tab.</li>
              <li className="flex items-start gap-2"><span className="text-primary mt-0.5">•</span> Right-click and copy-pasting is disabled.</li>
              <li className="flex items-start gap-2"><span className="text-primary mt-0.5">•</span> Maintain eye contact with the camera.</li>
              <li className="flex items-start gap-2 text-red-400/80"><span className="text-red-500 mt-0.5">•</span> 3 violations will auto-terminate the interview.</li>
            </ul>
          </CardContent>
        </Card>
      </div>
      
      </div>
      
      {/* Custom Proctoring Violation Modal */}
      {violationModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-md">
          <div className="bg-[#0a0a0a] border border-red-500/30 rounded-2xl p-8 max-w-md w-full shadow-[0_0_50px_rgba(239,68,68,0.3)] transform scale-100 animate-in fade-in zoom-in duration-300">
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mb-6 border border-red-500/30 shadow-[0_0_20px_rgba(239,68,68,0.4)]">
                <ShieldAlert className="w-8 h-8 text-red-500" />
              </div>
              <h2 className="text-2xl font-black text-red-500 mb-2 uppercase tracking-wide">
                {violationModal.title}
              </h2>
              <p className="text-white/80 text-lg mb-6 leading-relaxed">
                {violationModal.message}
              </p>
              <div className="w-full bg-red-500/10 rounded-xl p-4 mb-8 border border-red-500/20">
                <p className="text-sm font-bold text-red-400">
                  Violation {violationModal.warningCount} of {MAX_WARNINGS}
                </p>
                <p className="text-xs text-red-400/70 mt-1">
                  Reaching {MAX_WARNINGS} violations will result in automatic termination.
                </p>
              </div>
              <Button 
                onClick={() => setViolationModal(null)} 
                className="w-full h-12 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl shadow-[0_0_20px_rgba(239,68,68,0.4)] transition-all"
              >
                I Understand, Return to Interview
              </Button>
            </div>
          </div>
        </div>
      )}
      {/* Start Interview Instructions Modal */}
      {!hasStarted && isCameraActive && !cameraError && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md">
          <div className="bg-[#0a0a0a] border border-primary/30 rounded-2xl p-8 max-w-lg w-full shadow-[0_0_50px_rgba(var(--primary),0.3)] transform scale-100 animate-in fade-in zoom-in duration-300">
            <h2 className="text-2xl font-black text-white mb-4 uppercase tracking-wide">
              Welcome to Synapse
            </h2>
            <p className="text-muted-foreground mb-6 text-sm leading-relaxed">
              Before you begin your technical assessment, please review the critical rules below. Strict adherence is required.
            </p>
            <ul className="space-y-4 text-sm text-white/90 mb-8 bg-white/[0.03] p-6 rounded-xl border border-white/10">
              <li className="flex items-start gap-3"><div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5" /> <strong>Webcam is mandatory.</strong> You must maintain eye contact with the screen.</li>
              <li className="flex items-start gap-3"><div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5" /> <strong>No tab switching.</strong> Leaving the window will trigger a violation.</li>
              <li className="flex items-start gap-3"><div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5" /> <strong>No copy-pasting.</strong> External code is strictly forbidden.</li>
              <li className="flex items-start gap-3"><div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5" /> <strong className="text-red-400">3 violations will instantly terminate the interview.</strong></li>
            </ul>
            <Button 
              onClick={() => setHasStarted(true)} 
              className="w-full h-12 bg-primary hover:bg-primary/90 text-white font-bold rounded-xl shadow-[0_0_20px_rgba(var(--primary),0.3)] transition-all"
            >
              I Understand, Start Interview
            </Button>
          </div>
        </div>
      )}

      {/* Camera Required Modal */}
      {cameraError && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-xl">
          <div className="bg-[#0a0a0a] border border-red-500/30 rounded-2xl p-8 max-w-md w-full shadow-[0_0_50px_rgba(239,68,68,0.3)] text-center">
            <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mb-6 mx-auto border border-red-500/30">
              <VideoOff className="w-8 h-8 text-red-500" />
            </div>
            <h2 className="text-xl font-black text-red-500 mb-2 uppercase tracking-wide">
              Camera Access Required
            </h2>
            <p className="text-muted-foreground text-sm leading-relaxed mb-6">
              This interview requires a functional webcam to proceed. Please allow camera permissions in your browser and refresh the page.
            </p>
            <Button onClick={() => window.location.reload()} className="w-full h-12 bg-red-500 hover:bg-red-600 text-white rounded-xl font-bold">
              Refresh Page
            </Button>
          </div>
        </div>
      )}

    </div>
  );
}
