import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  Bot,
  ChevronDown,
  ChevronRight,
  FileCode2,
  GitBranch,
  Loader2,
  MessageCircle,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  Wrench,
} from "lucide-react";
import { useRepository } from "@/context/RepositoryContext";
import { api, ApiClientError } from "@/lib/api";
import type {
  AgentMessage,
  AgentToolTrace,
  OllamaStatusResponse,
} from "@/lib/types";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface ChatTurn {
  id: string;
  role: "user" | "assistant";
  content: string;
  model?: string;
  duration_ms?: number;
  iterations?: number;
  tool_calls?: AgentToolTrace[];
  citations?: string[];
  isError?: boolean;
}

const EXAMPLE_QUESTIONS = [
  "Explain the architecture of this repository based on its files.",
  "What are the main entry points and how are they structured?",
  "What languages and dependencies does this project use?",
  "Summarize the README and key modules in this repo.",
];

export function ChatPage() {
  const { repository, recordActivity } = useRepository();
  const [status, setStatus] = useState<OllamaStatusResponse | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [selectedModel, setSelectedModel] = useState<string>("");
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [expandedTraces, setExpandedTraces] = useState<Record<string, boolean>>({});
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadStatus = async () => {
    setCheckingStatus(true);
    try {
      const res = await api.getAgentStatus();
      setStatus(res);
      setSelectedModel((prev) => {
        if (prev && res.models.includes(prev)) return prev;
        if (res.models.includes(res.default_model)) return res.default_model;
        return res.models[0] || res.default_model;
      });
    } catch {
      setStatus({
        available: false,
        base_url: "http://localhost:11434",
        default_model: "qwen3:4b",
        models: [],
        error: "Backend API is unreachable.",
      });
    } finally {
      setCheckingStatus(false);
    }
  };

  useEffect(() => {
    void loadStatus();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns, sending]);

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || !repository || sending) return;

    const userTurn: ChatTurn = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
    };

    const history: AgentMessage[] = turns
      .filter((t) => !t.isError)
      .slice(-12)
      .map((t) => ({ role: t.role, content: t.content }));

    setTurns((prev) => [...prev, userTurn]);
    setInput("");
    setSending(true);

    try {
      const res = await api.chatWithAgent({
        owner: repository.owner.login,
        repo: repository.name,
        message: text,
        history,
        model: selectedModel || undefined,
      });

      const assistantTurn: ChatTurn = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: res.answer,
        model: res.model,
        duration_ms: res.duration_ms,
        iterations: res.iterations,
        tool_calls: res.tool_calls,
        citations: res.citations,
      };
      setTurns((prev) => [...prev, assistantTurn]);
      recordActivity({
        label: "Asked MCP Agent",
        detail: `${repository.full_name} (${res.tool_calls.length} tool calls)`,
        tone: "primary",
      });
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Failed to get a response from the local Ollama agent.";
      setTurns((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content: message,
          isError: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const toggleTrace = (id: string) => {
    setExpandedTraces((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5 animate-soft-enter">
      <PageHeader
        title="Ask Your Codebase"
        description="Local Ollama agent powered by the read-only FastMCP server tools."
        badge={
          status?.available ? (
            <Badge variant="success">Ollama Online</Badge>
          ) : (
            <Badge variant="warning">Ollama Offline</Badge>
          )
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {status && status.models.length > 0 && (
              <select
                aria-label="Select Ollama model"
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                disabled={sending}
                className="h-8 rounded-lg border border-border-subtle bg-surface px-2.5 text-xs text-ink focus:border-primary focus:outline-none"
              >
                {status.models.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            )}
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => void loadStatus()}
              disabled={checkingStatus}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${checkingStatus ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              Refresh
            </Button>
            {turns.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setTurns([])}
                disabled={sending}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </Button>
            )}
          </div>
        }
      />

      {!status?.available && !checkingStatus && (
        <Card className="border-warning/50 bg-butter-soft/40">
          <CardContent className="flex flex-col gap-1 py-3 text-xs text-ink-secondary sm:flex-row sm:items-center sm:justify-between">
            <span>
              Local Ollama is not reachable at{" "}
              <code className="font-mono text-ink">{status?.base_url ?? "http://localhost:11434"}</code>.
              Start it with <code className="font-mono text-ink">ollama serve</code>.
            </span>
            {status?.error && <span className="text-ink-muted">{status.error}</span>}
          </CardContent>
        </Card>
      )}

      {!repository ? (
        <Card className="overflow-hidden">
          <div className="p-8 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-lavender-soft text-primary">
              <GitBranch className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="text-lg font-bold text-ink">Connect a repository first</h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-secondary">
              Connect any public GitHub repository so the local Ollama MCP agent can inspect its
              structure, languages, and files.
            </p>
            <div className="mt-4">
              <Button asChild size="sm">
                <Link to="/connect">Connect Repository</Link>
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        <Card className="flex flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-border-subtle bg-surface-elevated px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2 text-ink-secondary">
              <Bot className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>
                Target repository:{" "}
                <strong className="font-semibold text-ink">{repository.full_name}</strong>
              </span>
            </div>
            <span className="text-ink-muted">
              4 active MCP tools (read-only)
            </span>
          </div>

          <div className="min-h-[340px] max-h-[520px] space-y-4 overflow-y-auto p-4">
            {turns.length === 0 ? (
              <div className="space-y-4 py-6 text-center">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-lavender-soft text-primary">
                  <MessageCircle className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-ink">
                    Ask anything about {repository.full_name}
                  </h2>
                  <p className="mx-auto mt-1 max-w-lg text-xs text-ink-secondary">
                    The agent will call <code className="font-mono">list_repository_files</code>,{" "}
                    <code className="font-mono">read_file</code>, and{" "}
                    <code className="font-mono">get_repository_info</code> via FastMCP to ground
                    its answer.
                  </p>
                </div>
                <div className="mx-auto grid max-w-2xl gap-2 text-left sm:grid-cols-2">
                  {EXAMPLE_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={sending || !status?.available}
                      onClick={() => void sendMessage(q)}
                      className="flex items-start gap-2 rounded-xl border border-border-subtle bg-surface-elevated px-3.5 py-2.5 text-xs text-ink-secondary transition-colors hover:border-primary/40 hover:text-ink disabled:opacity-50 cursor-pointer"
                    >
                      <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                      <span>{q}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              turns.map((turn) => {
                const isUser = turn.role === "user";
                const traceOpen = Boolean(expandedTraces[turn.id]);
                return (
                  <div
                    key={turn.id}
                    className={`flex flex-col gap-1.5 ${isUser ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap ${
                        isUser
                          ? "bg-primary text-white"
                          : turn.isError
                          ? "border border-accent/40 bg-coral-soft text-ink-coral"
                          : "border border-border-subtle bg-surface-elevated text-ink"
                      }`}
                    >
                      {turn.content}
                    </div>

                    {!isUser && !turn.isError && (
                      <div className="flex max-w-[88%] flex-wrap items-center gap-2 px-1 text-[11px] text-ink-muted">
                        {turn.model && <span>{turn.model}</span>}
                        {turn.duration_ms !== undefined && (
                          <span>{(turn.duration_ms / 1000).toFixed(1)}s</span>
                        )}
                        {turn.tool_calls && turn.tool_calls.length > 0 && (
                          <button
                            type="button"
                            onClick={() => toggleTrace(turn.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-surface px-2 py-0.5 text-[11px] text-ink-secondary hover:text-ink cursor-pointer"
                          >
                            <Wrench className="h-3 w-3" aria-hidden="true" />
                            {turn.tool_calls.length} MCP tool{" "}
                            {turn.tool_calls.length === 1 ? "call" : "calls"}
                            {traceOpen ? (
                              <ChevronDown className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <ChevronRight className="h-3 w-3" aria-hidden="true" />
                            )}
                          </button>
                        )}
                        {turn.citations &&
                          turn.citations.map((path) => (
                            <span
                              key={path}
                              className="inline-flex items-center gap-1 rounded-md border border-primary/20 bg-lavender-soft px-2 py-0.5 font-mono text-[11px] text-ink-primary"
                            >
                              <FileCode2 className="h-3 w-3" aria-hidden="true" />
                              {path}
                            </span>
                          ))}
                      </div>
                    )}

                    {!isUser && traceOpen && turn.tool_calls && (
                      <div className="w-full max-w-[88%] space-y-1.5 rounded-xl border border-border-subtle bg-surface p-2.5 text-xs">
                        {turn.tool_calls.map((tc, idx) => (
                          <div
                            key={`${turn.id}-tc-${idx}`}
                            className="flex items-center justify-between gap-2 rounded-lg bg-surface-elevated px-2.5 py-1.5"
                          >
                            <div className="min-w-0 truncate">
                              <span className="font-mono font-medium text-ink">
                                {tc.tool_name}
                              </span>
                              <span className="ml-2 text-ink-secondary">{tc.summary}</span>
                            </div>
                            <Badge variant={tc.is_error ? "error" : "muted"}>
                              {tc.duration_ms}ms
                            </Badge>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {sending && (
              <div className="flex items-center gap-2 text-xs text-ink-secondary">
                <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
                <span>Agent is inspecting repository via MCP tools...</span>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-border-subtle bg-surface p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                status?.available
                  ? `Ask about ${repository.full_name}...`
                  : "Start Ollama (ollama serve) to chat..."
              }
              disabled={sending || !status?.available}
              className="h-10 flex-1 rounded-lg border border-border-subtle bg-surface-elevated px-3 text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none disabled:opacity-50"
            />
            <Button
              type="submit"
              size="default"
              disabled={!input.trim() || sending || !status?.available}
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Ask
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
