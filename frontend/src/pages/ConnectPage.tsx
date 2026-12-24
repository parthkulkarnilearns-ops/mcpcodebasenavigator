import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Clock,
  FolderGit2,
  Loader2,
  ShieldCheck,
  Star,
  Trash2,
} from "lucide-react";
import { useRepository } from "@/context/RepositoryContext";
import { formatNumber, formatRelativeTime, parseGitHubRepoInput } from "@/lib/utils";
import { PageHeader } from "@/components/layout/PageHeader";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const STARTER_REPOS = [
  {
    label: "modelcontextprotocol/python-sdk",
    note: "Official MCP Python SDK",
    tag: "MCP",
    tint: "bg-lavender-soft hover:border-primary/45",
  },
  {
    label: "tiangolo/fastapi",
    note: "Modern Python web framework",
    tag: "Python",
    tint: "bg-sky-soft hover:border-secondary/45",
  },
  {
    label: "vitejs/vite",
    note: "Next-generation frontend tooling",
    tag: "TypeScript",
    tint: "bg-butter-soft hover:border-warning",
  },
  {
    label: "encode/httpx",
    note: "Async HTTP client for Python",
    tag: "Python",
    tint: "bg-mint-soft hover:border-success/45",
  },
];

export function ConnectPage() {
  const navigate = useNavigate();
  const {
    connectRepo,
    removeRecentRepo,
    connecting,
    error,
    clearError,
    recentRepos,
    repository,
  } = useRepository();
  const [input, setInput] = useState(repository?.full_name ?? "");
  const [validationError, setValidationError] = useState<string | null>(null);

  const runConnect = async (target: string) => {
    setValidationError(null);
    clearError();
    const parsed = parseGitHubRepoInput(target);
    if (!parsed.valid) {
      setValidationError(parsed.error ?? "Please enter a valid GitHub repository.");
      return;
    }

    const connected = await connectRepo(parsed.value);
    if (connected) {
      navigate("/dashboard");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runConnect(input);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-soft-enter">
      <PageHeader
        title="My Repositories"
        description="Connect any public GitHub repository to explore its structure, files, and languages. Nothing is cloned or executed."
        badge={<Badge variant="blue">Public repos · Read-only</Badge>}
      />

      {/* Connect Form */}
      <Card>
        <CardHeader>
          <CardTitle>Add a GitHub repository</CardTitle>
          <CardDescription>
            Paste a link like{" "}
            <code className="rounded bg-lavender-soft px-1.5 py-0.5 font-mono text-xs text-ink-primary">
              https://github.com/owner/repo
            </code>{" "}
            or just{" "}
            <code className="rounded bg-lavender-soft px-1.5 py-0.5 font-mono text-xs text-ink-primary">
              owner/repo
            </code>
            .
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 sm:flex-row" noValidate>
            <div className="relative flex-1">
              <FolderGit2
                className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-muted"
                aria-hidden="true"
              />
              <Input
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  if (validationError) setValidationError(null);
                  if (error) clearError();
                }}
                placeholder="https://github.com/modelcontextprotocol/python-sdk"
                aria-label="GitHub repository URL or owner/repo"
                className="pl-9 font-mono text-xs sm:text-sm"
                disabled={connecting}
              />
            </div>
            <Button type="submit" disabled={connecting} className="sm:w-44">
              {connecting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Connecting...
                </>
              ) : (
                <>
                  Connect Repo
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </Button>
          </form>

          {(validationError || error) && (
            <Alert variant="error">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{validationError ?? error}</span>
            </Alert>
          )}

          <div className="flex items-start gap-2.5 rounded-lg bg-mint-soft/70 px-3.5 py-2.5 text-xs text-ink-mint">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Public repositories work without a token (60 requests/hour). To raise the limit to
              5,000 requests/hour, set{" "}
              <code className="rounded bg-white/80 px-1 py-0.5 font-mono">GITHUB_TOKEN</code> in{" "}
              <code className="rounded bg-white/80 px-1 py-0.5 font-mono">backend/.env</code> — it
              is never sent to the browser.
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Starter Repositories */}
      <div className="space-y-3">
        <div>
          <h2 className="text-base font-semibold text-ink">Try a popular open-source project</h2>
          <p className="text-xs text-ink-muted">Click any card to connect immediately.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {STARTER_REPOS.map((sample) => (
            <button
              key={sample.label}
              type="button"
              disabled={connecting}
              onClick={() => {
                setInput(sample.label);
                void runConnect(sample.label);
              }}
              className={`flex items-center justify-between gap-3 rounded-xl border border-border-subtle p-4 text-left transition-all disabled:opacity-50 ${sample.tint}`}
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-semibold text-ink">
                    {sample.tag}
                  </span>
                </div>
                <p className="truncate font-mono text-xs font-semibold text-ink">{sample.label}</p>
                <p className="truncate text-xs text-ink-secondary">{sample.note}</p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-ink-secondary" aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>

      {/* Saved / Recently Connected */}
      {recentRepos.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
              Recently opened
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {recentRepos.map((recent) => (
              <div
                key={recent.full_name}
                className="flex items-center gap-2 rounded-xl border border-border-subtle bg-surface-elevated p-3 transition-colors hover:border-border-strong"
              >
                <button
                  type="button"
                  disabled={connecting}
                  onClick={() => {
                    setInput(recent.full_name);
                    void runConnect(recent.full_name);
                  }}
                  className="flex min-w-0 flex-1 items-center justify-between gap-4 text-left disabled:opacity-50"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="truncate font-mono text-xs font-semibold text-ink">
                      {recent.full_name}
                    </p>
                    {recent.description && (
                      <p className="truncate text-xs text-ink-secondary">{recent.description}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5 text-[11px] text-ink-muted">
                    {recent.primary_language && (
                      <Badge variant="muted">{recent.primary_language}</Badge>
                    )}
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Star className="h-3 w-3 text-ink-butter" aria-hidden="true" />
                      {formatNumber(recent.stargazers_count)}
                    </span>
                    <span className="hidden sm:inline">
                      {formatRelativeTime(recent.connected_at)}
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${recent.full_name} from history`}
                  onClick={() => removeRecentRepo(recent.full_name)}
                  className="rounded-lg p-1.5 text-ink-muted hover:bg-coral-soft hover:text-ink-coral"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
