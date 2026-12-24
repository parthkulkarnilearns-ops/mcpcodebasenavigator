import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Clock3, Code2, FolderGit2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface PhaseRoadmapCardProps {
  icon: React.ReactNode;
  title: string;
  phase: number;
  summary: string;
  plannedCapabilities: string[];
  dependencies: string[];
}

export function PhaseRoadmapCard({
  icon,
  title,
  phase,
  summary,
  plannedCapabilities,
  dependencies,
}: PhaseRoadmapCardProps) {
  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-soft-enter">
      <Card>
        <CardHeader className="space-y-4 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-lavender text-primary">
              {icon}
            </div>
            <Badge variant="warning">
              <Clock3 className="h-3 w-3" aria-hidden="true" />
              Scheduled for Phase {phase}
            </Badge>
          </div>
          <div className="space-y-1.5">
            <CardTitle className="text-2xl font-bold">{title}</CardTitle>
            <CardDescription className="max-w-2xl leading-relaxed">{summary}</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-border-subtle bg-surface-elevated p-4">
              <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-primary">
                Planned Capabilities
              </h4>
              <ul className="space-y-2 text-sm text-ink-secondary">
                {plannedCapabilities.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-success"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-border-subtle bg-surface-elevated p-4">
              <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-secondary-brand">
                Foundation Dependencies
              </h4>
              <ul className="space-y-2 text-sm text-ink-secondary">
                {dependencies.map((dep) => (
                  <li
                    key={dep}
                    className="rounded-lg border border-border-subtle bg-surface px-3 py-2 font-mono text-xs text-ink"
                  >
                    {dep}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button asChild size="sm">
              <Link to="/explorer">
                <Code2 className="h-4 w-4" aria-hidden="true" />
                Open Code Intelligence
              </Link>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link to="/connect">
                <FolderGit2 className="h-4 w-4" aria-hidden="true" />
                My Repositories
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
