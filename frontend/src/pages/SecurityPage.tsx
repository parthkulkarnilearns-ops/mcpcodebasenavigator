import { Link } from "react-router-dom";
import { CheckCircle2, Clock3, Lock, ShieldCheck } from "lucide-react";
import { useRepository } from "@/context/RepositoryContext";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function SecurityPage() {
  const { health } = useRepository();

  const activeControls = [
    {
      title: "Backend-only credentials",
      detail: "GITHUB_TOKEN lives exclusively in backend environment variables and is never sent to the browser.",
      status: health?.github_token_configured ? "Token set" : "Public mode",
    },
    {
      title: "Read-only repository access",
      detail: "Every FastAPI endpoint and MCP tool only reads metadata, directories, and source files.",
      status: "Enforced",
    },
    {
      title: "Path-traversal protection",
      detail: "Owner names, repository names, git refs, and file paths are validated against '..', null bytes, and absolute paths.",
      status: "Enforced",
    },
    {
      title: "Untrusted content isolation",
      detail: "Files are capped at 512 KB, checked for binary bytes, rendered as escaped text, and never executed.",
      status: "Enforced",
    },
  ];

  const plannedChecks = [
    "Static secret detection across repository files",
    "Dependency vulnerability & advisory audit (CVEs)",
    "Prompt-injection hardening for AI retrieval pipelines",
    "Explicit user confirmation before any future write action",
  ];

  return (
    <div className="space-y-6 animate-soft-enter">
      <PageHeader
        title="Security Center"
        description="A transparent view of the protections active right now and the code-scanning checks coming in later phases."
        badge={<Badge variant="success">Read-only workspace</Badge>}
      />

      <div className="rounded-2xl border border-success/30 bg-mint-soft p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface text-success shadow-xs">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold text-ink">All Phase 1 guardrails are active</h2>
              <p className="mt-0.5 text-sm text-ink-mint">
                Repository files are treated as untrusted data and are never executed on your machine.
              </p>
            </div>
          </div>
          <Button asChild variant="secondary" size="sm">
            <Link to="/settings">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Inspect MCP Tools
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {activeControls.map((control) => (
          <Card key={control.title}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                  {control.title}
                </CardTitle>
                <Badge variant="success">{control.status}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-xs leading-relaxed">
                {control.detail}
              </CardDescription>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-base">Planned security scanning</CardTitle>
            <Badge variant="warning">
              <Clock3 className="h-3 w-3" aria-hidden="true" />
              Phase 4
            </Badge>
          </div>
          <CardDescription>
            Automated vulnerability scanning is not run yet in Phase 1, so no synthetic scores or fake warnings are displayed.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {plannedChecks.map((item) => (
              <li
                key={item}
                className="flex items-center gap-2.5 rounded-lg border border-border-subtle bg-surface-elevated px-3.5 py-2.5 text-xs text-ink-secondary"
              >
                <span className="h-2 w-2 shrink-0 rounded-full bg-warning" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
