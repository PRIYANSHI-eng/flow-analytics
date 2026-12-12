"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Check, Copy, RotateCcw } from "lucide-react";
import { DashboardLayout, PageHeader } from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { apiClient, ChatApiError } from "@/lib/api-client";
import type { ChatMessage } from "@/types";
import { cn, plural } from "@/lib/utils";

const MAX_LENGTH = 500;

const WELCOME =
  "Ask about vendors, totals, months or invoice sizes. Each answer shows the SQL that was run and the rows it returned.";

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
      <div className="flex h-[calc(100dvh-4rem-2rem-1.5rem)] flex-col lg:h-[calc(100dvh-4rem-2.5rem-1.5rem)]">
        <PageHeader
          title="Ask about your invoices"
          description="Write a question in plain English. It becomes SQL, runs read-only on the invoices, and the rows come back here."
          action={
            !onlyWelcome && (
              <Button variant="secondary" onClick={clearChat}>
                <RotateCcw aria-hidden />
                Start a new conversation
              </Button>
            )
          }
        />

        <section aria-label="Conversation" className="flex min-h-0 flex-1 flex-col border-t">
          <div className="flex-1 overflow-y-auto py-6" aria-live="polite">
            <div className="max-w-[60rem] space-y-8">
              {messages.map((message, idx) =>
                message.role === "user" ? (
                  <div key={idx} className="border-l-2 border-foreground pl-4">
                    <p className="text-[13px] font-medium text-muted-foreground">Your question, {formatTime(message.timestamp)}</p>
                    <p className="mt-1 text-xl leading-snug">{message.content}</p>
                  </div>
                ) : (
                  <div key={idx} className="space-y-4 pl-[18px]">
                    <p className="max-w-[62ch] leading-relaxed">{message.content}</p>
                    {message.sql && <SqlBlock sql={message.sql} />}
                    {message.results && message.results.length > 0 && <ResultsTable results={message.results} />}
                  </div>
                )
              )}

              {onlyWelcome && (
                <div className="pl-[18px]">
                  <p className="mb-3 text-[13px] font-medium text-muted-foreground">Try one of these</p>
                  <div className="flex flex-wrap gap-2">
                    {SUGGESTIONS.map((suggestion) => (
                      <Button key={suggestion} variant="secondary" onClick={() => ask(suggestion)} disabled={loading} className="h-auto min-h-11 whitespace-normal py-2 text-left">
                        {suggestion}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {loading && (
                <p className="flex items-center gap-3 pl-[18px] text-muted-foreground" role="status">
                  <span className="size-4 rounded-full border-2 border-current border-r-transparent [animation:spin_1s_linear_infinite]" aria-hidden />
                  Writing the SQL and running it
                </p>
              )}

              <div ref={endRef} />
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
            className="border-t pt-4"
          >
            <label htmlFor="question" className="mb-1.5 block text-[13px] font-medium text-muted-foreground">
              Your question
            </label>
            <div className="flex items-center gap-2">
              <input
                id="question"
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Which vendor did we pay most in August?"
                maxLength={MAX_LENGTH}
                disabled={loading}
                className="h-11 min-w-0 flex-1 rounded-md border border-input bg-background px-4 text-base outline-none transition-[border-color] duration-150 placeholder:text-muted-foreground focus:border-foreground disabled:opacity-60"
              />
              <Button type="submit" disabled={loading || !input.trim()}>
                <ArrowUp aria-hidden />
                <span className="hidden sm:inline">Ask</span>
                <span className="sr-only sm:hidden">Ask</span>
              </Button>
            </div>
            <p className="figures mt-1.5 h-5 text-[13px] text-muted-foreground">
              {input.length > MAX_LENGTH - 100 ? `${MAX_LENGTH - input.length} characters left` : ""}
            </p>
          </form>
        </section>
      </div>
    </DashboardLayout>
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
    <div className="overflow-hidden rounded-md bg-muted">
      <div className="flex items-center justify-between pl-4 pr-1">
        <span className="text-[13px] font-medium text-muted-foreground">SQL that ran</span>
        <button
          type="button"
          onClick={copy}
          className="press inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-sm px-3 text-[13px] font-medium text-muted-foreground hover:text-foreground"
        >
          {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          {copied ? "Copied" : "Copy SQL"}
        </button>
      </div>
      <pre className="overflow-x-auto px-4 pb-3 font-mono text-[13px] leading-relaxed">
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
      <div className="max-h-72 overflow-auto border-y">
        <table className="w-full text-[15px]">
          <thead className="sticky top-0 bg-background">
            <tr className="border-b">
              {columns.map((col) => (
                <th
                  key={col}
                  className={cn("whitespace-nowrap py-2 pr-6 text-left text-[13px] font-medium text-muted-foreground", isNumber(col) && "text-right")}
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
                  <td key={col} className={cn("whitespace-nowrap py-2 pr-6", isNumber(col) && "figures text-right")}>
                    {formatCell(col, row[col])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-1.5 text-[13px] text-muted-foreground">{plural(results.length, "row")}</p>
    </div>
  );
}
