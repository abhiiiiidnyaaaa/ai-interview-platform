import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CheckCircle } from "lucide-react";

export default function ThankYouPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.15),transparent_50%)]" />
      
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="glass-card max-w-2xl w-full rounded-[2.5rem] p-10 md:p-14 shadow-[0_0_50px_rgba(0,0,0,0.5)] border border-white/10 relative overflow-hidden text-center">
          
          <div className="w-24 h-24 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto text-emerald-400 border border-emerald-500/30 mb-8 shadow-[0_0_30px_rgba(16,185,129,0.3)]">
            <CheckCircle size={48} />
          </div>
          
          <h1 className="text-4xl md:text-5xl font-black text-white drop-shadow-lg leading-tight mb-4">
            Assessment Complete!
          </h1>
          
          <p className="text-xl text-muted-foreground mb-10">
            Thank you for completing your technical interview. Your answers, code, and proctoring metrics have been successfully securely submitted to the hiring team.
          </p>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 mb-10 inline-block text-left">
            <h3 className="text-white font-bold mb-2 text-lg">What happens next?</h3>
            <ul className="space-y-2 text-muted-foreground text-sm">
              <li>1. The HR team will review your AI evaluation metrics.</li>
              <li>2. Your proctoring logs will be verified.</li>
              <li>3. You will be contacted regarding next steps.</li>
            </ul>
          </div>

          <div>
            <Link href="/dashboard">
              <Button size="lg" className="w-full sm:w-auto h-14 px-8 rounded-2xl text-lg font-bold bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-all">
                Return to Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
