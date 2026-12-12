"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Check, Copy, RotateCcw, Sparkles } from "lucide-react";
import { DashboardLayout, PageHeader } from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { apiClient, ChatApiError } from "@/lib/api-client";
import type { ChatMessage } from "@/types";
import { cn, plural } from "@/lib/utils";

const MAX_LENGTH = 500;

const WELCOME =
  "Ask anything about the sample invoices: vendors, totals, months or invoice sizes. I turn each question into SQL, run it read-only and show you the rows.";

const SUGGESTIONS = [
  "Show the top 5 vendors by total spend",
  "What was the total spend in 2025?",
  "How many invoices does each vendor have?",
  "List the 5 largest invoices",
];

const welcomeMessage = (): ChatMessage => ({ role: "assistant", content: WELCOME, timestamp: new Date() });

const formatTime = (date: Date) => date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Restore the conversation from this browser
  useEffect(() => {
    try {
      const saved = localStorage.getItem("chat-messages");
      const parsed = saved ? JSON.parse(saved) : null;
      setMessages(
        Array.isArray(parsed) && parsed.length > 0
          ? parsed.map((msg: ChatMessage) => ({ ...msg, timestamp: new Date(msg.timestamp) }))
          : [welcomeMessage()]
      );
    } catch {
      setMessages([welcomeMessage()]);
    }
  }, []);

  useEffect(() => {
    if (messages.length > 0) localStorage.setItem("chat-messages", JSON.stringify(messages));
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  const ask = async (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { role: "user", content: trimmed, timestamp: new Date() }]);
    setInput("");
    setLoading(true);

    try {
      const response = await apiClient.chatWithData(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: response.success
            ? response.results.length === 0
              ? "The query ran but returned no rows."
              : `Here ${response.results.length === 1 ? "is 1 row" : `are ${response.results.length} rows`}.`
            : response.error || "I couldn't answer that question. Try rephrasing it.",
          sql: response.sql || undefined,
          results: response.results,
          timestamp: new Date(),
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            error instanceof ChatApiError
              ? error.message
              : "The assistant didn't respond. Check your connection and send the question again.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const clearChat = () => {
    const fresh = [welcomeMessage()];
    setMessages(fresh);
    localStorage.setItem("chat-messages", JSON.stringify(fresh));
  };

  const onlyWelcome = messages.length <= 1;

  return (
    <DashboardLayout>
      <div className="flex h-[calc(100dvh-8.5rem)] flex-col lg:h-[calc(100dvh-4rem)]">
        <PageHeader
          title="Ask your data"
          description="Questions become SQL that runs read-only against the sample invoices."
          action={
            !onlyWelcome && (
              <Button variant="outline" size="sm" onClick={clearChat}>
                <RotateCcw aria-hidden />
                New conversation
              </Button>
            )
          }
        />

        <section className="rise flex min-h-0 flex-1 flex-col rounded-xl border bg-card" style={{ "--rise-delay": "60ms" } as React.CSSProperties}>
          {/* Messages */}
          <div className="flex-1 space-y-6 overflow-y-auto px-4 py-6 sm:px-6" aria-live="polite">
            {messages.map((message, idx) =>
              message.role === "user" ? (
                <div key={idx} className="rise flex justify-end">
                  <div className="max-w-[80%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-sm leading-relaxed text-primary-foreground">
                    {message.content}
                  </div>
                </div>
              ) : (
                <div key={idx} className="rise flex gap-3">
                  <AssistantMark />
                  <div className="min-w-0 flex-1 space-y-3">
                    <p className="max-w-[68ch] text-sm leading-relaxed">{message.content}</p>
                    {message.sql && <SqlBlock sql={message.sql} />}
                    {message.results && message.results.length > 0 && <ResultsTable results={message.results} />}
                    <p className="text-xs text-muted-foreground">{formatTime(message.timestamp)}</p>
                  </div>
                </div>
              )
            )}

            {onlyWelcome && (
              <div className="rise flex flex-wrap gap-2 pl-11" style={{ "--rise-delay": "160ms" } as React.CSSProperties}>
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => ask(suggestion)}
                    disabled={loading}
                    className="cursor-pointer rounded-full border bg-background px-3.5 py-1.5 text-sm transition-colors duration-150 hover:border-primary/40 hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}

            {loading && (
              <div className="flex items-center gap-3">
                <AssistantMark />
                <div className="flex items-center gap-1 py-2" role="status">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="typing-dot size-1.5 rounded-full bg-muted-foreground" style={{ animationDelay: `${i * 150}ms` }} />
                  ))}
                  <span className="sr-only">Writing and running the query</span>
                </div>
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
            className="border-t p-3 sm:p-4"
          >
            <div className="flex items-center gap-2 rounded-xl border bg-background py-1.5 pl-4 pr-1.5 transition-colors focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/20">
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about vendors, totals or months"
                aria-label="Your question"
                maxLength={MAX_LENGTH}
                disabled={loading}
                className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground disabled:opacity-60"
              />
              {input.length > MAX_LENGTH - 100 && (
                <span className="text-xs text-muted-foreground tabular-nums">
                  {input.length}/{MAX_LENGTH}
                </span>
              )}
              <Button type="submit" size="icon-sm" disabled={loading || !input.trim()} aria-label="Send question" className="rounded-lg">
                <ArrowUp />
              </Button>
            </div>
          </form>
        </section>
      </div>
    </DashboardLayout>
  );
}

function AssistantMark() {
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground" aria-hidden>
      <Sparkles className="size-4" />
    </span>
  );
}

function SqlBlock({ sql }: { sql: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(sql);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard can be blocked; the SQL stays selectable
    }
  };

  return (
    <div className="overflow-hidden rounded-lg border bg-muted/50">
      <div className="flex items-center justify-between border-b px-3 py-1.5">
        <span className="text-xs font-medium text-muted-foreground">SQL</span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          {copied ? <Check className="size-3.5 text-positive" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto px-3 py-2.5 font-mono text-[12.5px] leading-relaxed">
        <code>{sql}</code>
      </pre>
    </div>
  );
}

function ResultsTable({ results }: { results: Record<string, unknown>[] }) {
  const columns = Object.keys(results[0]);
  const isNumber = (col: string) => results.every((row) => row[col] === null || typeof row[col] === "number");
  // A column with any cents shows two decimals on every row, so the figures line up
  const hasCents = (col: string) => results.some((row) => typeof row[col] === "number" && !Number.isInteger(row[col]));
  const formatCell = (col: string, value: unknown) => {
    if (typeof value !== "number") return String(value ?? "—");
    const digits = hasCents(col) ? 2 : 0;
    return value.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  };

  return (
    <div>
      <div className="max-h-72 overflow-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-card">
            <tr className="border-b">
              {columns.map((col) => (
                <th
                  key={col}
                  className={cn("whitespace-nowrap px-3 py-2 text-left font-medium text-muted-foreground", isNumber(col) && "text-right")}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {results.map((row, idx) => (
              <tr key={idx} className="border-b last:border-0">
                {columns.map((col) => (
                  <td key={col} className={cn("whitespace-nowrap px-3 py-2", isNumber(col) && "text-right tabular-nums")}>
                    {formatCell(col, row[col])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">{plural(results.length, "row")}</p>
    </div>
  );
}
