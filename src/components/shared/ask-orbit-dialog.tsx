"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Send, Sparkles, RotateCcw, Bot, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useOrbit } from "@/providers/orbit-provider";
import { streamChatReply } from "@/lib/orbit-client";
import type { ChatMessage } from "@/lib/ai/types";

const SUGGESTIONS = [
  "What does the finance department do?",
  "Which workflow should be automated first?",
  "How much money can we save?",
  "Explain our onboarding process.",
];

function buildGreeting(companyName: string | undefined): string {
  if (!companyName) {
    return `Hi — I'm Orbit. Upload your business documents and I'll analyze them. Then I can answer questions about your departments, workflows, and savings — with sources, never guesses.`;
  }
  return `Hi — I'm Orbit. I've analyzed ${companyName}'s documents and I can answer questions about your departments, workflows, savings, and more — every answer cites its source.`;
}

function ThinkingDots() {
  return (
    <span className="inline-flex items-center gap-1 px-1">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="size-1.5 rounded-full bg-primary"
          animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
        />
      ))}
    </span>
  );
}

export function AskOrbitDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { analysis } = useOrbit();
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", content: buildGreeting(analysis?.business?.name) },
  ]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, streaming]);

  // Refresh the greeting when an analysis lands — but only if the user
  // hasn't started a conversation yet (don't clobber an active thread).
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0]!.role === "assistant") {
        return [{ role: "assistant", content: buildGreeting(analysis?.business?.name) }];
      }
      return prev;
    });
  }, [analysis]);

  const send = async (text?: string) => {
    const question = (text ?? input).trim();
    if (!question || streaming) return;
    setInput("");
    const next: ChatMessage[] = [...messages, { role: "user", content: question }];
    setMessages([...next, { role: "assistant", content: "" }]);
    setStreaming(true);
    try {
      await streamChatReply(next, analysis, (chunk) => {
        setMessages((prev) => {
          const copy = [...prev];
          const last = copy[copy.length - 1]!;
          copy[copy.length - 1] = { ...last, content: last.content + chunk };
          return copy;
        });
      });
    } catch {
      setMessages((prev) => {
        const copy = [...prev];
        copy[copy.length - 1] = { role: "assistant", content: "Something went wrong — try again in a moment." };
        return copy;
      });
    } finally {
      setStreaming(false);
    }
  };

  const reset = () => {
    setMessages([{ role: "assistant", content: buildGreeting(analysis?.business?.name) }]);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full max-w-md flex-col p-0 sm:max-w-lg">
        <SheetHeader className="border-b border-border p-5">
          <SheetTitle className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/15">
              <Sparkles className="size-4 text-primary" />
            </div>
            <div>
              <p className="text-base font-semibold">Ask Orbit</p>
              <p className="text-xs text-muted-foreground">
                {analysis?.provider === "gemini" ? "Live Gemini analysis" : "Demo assistant"}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={reset}
              className="ml-auto"
              aria-label="Reset conversation"
            >
              <RotateCcw className="size-4" />
            </Button>
          </SheetTitle>
        </SheetHeader>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((m, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className={cn("flex gap-2.5", m.role === "user" && "justify-end")}
            >
              {m.role === "assistant" && (
                <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/15">
                  <Bot className="size-3.5 text-primary" />
                </div>
              )}
              <div
                className={cn(
                  "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                  m.role === "user"
                    ? "rounded-br-sm bg-primary/15 text-foreground"
                    : "rounded-bl-sm border border-border bg-card/80",
                )}
              >
                {m.content ? (
                  <p className="whitespace-pre-wrap">{m.content}</p>
                ) : i === messages.length - 1 && streaming ? (
                  <ThinkingDots />
                ) : (
                  <p className="text-muted-foreground/60">Thinking…</p>
                )}
              </div>
              {m.role === "user" && (
                <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted">
                  <User className="size-3.5 text-muted-foreground" />
                </div>
              )}
            </motion.div>
          ))}
        </div>

        {/* Suggestions */}
        {messages.length <= 1 && !streaming && (
          <div className="px-5 pb-2">
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => void send(s)}
                  className="rounded-full border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
          className="flex items-center gap-2 border-t border-border p-4"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={streaming ? "Orbit is answering…" : "Ask anything about your business"}
            disabled={streaming}
            className="flex-1"
          />
          <Button type="submit" size="icon" disabled={streaming || !input.trim()}>
            <Send className="size-4" />
            <span className="sr-only">Send</span>
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
