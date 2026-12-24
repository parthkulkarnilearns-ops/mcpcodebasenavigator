import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpenText,
  Bug,
  Code2,
  FolderGit2,
  MessageCircle,
  Network,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { useRepository } from "@/context/RepositoryContext";
import { BrandLogo } from "@/components/common/BrandLogo";
import { StatusDot } from "@/components/common/StatusDot";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const WORKSPACE_HIGHLIGHTS = [
  {
    icon: FolderGit2,
    title: "Connect any public repo",
    description: "Paste a GitHub URL and immediately see its metadata, branches, license, and language mix.",
    tint: "bg-lavender text-ink-primary",
    status: "Ready",
  },
  {
    icon: Code2,
    title: "Readable code explorer",
    description: "Browse folders fast with a searchable file tree and clean syntax-highlighted previews.",
    tint: "bg-sky-soft text-ink-secondary-brand",
    status: "Ready",
  },
  {
    icon: Terminal,
    title: "Real MCP server tools",
    description: "Test validated, read-only Model Context Protocol tools right inside the app or over stdio.",
    tint: "bg-mint-soft text-ink-mint",
    status: "Ready",
  },
  {
    icon: BookOpenText,
    title: "Documentation Studio",
    description: "Generate clean Markdown repository overviews with live preview and one-click export.",
    tint: "bg-butter-soft text-ink-butter",
    status: "Live starter",
  },
];

const UPCOMING_PILLARS = [
  {
    icon: Network,
    label: "Architecture Explorer",
    detail: "Interactive maps of frontend, APIs, and data stores.",
    phase: "Phase 3",
    accent: "text-primary bg-lavender",
  },
  {
    icon: Bug,
    label: "Bug Hunter",
    detail: "Severity-coded findings separated from suggested fixes.",
    phase: "Phase 4",
    accent: "text-ink-coral bg-coral-soft",
  },
  {
    icon: MessageCircle,
    label: "Ask Your Codebase",
    detail: "Conversational Q&A with exact file and line citations.",
    phase: "Phase 6",
    accent: "text-ink-secondary-brand bg-sky-soft",
  },
];

export function LandingPage() {
  const { health, healthError } = useRepository();

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      {/* Top navigation */}
      <header className="sticky top-0 z-30 border-b border-border-subtle bg-surface/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="focus-visible:rounded-lg">
            <BrandLogo />
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3" aria-label="Primary">
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link to="/settings">MCP Inspector</Link>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link to="/dashboard">Dashboard</Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/connect">
                Add Repository
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </nav>
        </div>
      </header>

      {/* Editorial Hero — warm paper + asymmetrical friendly layout */}
      <section className="relative overflow-hidden border-b border-border-subtle bg-paper-dots">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-12 lg:px-8">
          <div className="space-y-6 lg:col-span-7 animate-soft-enter">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="default">Open-source developer tool</Badge>
              <Badge variant={health ? "success" : healthError ? "warning" : "muted"}>
                <StatusDot status={health ? "online" : healthError ? "warning" : "idle"} />
                {health
                  ? `API online · ${health.mcp_tools_available} MCP tools`
                  : healthError
                    ? "Backend offline"
                    : "Checking connection..."}
              </Badge>
            </div>

            <h1
              className="font-extrabold tracking-tight text-ink"
              style={{ fontSize: "clamp(2.15rem, 1.4rem + 2.6vw, 3.5rem)", lineHeight: 1.1 }}
            >
              Understand any codebase without the guesswork.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-ink-secondary sm:text-[17px]">
              MCP Codebase Navigator turns unfamiliar GitHub repositories into clear, approachable
              workspaces—combining safe file exploration, visual structure, and real Model Context
              Protocol tools for developers and learners alike.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button asChild size="lg">
                <Link to="/connect">
                  <FolderGit2 className="h-4 w-4" aria-hidden="true" />
                  Connect a GitHub Repo
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="secondary" size="lg">
                <Link to="/dashboard">Open Dashboard</Link>
              </Button>
            </div>

            <p className="flex items-center gap-2 text-xs text-ink-muted">
              <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
              Read-only by design. Your tokens stay on the backend and code is never executed.
            </p>
          </div>

          {/* Warm tactile product preview card (not generic neon!) */}
          <div className="lg:col-span-5 animate-soft-enter">
            <Card className="overflow-hidden border-border-strong/70 bg-surface shadow-card-hover">
              <div className="flex items-center justify-between border-b border-border-subtle bg-surface-elevated px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-accent" aria-hidden="true" />
                  <span className="h-2.5 w-2.5 rounded-full bg-warning" aria-hidden="true" />
                  <span className="h-2.5 w-2.5 rounded-full bg-success" aria-hidden="true" />
                </div>
                <span className="font-mono text-[11px] font-medium text-ink-muted">
                  mcp-codebase-navigator
                </span>
              </div>

              <div className="space-y-4 p-5">
                <div className="rounded-xl bg-lavender-soft p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-primary">
                    1. Connect
                  </p>
                  <p className="mt-1 font-mono text-xs font-medium text-ink">
                    github.com/modelcontextprotocol/python-sdk
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-sky-soft p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary-brand">
                      2. Explore
                    </p>
                    <p className="mt-1 text-xs text-ink">File tree &amp; readable syntax viewer</p>
                  </div>
                  <div className="rounded-xl bg-mint-soft p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-mint">
                      3. Inspect
                    </p>
                    <p className="mt-1 text-xs text-ink">4 live read-only MCP tools</p>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-border-subtle bg-butter-soft/70 px-4 py-3">
                  <div>
                    <p className="text-xs font-semibold text-ink-butter">Safe for exploring</p>
                    <p className="text-[11px] text-ink-secondary">
                      No cloning or running untrusted code
                    </p>
                  </div>
                  <Badge variant="success">Phase 1</Badge>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* What's ready today */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-ink">What works right now</h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Honest, working features you can try with any public repository today.
            </p>
          </div>
          <Button asChild variant="soft" size="sm">
            <Link to="/connect">Try with a sample repo</Link>
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WORKSPACE_HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="bg-surface">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${item.tint}`}>
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <Badge variant="success">{item.status}</Badge>
                  </div>
                  <CardTitle className="pt-3 text-[15px]">{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-xs leading-relaxed">
                    {item.description}
                  </CardDescription>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* What's coming next */}
      <section className="border-t border-border-subtle bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-ink">Coming in upcoming phases</h2>
            <p className="text-sm text-ink-secondary">
              We label every planned module clearly instead of showing placeholder results.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {UPCOMING_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-start gap-3 rounded-xl border border-border-subtle bg-surface-elevated p-4"
                >
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${item.accent}`}>
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-ink">{item.label}</p>
                      <span className="font-mono text-[10px] text-ink-muted">{item.phase}</span>
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">
                      {item.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="border-t border-border-subtle px-4 py-6 text-center text-xs text-ink-muted">
        MCP Codebase Navigator · Understand Any Codebase. Detect What Matters. Navigate Smarter.
      </footer>
    </div>
  );
}
