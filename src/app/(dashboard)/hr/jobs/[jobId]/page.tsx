"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Briefcase, ArrowLeft, Users, ExternalLink, BrainCircuit, Mail, Kanban, List, Search, MessageSquare, X, Send, Calendar, Clock, Link as LinkIcon, Video, Bot, Loader2 } from "lucide-react";
import { formatDate } from "@/lib/utils";

export default function HRJobDetailsPage({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = use(params);
  const [job, setJob] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');
  const [searchQuery, setSearchQuery] = useState("");

  // Notes state
  const [selectedAppForNotes, setSelectedAppForNotes] = useState<any>(null);
  const [notes, setNotes] = useState<any[]>([]);
  const [newNote, setNewNote] = useState("");
  const [isNotesLoading, setIsNotesLoading] = useState(false);
  const [isNoteSubmitting, setIsNoteSubmitting] = useState(false);

  // Schedule state
  const [selectedAppForSchedule, setSelectedAppForSchedule] = useState<any>(null);
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("");
  const [scheduleLink, setScheduleLink] = useState("");
  const [isScheduling, setIsScheduling] = useState(false);

  // Bulk Selection state
  const [selectedApps, setSelectedApps] = useState<string[]>([]);
  const [showBulkRejectModal, setShowBulkRejectModal] = useState(false);

  // AI Copilot state
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);
  const [copilotInput, setCopilotInput] = useState("");
  const [copilotMessages, setCopilotMessages] = useState<{role: 'user' | 'assistant', text: string}[]>([]);
  const [isCopilotThinking, setIsCopilotThinking] = useState(false);

  // Evaluation & Offer State
  const [appForEvaluation, setAppForEvaluation] = useState<any>(null);
  const [evalScore, setEvalScore] = useState<number>(5);
  const [evalNotes, setEvalNotes] = useState("");
  
  const [appForOffer, setAppForOffer] = useState<any>(null);
  const [offerSalary, setOfferSalary] = useState("");
  const [offerStartDate, setOfferStartDate] = useState("");

  useEffect(() => {
    async function fetchJobDetails() {
      try {
        const res = await fetch(`/api/hr/jobs/${jobId}`);
        const data = await res.json();
        if (res.ok) {
          setJob(data.data);
        }
      } catch (error) {
        console.error("Failed to fetch job details:", error);
      } finally {
        setIsLoading(false);
      }
    }
    fetchJobDetails();
  }, [jobId]);

  if (isLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="animate-spin w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full"></div>
      </div>
    );
  }

  if (!job) {
    return <div className="text-center py-20 text-white">Job not found.</div>;
  }

  const STAGES = [
    { id: "APPLIED", label: "Applied", color: "text-zinc-400 bg-zinc-400/10 border-zinc-500/20" },
    { id: "ASSESSMENT", label: "Assessment", color: "text-blue-400 bg-blue-400/10 border-blue-500/20" },
    { id: "REVIEW", label: "HR Review", color: "text-amber-400 bg-amber-400/10 border-amber-500/20" },
    { id: "INTERVIEWING", label: "Final Interview", color: "text-fuchsia-400 bg-fuchsia-400/10 border-fuchsia-500/20" },
    { id: "OFFERED", label: "Offered", color: "text-emerald-400 bg-emerald-400/10 border-emerald-500/20" },
    { id: "VERIFICATION", label: "Verification", color: "text-cyan-400 bg-cyan-400/10 border-cyan-500/20" },
    { id: "HIRED", label: "Hired", color: "text-teal-400 bg-teal-400/10 border-teal-500/20" },
    { id: "REJECTED", label: "Rejected", color: "text-rose-400 bg-rose-400/10 border-rose-500/20" },
  ];

  const handleDragStart = (e: React.DragEvent, appId: string, atsStage: string) => {
    if (atsStage === "HIRED") {
      e.preventDefault();
      return;
    }
    e.dataTransfer.setData('appId', appId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, stageId: string) => {
    e.preventDefault();
    const appId = e.dataTransfer.getData('appId');
    if (!appId) return;

    const appToMove = job?.applications?.find((a: any) => a.id === appId);
    if (!appToMove || appToMove.atsStage === "HIRED") {
      return; // Cannot move a candidate who is already hired
    }

    if (stageId === "OFFERED" && appToMove.atsStage !== "OFFERED") {
      setAppForOffer(appToMove);
      return; // Wait for modal completion
    }

    if (stageId === "REJECTED" && appToMove.atsStage !== "REJECTED") {
      const emailBody = `Hi ${appToMove.user.name},\n\nThank you for taking the time to interview for the ${job.title} position. After careful consideration, we have decided to move forward with other candidates at this time.\n\nWe wish you the best in your future endeavors.`;
      window.location.href = `mailto:${appToMove.user.email}?subject=Update on your application for ${job.title}&body=${encodeURIComponent(emailBody)}`;
    }

    if (stageId === "VERIFICATION" && appToMove.atsStage !== "VERIFICATION") {
      const emailBody = `Hi ${appToMove.user.name},\n\nWelcome to the final onboarding stage for the ${job.title} position!\n\nAs part of our standard pre-employment verification, please reply to this email with copies of your:\n- Identity Proof (Aadhar/PAN/Passport)\n- Highest Educational Degree\n- Signed Offer Letter\n\nLet us know if you have any questions!`;
      window.location.href = `mailto:${appToMove.user.email}?subject=Document Verification Required - ${job.title}&body=${encodeURIComponent(emailBody)}`;
    }

    // Optimistic UI update
    setJob((prev: any) => ({
      ...prev,
      applications: prev.applications.map((app: any) => 
        app.id === appId ? { ...app, atsStage: stageId } : app
      )
    }));

    try {
      await fetch(`/api/hr/application/${appId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ atsStage: stageId })
      });
    } catch (error) {
      console.error("Failed to update application stage", error);
    }
  };

  const openNotesPanel = async (app: any) => {
    setSelectedAppForNotes(app);
    setIsNotesLoading(true);
    setNotes([]);
    try {
      const res = await fetch(`/api/hr/application/${app.id}/notes`);
      const data = await res.json();
      if (res.ok) setNotes(data.data);
    } catch (e) {
      console.error(e);
    } finally {
      setIsNotesLoading(false);
    }
  };

  const submitNote = async () => {
    if (!newNote.trim() || !selectedAppForNotes) return;
    setIsNoteSubmitting(true);
    try {
      const res = await fetch(`/api/hr/application/${selectedAppForNotes.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newNote })
      });
      const data = await res.json();
      if (res.ok) {
        setNotes((prev) => [data.data, ...prev]);
        setNewNote("");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsNoteSubmitting(false);
    }
  };

  const handleScheduleSubmit = async () => {
    if (!selectedAppForSchedule || !scheduleDate || !scheduleTime || !scheduleLink) return;
    setIsScheduling(true);
    try {
      const dateTime = new Date(`${scheduleDate}T${scheduleTime}`).toISOString();
      const res = await fetch(`/api/hr/application/${selectedAppForSchedule.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          humanInterviewDate: dateTime,
          humanInterviewLink: scheduleLink,
          atsStage: "INTERVIEWING" // Auto-move to interviewing stage
        })
      });
      if (res.ok) {
        // Update local state
        setJob((prev: any) => ({
          ...prev,
          applications: prev.applications.map((app: any) => 
            app.id === selectedAppForSchedule.id 
              ? { ...app, humanInterviewDate: dateTime, humanInterviewLink: scheduleLink, atsStage: "INTERVIEWING" } 
              : app
          )
        }));

        // Ping User via Mailto & WhatsApp
        const emailBody = `Hi ${selectedAppForSchedule.user.name},\n\nWe would like to invite you for a final interview for the ${job.title} position at ${job.organization?.name || "our company"}.\n\nDate & Time: ${new Date(dateTime).toLocaleString()}\nMeeting Link: ${scheduleLink}\n\nPlease let us know if this works for you.`;
        const waText = encodeURIComponent(emailBody);
        
        // Open WhatsApp in new tab
        window.open(`https://wa.me/?text=${waText}`, "_blank");
        // Open Mail client
        window.location.href = `mailto:${selectedAppForSchedule.user.email}?subject=Interview Scheduled - ${job.title}&body=${encodeURIComponent(emailBody)}`;

        setSelectedAppForSchedule(null);
        setScheduleDate("");
        setScheduleTime("");
        setScheduleLink("");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsScheduling(false);
    }
  };

  const submitEvaluation = async () => {
    if (!appForEvaluation) return;
    try {
      await fetch(`/api/hr/application/${appForEvaluation.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: `[FINAL EVALUATION] Score: ${evalScore}/10. Notes: ${evalNotes}` })
      });
      // Move to Offered automatically? Or just leave them in interviewing
      setAppForEvaluation(null);
      setEvalScore(5);
      setEvalNotes("");
    } catch (e) {
      console.error(e);
    }
  };

  const submitOffer = async () => {
    if (!appForOffer || !offerSalary || !offerStartDate) return;
    try {
      await fetch(`/api/hr/application/${appForOffer.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ atsStage: "OFFERED" })
      });
      
      setJob((prev: any) => ({
        ...prev,
        applications: prev.applications.map((app: any) => 
          app.id === appForOffer.id ? { ...app, atsStage: "OFFERED" } : app
        )
      }));

      const emailBody = `Hi ${appForOffer.user.name},\n\nWe are thrilled to formally offer you the position of ${job.title} at ${job.organization?.name || "our company"}.\n\nOffered Salary: ${offerSalary}\nExpected Start Date: ${offerStartDate}\n\nPlease let us know if you accept this offer!`;
      window.location.href = `mailto:${appForOffer.user.email}?subject=Job Offer - ${job.title}&body=${encodeURIComponent(emailBody)}`;
      
      setAppForOffer(null);
      setOfferSalary("");
      setOfferStartDate("");
    } catch (e) {
      console.error(e);
    }
  };

  const toggleSelectApp = (appId: string, atsStage: string) => {
    if (atsStage === "HIRED") return;
    setSelectedApps(prev => 
      prev.includes(appId) ? prev.filter(id => id !== appId) : [...prev, appId]
    );
  };

  const toggleSelectAll = () => {
    const filterValidApps = job?.applications?.filter((app: any) => 
      (app.user.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      app.user.email.toLowerCase().includes(searchQuery.toLowerCase())) &&
      app.atsStage !== "HIRED"
    ) || [];
    
    if (selectedApps.length === filterValidApps.length && filterValidApps.length > 0) {
      setSelectedApps([]);
    } else {
      setSelectedApps(filterValidApps.map((app: any) => app.id));
    }
  };

  const exportCSV = () => {
    if (!job.applications || job.applications.length === 0) return;
    
    const headers = ["Name", "Email", "Stage", "AI Match Score", "Avg Interview Score", "Applied At"];
    const rows = job.applications.map((app: any) => {
      const completedInterviews = app.interviews?.filter((i: any) => i.status === "COMPLETED" && i.maxScore) || [];
      let score = "Pending";
      if (completedInterviews.length > 0) {
        const sumTotal = completedInterviews.reduce((acc: number, i: any) => acc + (i.totalScore || 0), 0);
        const sumMax = completedInterviews.reduce((acc: number, i: any) => acc + i.maxScore, 0);
        if (sumMax > 0) score = `${Math.round((sumTotal / sumMax) * 100)}%`;
      }
      return [
        `"${app.user.name}"`,
        `"${app.user.email}"`,
        app.atsStage,
        app.resumeMatchScore ? `${app.resumeMatchScore}%` : "N/A",
        score,
        new Date(app.createdAt).toLocaleDateString()
      ].join(",");
    });
    
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${job.title.replace(/\\s+/g, '_')}_Candidates.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const lines = text.split('\\n');
      const emails = [];
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        const columns = line.split(',');
        const emailCol = columns.find(c => c.includes('@'))?.replace(/["']/g, '');
        if (emailCol) emails.push(emailCol);
      }
      
      if (emails.length > 0) {
        const inviteLink = `${window.location.origin}/invite/${job.id}`;
        const emailBody = `Hi,\n\nYou have been invited to apply and interview for the ${job.title} position at ${job.organization?.name || "our company"}.\n\nPlease click the link below to start your AI Assessment:\n${inviteLink}\n\nBest regards,\nHR Team`;
        window.location.href = `mailto:?bcc=${emails.join(',')}&subject=Interview Invitation - ${job.title}&body=${encodeURIComponent(emailBody)}`;
      } else {
        alert("No valid emails found in the CSV. Please ensure there is a column with email addresses.");
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // reset
  };

  const handleMassEmail = () => {
    if (selectedApps.length === 0) return;
    
    // Get emails of selected candidates
    const selectedEmails = job.applications
      .filter((app: any) => selectedApps.includes(app.id))
      .map((app: any) => app.user.email)
      .join(',');

    // Open mailto link with BCC
    window.location.href = `mailto:?bcc=${selectedEmails}&subject=Update on your application for ${job.title} at ${job.organization?.name || 'our company'}`;
  };

  const handleBulkReject = () => {
    if (selectedApps.length === 0) return;
    setShowBulkRejectModal(true);
  };

  const confirmBulkReject = async () => {
    try {
      // Send parallel requests for all selected
      await Promise.all(selectedApps.map(appId => 
        fetch(`/api/hr/application/${appId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ atsStage: "REJECTED" })
        })
      ));

      // Optimistic UI Update
      setJob((prev: any) => ({
        ...prev,
        applications: prev.applications.map((app: any) => 
          selectedApps.includes(app.id) ? { ...app, atsStage: "REJECTED" } : app
        )
      }));
      setSelectedApps([]); // Clear selection
      setShowBulkRejectModal(false);
    } catch (e) {
      console.error("Bulk reject failed", e);
    }
  };

  const handleCopilotSubmit = async () => {
    if (!copilotInput.trim() || isCopilotThinking) return;
    
    const userMessage = copilotInput.trim();
    setCopilotInput("");
    setCopilotMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setIsCopilotThinking(true);

    try {
      const res = await fetch("/api/hr/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: userMessage, jobId })
      });
      const data = await res.json();
      
      if (res.ok) {
        setCopilotMessages(prev => [...prev, { role: 'assistant', text: data.text }]);
      } else {
        setCopilotMessages(prev => [...prev, { role: 'assistant', text: "Sorry, I ran into an error connecting to the database." }]);
      }
    } catch (error) {
      setCopilotMessages(prev => [...prev, { role: 'assistant', text: "Network error occurred." }]);
    } finally {
      setIsCopilotThinking(false);
    }
  };

  return (
    <div className="space-y-8 pb-32 h-full flex flex-col relative overflow-hidden">
      {/* Header */}
      <div>
        <Link href="/hr/dashboard">
          <Button variant="ghost" className="mb-4 text-muted-foreground hover:text-white px-0 hover:bg-transparent">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
          </Button>
        </Link>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 mb-4 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-sm font-semibold">
              <Briefcase size={16} /> Campaign Analytics
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-tight">
              {job.title}
            </h1>
            <div className="flex gap-3 mt-4 text-sm font-mono text-muted-foreground">
              <span className="capitalize">{job.rounds?.length || 1} Assessment Rounds</span>
            </div>
          </div>
          <div className="flex gap-4 items-center">
            <div className="glass-card rounded-xl border border-white/10 flex overflow-hidden p-1">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setViewMode('board')} 
                className={`${viewMode === 'board' ? 'bg-primary/20 text-primary' : 'text-muted-foreground hover:text-white hover:bg-white/5'} rounded-lg px-3`}
              >
                <Kanban size={16} className="mr-2" /> Board
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setViewMode('list')} 
                className={`${viewMode === 'list' ? 'bg-primary/20 text-primary' : 'text-muted-foreground hover:text-white hover:bg-white/5'} rounded-lg px-3`}
              >
                <List size={16} className="mr-2" /> List
              </Button>
            </div>
            <div className="glass-card rounded-2xl p-4 px-6 border border-white/10 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-primary">
                <Users size={24} />
              </div>
              <div>
                <p className="text-sm font-bold text-muted-foreground uppercase tracking-wider">Candidates</p>
                <p className="text-3xl font-black text-white">{job.applications?.length || 0}</p>
              </div>
            </div>
          </div>
        </div>
        
        {/* Search Bar & Actions */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
            <input 
              type="text" 
              placeholder="Search candidates by name or email..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-2xl pl-11 pr-4 py-3 text-white focus:outline-none focus:border-primary transition-colors"
            />
          </div>
          <div className="flex gap-3">
            <div>
              <input 
                type="file" 
                accept=".csv" 
                id="csv-upload" 
                className="hidden" 
                onChange={handleImportCSV} 
              />
              <label htmlFor="csv-upload">
                <Button variant="outline" size="sm" className="h-10 border-white/10 hover:bg-white/5 cursor-pointer" asChild>
                  <span>
                    <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                    Import & Invite
                  </span>
                </Button>
              </label>
            </div>
            <Button variant="outline" size="sm" onClick={exportCSV} className="h-10 border-white/10 hover:bg-white/5">
              <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
              Export CSV
            </Button>
          </div>
        </div>
      </div>

      {viewMode === 'board' ? (
        <div className="flex-1 overflow-x-auto pb-8 pt-4">
          <div className="flex gap-6 min-w-max h-full items-start px-1">
            {STAGES.map(stage => {
              const columnApps = job.applications
                ?.filter((app: any) => app.atsStage === stage.id)
                ?.filter((app: any) => 
                  app.user.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                  app.user.email.toLowerCase().includes(searchQuery.toLowerCase())
                ) || [];
              
              return (
                <div 
                  key={stage.id} 
                  className="w-[320px] shrink-0 flex flex-col bg-black/20 rounded-3xl border border-white/5 overflow-hidden h-full max-h-[70vh]"
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, stage.id)}
                >
                  <div className="p-4 border-b border-white/5 bg-black/40 flex items-center justify-between sticky top-0 z-10">
                    <div className={`px-3 py-1 rounded-full border text-xs font-bold tracking-wider uppercase ${stage.color}`}>
                      {stage.label}
                    </div>
                    <div className="text-muted-foreground text-sm font-bold bg-white/5 w-7 h-7 flex items-center justify-center rounded-full">
                      {columnApps.length}
                    </div>
                  </div>
                  
                  <div className="p-4 flex-1 overflow-y-auto space-y-4 custom-scrollbar">
                    {columnApps.length === 0 ? (
                      <div className="h-24 border-2 border-dashed border-white/5 rounded-xl flex items-center justify-center text-muted-foreground/50 text-sm font-medium">
                        Drop here
                      </div>
                    ) : (
                      columnApps.map((app: any) => {
                        // Calculate actual average score across all completed interviews
                        const completedInterviews = app.interviews?.filter((i: any) => i.status === "COMPLETED" && i.maxScore) || [];
                        let score = null;
                        
                        if (completedInterviews.length > 0) {
                          const sumTotal = completedInterviews.reduce((acc: number, i: any) => acc + (i.totalScore || 0), 0);
                          const sumMax = completedInterviews.reduce((acc: number, i: any) => acc + i.maxScore, 0);
                          if (sumMax > 0) score = Math.round((sumTotal / sumMax) * 100);
                        }

                        // Use latest trust score
                        const latestInterview = app.interviews?.[0];
                        const trust = latestInterview?.trustScore ?? 100;
                        
                        return (
                          <div 
                            key={app.id} 
                            draggable={app.atsStage !== "HIRED"}
                            onDragStart={(e) => handleDragStart(e, app.id, app.atsStage)}
                            className="glass-card rounded-2xl p-4 border border-white/10 hover:border-primary/50 cursor-grab active:cursor-grabbing transition-all hover:-translate-y-1 hover:shadow-[0_10px_20px_rgba(0,0,0,0.5)] group bg-[#111] relative overflow-hidden"
                          >
                            <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-primary/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                            
                            <div className="flex justify-between items-start mb-3">
                              <div>
                                <h4 className="font-bold text-white leading-tight">{app.user.name}</h4>
                                <p className="text-xs text-muted-foreground truncate max-w-[180px]">{app.user.email}</p>
                              </div>
                              <div className="text-[10px] font-mono text-muted-foreground/60">
                                {formatDate(app.createdAt).split(",")[0]}
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2 mb-3 bg-black/40 rounded-xl p-2 border border-white/5">
                              <div className="flex flex-col">
                                <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider mb-1">Pipeline</span>
                                <span className="text-sm font-semibold text-primary">Round {Math.min(app.currentStep, job.rounds.length)}/{job.rounds.length}</span>
                              </div>
                              <div className="flex flex-col border-l border-white/5 pl-2">
                                <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider mb-1">Avg Score</span>
                                {score !== null ? (
                                  <span className={`text-sm font-black ${score >= 80 ? "text-emerald-400" : score >= 60 ? "text-amber-400" : "text-destructive"}`}>
                                    {score}% {trust < 70 && "🚩"}
                                  </span>
                                ) : (
                                  <span className="text-sm font-semibold text-muted-foreground">Pending</span>
                                )}
                              </div>
                            </div>

                            {(app.resumeMatchScore || app.githubUsername || app.aiDossier) && (
                              <div className="mb-4 bg-primary/5 rounded-xl p-3 border border-primary/10">
                                <div className="flex items-center justify-between mb-2">
                                  <span className="text-xs font-bold text-white/80 flex items-center gap-1">
                                    <BrainCircuit size={12} className="text-primary" /> AI Dossier
                                  </span>
                                  {app.resumeMatchScore && (
                                    <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 text-[9px] px-1.5 py-0">
                                      {app.resumeMatchScore}% Match
                                    </Badge>
                                  )}
                                </div>
                                {app.githubUsername && (
                                  <div className="text-[10px] text-muted-foreground mb-1">
                                    <span className="font-bold">GitHub:</span> github.com/{app.githubUsername}
                                  </div>
                                )}
                                {app.aiDossier && (
                                  <div className="text-[10px] text-muted-foreground/80 line-clamp-2 leading-relaxed">
                                    {app.aiDossier.substring(0, 150)}...
                                  </div>
                                )}
                              </div>
                            )}

                            <div className="space-y-2">
                              {app.interviews
                                .filter((int: any) => int.status === "COMPLETED")
                                .sort((a: any, b: any) => (a.jobRound?.stepNumber || 0) - (b.jobRound?.stepNumber || 0))
                                .map((interview: any) => (
                                <Link key={interview.id} href={`/results/${interview.id}`} className="block">
                                  <Button variant="secondary" size="sm" className="w-full bg-white/5 hover:bg-white/10 text-white rounded-lg h-8 text-xs flex justify-between px-3">
                                    <span>Round {interview.jobRound?.stepNumber}: {interview.jobRound?.name || 'Evaluation'}</span>
                                    <ExternalLink size={12} className="opacity-50" />
                                  </Button>
                                </Link>
                              ))}
                            </div>
                            <div className="mt-2 flex gap-2">
                              <Button variant="secondary" size="sm" onClick={() => openNotesPanel(app)} className="flex-1 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-lg h-8 text-xs">
                                <MessageSquare size={12} className="mr-2" /> Notes
                              </Button>
                              {app.atsStage === "INTERVIEWING" && (
                                <Button variant="secondary" size="sm" onClick={() => setAppForEvaluation(app)} className="flex-1 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 border border-blue-500/20 rounded-lg h-8 text-xs">
                                  <MessageSquare size={12} className="mr-2" /> Evaluate
                                </Button>
                              )}
                              {app.atsStage === "REVIEW" && (
                                <Button variant="secondary" size="sm" onClick={() => setSelectedAppForSchedule(app)} className="flex-1 bg-fuchsia-500/20 hover:bg-fuchsia-500/30 text-fuchsia-400 border border-fuchsia-500/20 rounded-lg h-8 text-xs">
                                  <Video size={12} className="mr-2" /> Schedule
                                </Button>
                              )}
                              {(app.atsStage === 'OFFERED' || app.atsStage === 'HIRED') && (
                                <a href={`mailto:${app.user.email}?subject=Next Steps for ${job.title} at ${job.organization?.name}`} className="flex-1">
                                  <Button variant="secondary" size="sm" className="w-full bg-primary/20 hover:bg-primary/30 text-primary border border-primary/20 rounded-lg h-8 text-xs">
                                    <Mail size={12} className="mr-2" /> Contact
                                  </Button>
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="glass-card rounded-2xl border border-white/10 overflow-hidden relative">
          <div className="overflow-x-auto pb-4">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-white/5 border-b border-white/10 text-muted-foreground">
                <tr>
                  <th className="px-4 py-4 w-10 text-center">
                    <input 
                      type="checkbox" 
                      className="w-4 h-4 rounded bg-black/40 border-white/20 accent-primary cursor-pointer"
                      checked={
                        job.applications?.filter((a: any) => a.atsStage !== "HIRED").length > 0 && 
                        job.applications.filter((a: any) => (a.user.name.toLowerCase().includes(searchQuery.toLowerCase()) && a.atsStage !== "HIRED")).length > 0 &&
                        selectedApps.length === job.applications.filter((a: any) => (a.user.name.toLowerCase().includes(searchQuery.toLowerCase()) && a.atsStage !== "HIRED")).length
                      }
                      onChange={toggleSelectAll}
                    />
                  </th>
                  <th className="px-6 py-4 font-bold tracking-wider uppercase text-[10px]">Candidate Name</th>
                  <th className="px-6 py-4 font-bold tracking-wider uppercase text-[10px]">Current Stage</th>
                  <th className="px-6 py-4 font-bold tracking-wider uppercase text-[10px]">AI Match Score</th>
                  <th className="px-6 py-4 font-bold tracking-wider uppercase text-[10px]">Avg Interview Score</th>
                  <th className="px-6 py-4 font-bold tracking-wider uppercase text-[10px]">Pipeline Progress</th>
                  <th className="px-6 py-4 font-bold tracking-wider uppercase text-[10px] text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {job.applications
                  ?.filter((app: any) => 
                    app.user.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                    app.user.email.toLowerCase().includes(searchQuery.toLowerCase())
                  )
                  .sort((a: any, b: any) => (b.resumeMatchScore || 0) - (a.resumeMatchScore || 0))
                  .map((app: any) => {
                    // Calculate actual average score across all completed interviews
                    const completedInterviews = app.interviews?.filter((i: any) => i.status === "COMPLETED" && i.maxScore) || [];
                    let score = null;
                    if (completedInterviews.length > 0) {
                      const sumTotal = completedInterviews.reduce((acc: number, i: any) => acc + (i.totalScore || 0), 0);
                      const sumMax = completedInterviews.reduce((acc: number, i: any) => acc + i.maxScore, 0);
                      if (sumMax > 0) score = Math.round((sumTotal / sumMax) * 100);
                    }

                    const stageConfig = STAGES.find(s => s.id === app.atsStage);
                    const isSelected = selectedApps.includes(app.id);
                    
                    return (
                      <tr key={app.id} className={`hover:bg-white/[0.02] transition-colors ${isSelected ? 'bg-primary/5' : ''}`}>
                        <td className="px-4 py-4 text-center">
                          <input 
                            type="checkbox" 
                            className="w-4 h-4 rounded bg-black/40 border-white/20 accent-primary cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                            checked={isSelected}
                            disabled={app.atsStage === "HIRED"}
                            onChange={() => toggleSelectApp(app.id, app.atsStage)}
                          />
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-bold text-white">{app.user.name}</div>
                          <div className="text-xs text-muted-foreground">{app.user.email}</div>
                        </td>
                        <td className="px-6 py-4">
                          {stageConfig && (
                            <Badge variant="outline" className={`${stageConfig.color} px-2 py-0.5 text-[10px] font-bold uppercase`}>
                              {stageConfig.label}
                            </Badge>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          {app.resumeMatchScore ? (
                            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 text-[10px] font-bold px-2 py-0.5">
                              {app.resumeMatchScore}% Match
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground text-xs italic">N/A</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          {score !== null ? (
                            <span className={`font-black ${score >= 80 ? "text-emerald-400" : score >= 60 ? "text-amber-400" : "text-destructive"}`}>
                              {score}%
                            </span>
                          ) : (
                            <span className="text-muted-foreground text-xs">Pending</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-white">Round {Math.min(app.currentStep, job.rounds.length)}/{job.rounds.length}</span>
                            <div className="w-24 h-1.5 bg-white/10 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-primary" 
                                style={{ width: `${(Math.min(app.currentStep, job.rounds.length) / job.rounds.length) * 100}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                            <div className="flex gap-2 justify-end">
                              <Button variant="secondary" size="sm" onClick={() => openNotesPanel(app)} className="bg-white/5 hover:bg-white/10 text-white h-7 text-[10px] px-2 rounded-md">
                                <MessageSquare size={10} className="mr-1" /> Notes
                              </Button>
                              {app.atsStage === "INTERVIEWING" && (
                                <a onClick={(e) => e.stopPropagation()}>
                                  <Button variant="secondary" size="sm" onClick={() => setAppForEvaluation(app)} className="bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 h-7 text-[10px] px-2 rounded-md">
                                    <MessageSquare size={10} className="mr-1" /> Evaluate
                                  </Button>
                                </a>
                              )}
                              {app.atsStage === "REVIEW" && (
                                <a onClick={(e) => e.stopPropagation()}>
                                  <Button variant="secondary" size="sm" onClick={() => setSelectedAppForSchedule(app)} className="bg-fuchsia-500/20 hover:bg-fuchsia-500/30 text-fuchsia-400 h-7 text-[10px] px-2 rounded-md">
                                    <Video size={10} className="mr-1" /> Schedule
                                  </Button>
                                </a>
                              )}
                              {app.interviews
                              .filter((int: any) => int.status === "COMPLETED")
                              .sort((a: any, b: any) => (a.jobRound?.stepNumber || 0) - (b.jobRound?.stepNumber || 0))
                              .map((interview: any) => (
                              <Link key={interview.id} href={`/results/${interview.id}`}>
                                <Button variant="secondary" size="sm" className="bg-white/5 hover:bg-white/10 text-white h-7 text-[10px] px-2 rounded-md">
                                  R{interview.jobRound?.stepNumber} <ExternalLink size={10} className="ml-1 opacity-50" />
                                </Button>
                              </Link>
                            ))}
                            {(app.atsStage === 'OFFERED' || app.atsStage === 'HIRED') && (
                              <a href={`mailto:${app.user.email}?subject=Next Steps for ${job.title} at ${job.organization?.name || 'our company'}`}>
                                <Button variant="secondary" size="sm" className="bg-primary/20 hover:bg-primary/30 text-primary h-7 text-[10px] px-2 rounded-md">
                                  <Mail size={10} className="mr-1" /> Contact
                                </Button>
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
            
            {(!job.applications || job.applications.length === 0) && (
              <div className="py-12 text-center text-muted-foreground text-sm">
                No candidates found.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bulk Action Floating Bar */}
      {selectedApps.length > 0 && viewMode === 'list' && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-40 animate-in slide-in-from-bottom-10 fade-in duration-300">
          <div className="bg-[#1a1a1a]/95 backdrop-blur-xl border border-white/10 shadow-[0_0_40px_rgba(0,0,0,0.5)] rounded-full px-6 py-3 flex items-center gap-6">
            <div className="flex items-center gap-3 border-r border-white/10 pr-6">
              <div className="w-6 h-6 rounded bg-primary/20 text-primary flex items-center justify-center text-xs font-bold">
                {selectedApps.length}
              </div>
              <span className="text-sm font-semibold text-white">Candidates Selected</span>
            </div>
            
            <div className="flex items-center gap-3">
              <Button onClick={handleMassEmail} size="sm" className="bg-blue-600 hover:bg-blue-500 text-white rounded-full px-5 h-9 font-bold">
                <Mail size={14} className="mr-2" /> Mass Email
              </Button>
              <Button onClick={handleBulkReject} variant="destructive" size="sm" className="bg-rose-500/20 text-rose-400 hover:bg-rose-500 hover:text-white rounded-full px-5 h-9 font-bold">
                <X size={14} className="mr-2" /> Bulk Reject
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Internal HR Notes Side Panel */}
      {selectedAppForNotes && (
        <div className="absolute inset-y-0 right-0 w-full md:w-[400px] bg-[#111]/95 backdrop-blur-2xl border-l border-white/10 shadow-2xl z-50 flex flex-col translate-x-0 transition-transform duration-300">
          <div className="p-4 border-b border-white/10 flex items-center justify-between bg-black/40">
            <div>
              <h3 className="font-bold text-white flex items-center gap-2">
                <MessageSquare size={16} className="text-primary" /> Internal Notes
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">For {selectedAppForNotes.user.name}</p>
            </div>
            <Button variant="ghost" size="icon" onClick={() => setSelectedAppForNotes(null)} className="rounded-full hover:bg-white/10">
              <X size={18} />
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
            {isNotesLoading ? (
              <div className="flex justify-center py-10">
                <div className="animate-spin w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full"></div>
              </div>
            ) : notes.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground text-sm">
                <MessageSquare size={32} className="mx-auto mb-3 opacity-20" />
                No notes yet. Start the conversation!
              </div>
            ) : (
              notes.map((note) => (
                <div key={note.id} className="bg-white/5 border border-white/10 rounded-xl p-3 shadow-md">
                  <div className="flex justify-between items-start mb-2">
                    <div className="font-bold text-xs text-white flex items-center gap-2">
                      <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center text-[10px] text-primary">
                        {note.author.name.charAt(0)}
                      </div>
                      {note.author.name}
                    </div>
                    <span className="text-[10px] text-muted-foreground">{new Date(note.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="text-sm text-white/80 whitespace-pre-wrap">{note.content}</p>
                </div>
              ))
            )}
          </div>

          <div className="p-4 border-t border-white/10 bg-black/40">
            <div className="relative">
              <textarea
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Mention @TechLead or leave a note..."
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 pr-12 text-sm text-white focus:outline-none focus:border-primary resize-none custom-scrollbar min-h-[80px]"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    submitNote();
                  }
                }}
              />
              <Button 
                onClick={submitNote}
                disabled={isNoteSubmitting || !newNote.trim()}
                size="icon" 
                className="absolute bottom-3 right-3 rounded-lg w-8 h-8 bg-primary hover:bg-primary/90 text-white"
              >
                {isNoteSubmitting ? (
                  <div className="animate-spin w-4 h-4 border-2 border-white/20 border-t-white rounded-full"></div>
                ) : (
                  <Send size={14} />
                )}
              </Button>
            </div>
            <p className="text-[10px] text-muted-foreground mt-2">Press <kbd className="bg-white/10 px-1 rounded">Enter</kbd> to send, <kbd className="bg-white/10 px-1 rounded">Shift + Enter</kbd> for new line.</p>
          </div>
        </div>
      )}

      {/* Human Interview Scheduling Modal */}
      {selectedAppForSchedule && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[#111] border border-white/10 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl relative">
            <div className="p-6 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-fuchsia-500/20 flex items-center justify-center text-fuchsia-400">
                  <Video size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-white">Schedule Human Interview</h3>
                  <p className="text-xs text-muted-foreground">For {selectedAppForSchedule.user.name}</p>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setSelectedAppForSchedule(null)} className="rounded-full hover:bg-white/10">
                <X size={18} />
              </Button>
            </div>
            
            <div className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                    <Calendar size={12} /> Date
                  </label>
                  <input 
                    type="date"
                    value={scheduleDate}
                    onChange={(e) => setScheduleDate(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-fuchsia-500 transition-colors"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                    <Clock size={12} /> Time
                  </label>
                  <input 
                    type="time"
                    value={scheduleTime}
                    onChange={(e) => setScheduleTime(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-fuchsia-500 transition-colors"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                    <LinkIcon size={12} /> Meeting Link (Google Meet / Zoom)
                  </label>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-6 text-[10px] bg-primary/10 text-primary hover:bg-primary/20 px-2 rounded font-bold"
                    onClick={() => {
                      const randomId = Math.random().toString(36).substring(2, 12);
                      const formatted = `${randomId.slice(0,3)}-${randomId.slice(3,7)}-${randomId.slice(7)}`;
                      setScheduleLink(`https://meet.google.com/${formatted}`);
                    }}
                  >
                    Auto-Generate Link
                  </Button>
                </div>
                <input 
                  type="url"
                  placeholder="https://meet.google.com/..."
                  value={scheduleLink}
                  onChange={(e) => setScheduleLink(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-fuchsia-500 transition-colors"
                />
              </div>
            </div>

            <div className="p-4 border-t border-white/10 bg-black/40 flex justify-end gap-3">
              <Button variant="ghost" onClick={() => setSelectedAppForSchedule(null)} className="text-white hover:bg-white/10">
                Cancel
              </Button>
              <Button 
                onClick={handleScheduleSubmit} 
                disabled={isScheduling || !scheduleDate || !scheduleTime || !scheduleLink}
                className="bg-fuchsia-600 hover:bg-fuchsia-500 text-white font-bold"
              >
                {isScheduling ? "Sending..." : "Send Invite & Schedule"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* AI Copilot Chat Toggle */}
      <Button
        onClick={() => setIsCopilotOpen(!isCopilotOpen)}
        className={`fixed bottom-8 right-8 w-14 h-14 rounded-full shadow-[0_0_30px_rgba(59,130,246,0.3)] hover:shadow-[0_0_40px_rgba(59,130,246,0.5)] z-50 flex items-center justify-center transition-transform ${isCopilotOpen ? 'bg-white/10 text-white rotate-90 scale-90' : 'bg-primary text-white hover:scale-110'}`}
      >
        {isCopilotOpen ? <X size={24} /> : <Bot size={28} />}
      </Button>

      {/* AI Copilot Chat Window */}
      {isCopilotOpen && (
        <div className="fixed bottom-24 right-8 w-[380px] h-[500px] bg-[#111]/95 backdrop-blur-2xl border border-white/10 shadow-2xl rounded-2xl z-50 flex flex-col animate-in slide-in-from-bottom-10 fade-in duration-300 overflow-hidden">
          <div className="p-4 border-b border-white/10 bg-primary/10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary">
              <Bot size={20} />
            </div>
            <div>
              <h3 className="font-bold text-white text-sm">AI Database Assistant</h3>
              <p className="text-[10px] text-primary">Connected to MCP Server</p>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar flex flex-col">
            <div className="bg-white/5 border border-white/10 rounded-2xl rounded-tl-sm p-3 max-w-[85%] self-start">
              <p className="text-sm text-white/90">Hello! I am your AI Copilot. I can directly query the candidate database. Ask me to find candidates by score, stage, or name!</p>
            </div>
            
            {copilotMessages.map((msg, i) => (
              <div key={i} className={`rounded-2xl p-3 max-w-[85%] text-sm ${msg.role === 'user' ? 'bg-primary text-white rounded-tr-sm self-end' : 'bg-white/5 border border-white/10 text-white/90 rounded-tl-sm self-start whitespace-pre-wrap'}`}>
                {msg.text}
              </div>
            ))}
            
            {isCopilotThinking && (
              <div className="bg-white/5 border border-white/10 rounded-2xl rounded-tl-sm p-3 max-w-[85%] self-start flex items-center gap-2 text-muted-foreground text-sm">
                <Loader2 size={14} className="animate-spin text-primary" /> Searching...
              </div>
            )}
          </div>

          <div className="p-3 border-t border-white/10 bg-black/40">
            <div className="relative">
              <input 
                type="text"
                value={copilotInput}
                onChange={(e) => setCopilotInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCopilotSubmit()}
                placeholder="e.g. Show top 3 candidates in HR Review"
                className="w-full bg-white/5 border border-white/10 rounded-full py-2.5 pl-4 pr-12 text-sm text-white focus:outline-none focus:border-primary"
              />
              <Button 
                onClick={handleCopilotSubmit}
                disabled={isCopilotThinking || !copilotInput.trim()}
                size="icon" 
                className="absolute right-1 top-1 bottom-1 h-auto w-8 rounded-full bg-primary hover:bg-primary/90 text-white"
              >
                <Send size={12} />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Reject Modal */}
      {showBulkRejectModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="glass-card border border-white/10 shadow-2xl rounded-3xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8">
              <div className="w-16 h-16 bg-rose-500/20 text-rose-400 rounded-2xl flex items-center justify-center mb-6 border border-rose-500/30 shadow-[0_0_20px_rgba(244,63,94,0.3)]">
                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h2 className="text-2xl font-black text-white mb-2">Confirm Mass Rejection</h2>
              <p className="text-muted-foreground leading-relaxed mb-8">
                Are you sure you want to permanently reject <strong className="text-white">{selectedApps.length} candidate{selectedApps.length > 1 ? 's' : ''}</strong>? This will immediately move them to the Rejected stage. This action cannot be undone.
              </p>
              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => setShowBulkRejectModal(false)} className="border-white/10 text-white hover:bg-white/5">
                  Cancel
                </Button>
                <Button variant="destructive" onClick={confirmBulkReject} className="bg-rose-600 hover:bg-rose-500 text-white font-bold px-6 shadow-[0_0_15px_rgba(244,63,94,0.4)]">
                  Yes, Reject {selectedApps.length} Candidates
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Final Evaluation Modal */}
      {appForEvaluation && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="glass-card border border-white/10 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-white/10 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-white text-xl">Final Evaluation</h3>
                <p className="text-sm text-muted-foreground">Rate the human interview for {appForEvaluation.user.name}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setAppForEvaluation(null)} className="rounded-full hover:bg-white/10">
                <X size={18} />
              </Button>
            </div>
            <div className="p-6 space-y-6">
              <div className="space-y-3">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex justify-between">
                  <span>Score (1-10)</span>
                  <span className="text-primary">{evalScore}/10</span>
                </label>
                <input 
                  type="range" min="1" max="10" 
                  value={evalScore} onChange={(e) => setEvalScore(parseInt(e.target.value))}
                  className="w-full accent-primary"
                />
              </div>
              <div className="space-y-3">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Final Remarks</label>
                <textarea 
                  value={evalNotes} onChange={(e) => setEvalNotes(e.target.value)}
                  placeholder="How did the interview go? Culture fit?"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-primary h-24 resize-none"
                />
              </div>
              <Button onClick={submitEvaluation} className="w-full font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-xl py-6">
                Submit Evaluation & Save Note
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Offer Dispatch Modal */}
      {appForOffer && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="glass-card border border-emerald-500/20 rounded-3xl w-full max-w-md overflow-hidden shadow-[0_0_50px_rgba(16,185,129,0.15)] animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-white/10 flex items-center gap-4 bg-emerald-500/5">
              <div className="w-12 h-12 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <div>
                <h3 className="font-bold text-white text-xl">Extend Offer</h3>
                <p className="text-sm text-emerald-400">Dispatch an offer to {appForOffer.user.name}</p>
              </div>
            </div>
            <div className="p-6 space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Salary Offer</label>
                <input 
                  type="text" placeholder="e.g. ₹12,00,000 / year"
                  value={offerSalary} onChange={(e) => setOfferSalary(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500 transition-colors"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Expected Start Date</label>
                <input 
                  type="date"
                  value={offerStartDate} onChange={(e) => setOfferStartDate(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500 transition-colors"
                />
              </div>
              <div className="flex gap-3 pt-4">
                <Button variant="outline" onClick={() => setAppForOffer(null)} className="flex-1 border-white/10 text-white">Cancel</Button>
                <Button onClick={submitOffer} className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                  Dispatch Offer
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
