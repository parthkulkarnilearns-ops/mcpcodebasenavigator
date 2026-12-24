import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpenText,
  CheckCircle2,
  Circle,
  Clock,
  Code2,
  ExternalLink,
  FolderGit2,
  GitBranch,
  Scale,
  ShieldCheck,
  Star,
  Terminal,
  Unplug,
} from "lucide-react";
import { useRepository } from "@/context/RepositoryContext";
import { formatDate, formatNumber, formatRelativeTime } from "@/lib/utils";
import { LanguageBarChart } from "@/components/repository/LanguageBarChart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const TONE_DOT = {
  primary: "bg-primary",
  secondary: "bg-secondary",
  success: "bg-success",
  coral: "bg-accent",
};

export function DashboardPage() {
  const {
    repository,
    languages,
    tree,
    rateLimit,
    health,
    activities,
    disconnectRepo,
  } = useRepository();

  // Onboarding checklist powered by real Phase 1 state
  const checklist = [
    { label: "Backend API & MCP server online", done: Boolean(health) },
    { label: "Connect a public GitHub repository", done: Boolean(repository) },
    { label: "Browse & index the file tree", done: Boolean(tree && tree.full_name === repository?.full_name) },
  ];
  const completedSteps = checklist.filter((item) => item.done).length;

  if (!repository) {
    return (
      <div className="space-y-6 animate-soft-enter">
        {/* Friendly Welcome Banner */}
        <div className="rounded-2xl border border-primary/15 bg-lavender-soft p-6 sm:p-8">
          <Badge variant="default" className="mb-3">
            Welcome to Codebase Navigator
          </Badge>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Let&apos;s explore your first repository
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-secondary">
            Connect any public GitHub project to see its language breakdown, browse source code in a
            readable editor, generate a clean Markdown overview, and test official MCP tools.
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Button asChild size="lg">
              <Link to="/connect">
                <FolderGit2 className="h-4 w-4" aria-hidden="true" />
                Connect a Repository
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="secondary" size="lg">
              <Link to="/settings">
                <Terminal className="h-4 w-4" aria-hidden="true" />
                Explore MCP Tools
              </Link>
            </Button>
          </div>
        </div>

        {/* Onboarding & Quick actions */}
        <div className="grid gap-5 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Getting started</CardTitle>
              <CardDescription>
                {completedSteps} of {checklist.length} setup steps ready
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-hover">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${Math.round((completedSteps / checklist.length) * 100)}%` }}
                />
              </div>
              <ul className="space-y-2.5">
                {checklist.map((item) => (
                  <li key={item.label} className="flex items-center gap-2.5 text-sm">
                    {item.done ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-border-strong" aria-hidden="true" />
                    )}
                    <span className={item.done ? "text-ink" : "text-ink-secondary"}>
                      {item.label}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Why teams use this</CardTitle>
              <CardDescription>Built for clarity and safe exploration</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs leading-relaxed text-ink-secondary">
              <div className="rounded-lg bg-sky-soft p-3 text-ink-secondary-brand">
                <p className="font-semibold">Student &amp; onboarding friendly</p>
                <p className="mt-0.5 opacity-90">Understand unfamiliar repos quickly without cloning anything.</p>
              </div>
              <div className="rounded-lg bg-mint-soft p-3 text-ink-mint">
                <p className="font-semibold">Read-only safety</p>
                <p className="mt-0.5 opacity-90">No tokens in the browser and no arbitrary code execution.</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Real repository health signals derived strictly from GitHub metadata
  const healthChecks = [
    {
      label: "Open source license",
      value: repository.license_name ?? "Not specified",
      ok: Boolean(repository.license_name),
    },
    {
      label: "Public visibility",
      value: repository.visibility,
      ok: !repository.private,
    },
    {
      label: "Maintenance status",
      value: repository.archived ? "Archived" : "Active",
      ok: !repository.archived,
    },
    {
      label: "GitHub API quota",
      value: rateLimit ? `${rateLimit.remaining}/${rateLimit.limit} left` : "Check Settings",
      ok: !rateLimit || rateLimit.remaining >= 10,
    },
  ];

  const quickActions = [
    {
      to: "/explorer",
      icon: Code2,
      title: "Browse Source Code",
      desc: "Open the file tree & syntax viewer",
      tint: "bg-sky-soft text-ink-secondary-brand hover:border-secondary/40",
    },
    {
      to: "/docs",
      icon: BookOpenText,
      title: "Documentation Studio",
      desc: "Preview & export repo overview",
      tint: "bg-lavender-soft text-ink-primary hover:border-primary/40",
    },
    {
      to: "/security",
      icon: ShieldCheck,
      title: "Security Center",
      desc: "Review active safety guardrails",
      tint: "bg-mint-soft text-ink-mint hover:border-success/40",
    },
    {
      to: "/settings",
      icon: Terminal,
      title: "MCP Tool Inspector",
      desc: "Run live read-only MCP calls",
      tint: "bg-butter-soft text-ink-butter hover:border-warning/80",
    },
  ];

  return (
    <div className="space-y-6 animate-soft-enter">
      {/* Colourful Repository Overview Banner */}
      <div className="flex flex-col justify-between gap-5 rounded-2xl border border-primary/15 bg-lavender-soft p-6 lg:flex-row lg:items-center">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default">
              <GitBranch className="h-3 w-3" aria-hidden="true" />
              {repository.default_branch}
            </Badge>
            {repository.primary_language && (
              <Badge variant="blue">{repository.primary_language}</Badge>
            )}
            <Badge variant={repository.archived ? "warning" : "success"}>
              {repository.archived ? "Archived" : "Active repository"}
            </Badge>
          </div>

          <h1 className="truncate text-2xl font-bold tracking-tight text-ink sm:text-[28px]">
            {repository.full_name}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-ink-secondary">
            {repository.description ?? "No description provided on GitHub."}
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-ink-secondary">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Star className="h-3.5 w-3.5 text-ink-butter" aria-hidden="true" />
              {formatNumber(repository.stargazers_count)} stars
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Scale className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {repository.license_name ?? "No license"}
            </span>
            <span className="inline-flex items-center gap-1.5" title={formatDate(repository.pushed_at)}>
              <Clock className="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
              Updated {formatRelativeTime(repository.pushed_at)}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button asChild>
            <Link to="/explorer">
              <Code2 className="h-4 w-4" aria-hidden="true" />
              Explore Code
            </Link>
          </Button>
          <Button asChild variant="secondary">
            <a href={repository.html_url} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              GitHub
            </a>
          </Button>
          <Button variant="ghost" size="sm" onClick={disconnectRepo}>
            <Unplug className="h-4 w-4" aria-hidden="true" />
            Disconnect
          </Button>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.to}
              to={action.to}
              className={`group flex items-start gap-3 rounded-xl border border-transparent p-4 transition-all ${action.tint}`}
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface shadow-xs">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">{action.title}</p>
                <p className="mt-0.5 text-xs text-ink-secondary">{action.desc}</p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Language Breakdown */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Language distribution</CardTitle>
            <CardDescription>
              Calculated from the live byte counts returned by GitHub.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LanguageBarChart languages={languages} />
          </CardContent>
        </Card>

        {/* Repository Health & Progress */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Repository health</CardTitle>
            <CardDescription>Real metadata &amp; Phase 1 workspace checks</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              {healthChecks.map((check) => (
                <div
                  key={check.label}
                  className="flex items-center justify-between gap-3 rounded-lg bg-surface-elevated px-3 py-2.5 text-xs"
                >
                  <span className="font-medium text-ink-secondary">{check.label}</span>
                  <Badge variant={check.ok ? "success" : "warning"}>{check.value}</Badge>
                </div>
              ))}
            </div>

            <div className="border-t border-border-subtle pt-4">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-semibold text-ink">Phase 1 setup progress</span>
                <span className="font-mono text-ink-muted">
                  {completedSteps}/{checklist.length}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-hover">
                <div
                  className="h-full rounded-full bg-success transition-all"
                  style={{ width: `${Math.round((completedSteps / checklist.length) * 100)}%` }}
                />
              </div>
              {!tree && (
                <p className="mt-2 text-xs text-ink-muted">
                  Tip: open{" "}
                  <Link to="/explorer" className="font-medium text-primary hover:underline">
                    Code Intelligence
                  </Link>{" "}
                  to load this repository&apos;s file tree.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity Timeline */}
      <Card>
        <CardHeader>
          <CardTitle>Recent activity</CardTitle>
          <CardDescription>
            Actions you&apos;ve performed in this browser session.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {activities.length === 0 ? (
            <p className="text-sm text-ink-muted">
              Your activity timeline will appear here as you connect repositories and browse files.
            </p>
          ) : (
            <ol className="space-y-3">
              {activities.map((item) => (
                <li key={item.id} className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${TONE_DOT[item.tone]}`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-ink">{item.label}</p>
                    <p className="text-xs text-ink-secondary">{item.detail}</p>
                  </div>
                  <span className="shrink-0 text-xs text-ink-muted">
                    {formatRelativeTime(item.timestamp)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
