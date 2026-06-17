"use client";

import { useState } from "react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { AppProvider } from "@/components/providers/app-provider";
import { Send, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

export default function SupportPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !message) return;
    
    setStatus("loading");
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, message }),
      });
      
      if (res.ok) {
        setStatus("success");
        setEmail("");
        setMessage("");
      } else {
        setStatus("error");
      }
    } catch (error) {
      setStatus("error");
    }
  }

  return (
    <AppProvider>
      <Header sidebarWidth={0} />
      <main className="min-h-screen pt-[var(--header-height)]">
        <div className="mx-auto max-w-[600px] p-6 sm:p-10 lg:p-12">
          <div className="rounded-xl border border-white/5 bg-panel/50 p-8 shadow-lg">
            <h1 className="text-3xl font-black text-white mb-2 tracking-tight">Live Support</h1>
            <p className="text-muted mb-8 text-sm">Send us a message and our support team will get back to you via email shortly. For direct contact, email us at <span className="text-white font-semibold">bluebagcasino@proton.me</span></p>

            {status === "success" ? (
              <div className="rounded-lg bg-brand/10 border border-brand/20 p-6 flex flex-col items-center text-center">
                <CheckCircle2 className="w-12 h-12 text-brand mb-3" />
                <h3 className="text-white font-bold text-lg mb-1">Message Sent!</h3>
                <p className="text-muted text-sm">We have received your message and will respond to {email} as soon as possible.</p>
                <button 
                  onClick={() => setStatus("idle")}
                  className="mt-6 text-brand text-sm font-semibold hover:underline"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                {status === "error" && (
                  <div className="rounded-md bg-red-500/10 border border-red-500/20 p-3 flex items-center gap-2 text-red-400 text-sm font-semibold">
                    <AlertCircle className="w-4 h-4" />
                    Failed to send message. Please try again.
                  </div>
                )}
                
                <div className="space-y-1.5">
                  <label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-muted">Email Address</label>
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-md border border-white/10 bg-[#071824] px-4 py-2.5 text-sm text-white placeholder:text-muted/50 focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand transition"
                    placeholder="you@example.com"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="message" className="text-xs font-bold uppercase tracking-wider text-muted">Message</label>
                  <textarea
                    id="message"
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={5}
                    className="w-full rounded-md border border-white/10 bg-[#071824] px-4 py-2.5 text-sm text-white placeholder:text-muted/50 focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand transition resize-none"
                    placeholder="How can we help you today?"
                  />
                </div>

                <button
                  type="submit"
                  disabled={status === "loading" || !email || !message}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-md bg-brand px-4 py-3 text-sm font-extrabold text-[#071824] shadow-brand transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none"
                >
                  {status === "loading" ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      <Send className="w-4 h-4" /> Send Message
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
        <Footer />
      </main>
    </AppProvider>
  );
}
