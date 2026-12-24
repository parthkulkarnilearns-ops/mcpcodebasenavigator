import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bot,
  Bug,
  CheckCircle2,
  FileCode2,
  GitBranch,
  Info,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useRepository } from "@/context/RepositoryContext";
import { api, ApiClientError } from "@/lib/api";
import type { BugFinding, BugScanResponse } from "@/lib/types";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type SeverityFilter = "all" | "critical" | "warning" | "suggestion";

const SEVERITY_STYLES: Record<
  BugFinding["severity"],
  { badge: "coral" | "warning" | "blue"; card: string; label: string }
> = {
  critical: {
    badge: "coral",
    card: "border-accent/40",
    label: "Critical",
  },
  warning: {
    badge: "warning",
    card: "border-warning/60",
    label: "Warning",
  },
  suggestion: {
    badge: "blue",
    card: "border-secondary/35",
    label: "Suggestion",
  },
};

export function BugHunterPage() {
  const { repository, recordActivity } = useRepository();
  const [report, setReport] = useState<BugScanResponse | null>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [useAi, setUseAi] = useState(true);
  const [filter, setFilter] = useState<SeverityFilter>("all");

  const runScan = useCallback(
    async (includeAi: boolean) => {
      if (!repository) return;
      setScanning(true);
      setError(null);
      try {
        const res = await api.scanRepositoryBugs({
          owner: repository.owner.login,
          repo: repository.name,
          ref: repository.default_branch,
          max_files: 20,
          use_ai: includeAi,
        });
        setReport(res);
        recordActivity({
          label: "Scanned for Bugs & Threats",
          detail: `${repository.full_name} (${res.summary.total} findings)`,
          tone: res.summary.critical > 0 ? "coral" : "success",
        });
      } catch (err) {
        const message =
          err instanceof ApiClientError
            ? err.message
            : "Failed to scan repository for bugs and threats.";
        setError(message);
      } finally {
        setScanning(false);
      }
    },
    [repository, recordActivity]
  );

  useEffect(() => {
    if (repository) {
      void runScan(useAi);
    } else {
      setReport(null);
    }
    // Automatically scan whenever the connected repository changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repository?.full_name]);

  const visibleFindings = useMemo(() => {
    if (!report) return [];
    if (filter === "all") return report.findings;
    return report.findings.filter((f) => f.severity === filter);
  }, [report, filter]);

  return (
    <div className="mx-auto max-w-5xl space-y-5 animate-soft-enter">
      <PageHeader
        title="Bug & Threat Hunter"
        description="Automatically inspects repository files for security threats, crash risks, and logic bugs."
        badge={
          report ? (
            <Badge variant={report.summary.critical > 0 ? "coral" : "success"}>
              {report.summary.total} {report.summary.total === 1 ? "Finding" : "Findings"}
            </Badge>
          ) : (
            <Badge variant="default">Automated Scanner</Badge>
          )
        }
        actions={
          repository && (
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-2.5 py-1.5 text-xs text-ink-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={useAi}
                  onChange={(e) => setUseAi(e.target.checked)}
                  disabled={scanning}
                  className="accent-primary"
                />
                <Bot className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Ollama AI Review
              </label>
              <Button
                type="button"
                size="sm"
                onClick={() => void runScan(useAi)}
                disabled={scanning}
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${scanning ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                {scanning ? "Scanning..." : "Re-scan"}
              </Button>
            </div>
          )
        }
      />

      {!repository ? (
        <Card className="overflow-hidden">
          <CardContent className="p-8 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-coral-soft text-ink-coral">
              <GitBranch className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="text-lg font-bold text-ink">Connect a repository to scan</h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-secondary">
              Connect any public GitHub repository and Bug Hunter will automatically scan its
              source files for security risks and bugs.
            </p>
            <div className="mt-4">
              <Button asChild size="sm">
                <Link to="/connect">Connect Repository</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Summary Strip */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="border-accent/35 bg-coral-soft/55">
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="text-xs font-medium text-ink-coral">Critical Threats</p>
                  <p className="mt-1 text-2xl font-bold text-ink">
                    {report ? report.summary.critical : "—"}
                  </p>
                </div>
                <ShieldAlert className="h-5 w-5 text-ink-coral" aria-hidden="true" />
              </CardContent>
            </Card>

            <Card className="border-warning/60 bg-butter-soft/55">
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="text-xs font-medium text-ink-butter">Warnings</p>
                  <p className="mt-1 text-2xl font-bold text-ink">
                    {report ? report.summary.warning : "—"}
                  </p>
                </div>
                <Bug className="h-5 w-5 text-ink-butter" aria-hidden="true" />
              </CardContent>
            </Card>

            <Card className="border-secondary/35 bg-sky-soft/55">
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="text-xs font-medium text-ink-secondary-brand">Suggestions</p>
                  <p className="mt-1 text-2xl font-bold text-ink">
                    {report ? report.summary.suggestion : "—"}
                  </p>
                </div>
                <Info className="h-5 w-5 text-ink-secondary-brand" aria-hidden="true" />
              </CardContent>
            </Card>

            <Card className="border-success/35 bg-mint-soft/55">
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="text-xs font-medium text-ink-mint">Files Scanned</p>
                  <p className="mt-1 text-2xl font-bold text-ink">
                    {report ? `${report.files_scanned}/${report.total_files_in_repo}` : "—"}
                  </p>
                </div>
                <CheckCircle2 className="h-5 w-5 text-ink-mint" aria-hidden="true" />
              </CardContent>
            </Card>
          </div>

          {error && (
            <Card className="border-accent/45 bg-coral-soft/60">
              <CardContent className="py-3 text-sm text-ink-coral" role="alert">
                {error}
              </CardContent>
            </Card>
          )}

          {scanning && !report ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
                <p className="text-sm font-semibold text-ink">
                  Scanning {repository.full_name}...
                </p>
                <p className="text-xs text-ink-secondary">
                  Checking source files for security threats, unsafe patterns, and bugs.
                </p>
              </CardContent>
            </Card>
          ) : report ? (
            <Card>
              <CardHeader className="border-b border-border-subtle pb-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-base">Scan Report</CardTitle>
                    <CardDescription className="text-xs">
                      Completed in {(report.duration_ms / 1000).toFixed(2)}s
                      {report.ai_used && report.ai_model
                        ? ` · Static rules + ${report.ai_model}`
                        : " · Static security & bug rules"}
                    </CardDescription>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(["all", "critical", "warning", "suggestion"] as SeverityFilter[]).map(
                      (level) => (
                        <button
                          key={level}
                          type="button"
                          onClick={() => setFilter(level)}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-medium capitalize transition-colors cursor-pointer ${
                            filter === level
                              ? "border-primary bg-lavender-soft text-ink-primary"
                              : "border-border-subtle bg-surface text-ink-secondary hover:text-ink"
                          }`}
                        >
                          {level}
                        </button>
                      )
                    )}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-3 pt-4">
                {visibleFindings.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 py-8 text-center">
                    <CheckCircle2 className="h-8 w-8 text-ink-mint" aria-hidden="true" />
                    <p className="text-sm font-semibold text-ink">
                      {report.summary.total === 0
                        ? `No bugs or threats detected across ${report.files_scanned} scanned files`
                        : `No ${filter} findings in this scan`}
                    </p>
                    <p className="text-xs text-ink-secondary">
                      All scanned files passed the active static and security checks.
                    </p>
                  </div>
                ) : (
                  visibleFindings.map((finding) => {
                    const style = SEVERITY_STYLES[finding.severity];
                    return (
                      <div
                        key={finding.id}
                        className={`rounded-xl border bg-surface-elevated p-4 space-y-2 ${style.card}`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant={style.badge}>{style.label}</Badge>
                            <Badge variant="muted">{finding.category}</Badge>
                            <span className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-surface px-2 py-0.5 text-[11px] text-ink-secondary">
                              {finding.source === "ai" ? (
                                <>
                                  <Sparkles className="h-3 w-3 text-primary" aria-hidden="true" />
                                  Ollama AI
                                </>
                              ) : (
                                finding.rule_id
                              )}
                            </span>
                            <h3 className="text-sm font-semibold text-ink">{finding.title}</h3>
                          </div>

                          <span className="inline-flex items-center gap-1 font-mono text-xs text-ink-primary">
                            <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
                            {finding.file_path}
                            {finding.line_number ? `:${finding.line_number}` : ""}
                          </span>
                        </div>

                        <p className="text-xs text-ink-secondary">{finding.description}</p>

                        {finding.snippet && (
                          <pre className="overflow-x-auto rounded-lg border border-border-subtle bg-surface px-3 py-2 font-mono text-[11px] text-ink">
                            {finding.snippet}
                          </pre>
                        )}

                        <p className="text-xs text-ink-mint">
                          <strong className="font-semibold">Fix: </strong>
                          {finding.recommendation}
                        </p>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>
          ) : null}
        </>
      )}
    </div>
  );
}
