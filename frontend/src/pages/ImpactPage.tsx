import { Link } from "react-router-dom";
import { Activity, ArrowRight, Code2 } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const RISK_LEVELS = [
  {
    label: "Low impact",
    detail: "Isolated file or leaf helper with no detected downstream callers.",
    tint: "bg-mint-soft border-success/40 text-ink-mint",
  },
  {
    label: "Moderate impact",
    detail: "Shared utility imported by a small group of modules or routes.",
    tint: "bg-butter-soft border-warning/70 text-ink-butter",
  },
  {
    label: "High impact",
    detail: "Core contract, schema, or API entrypoint used across multiple layers.",
    tint: "bg-coral-soft border-accent/45 text-ink-coral",
  },
];

export function ImpactPage() {
  return (
    <div className="space-y-6 animate-soft-enter">
      <PageHeader
        title="Impact Simulator"
        description="Understand which files and functions might be affected before you change a single line of code."
        badge={<Badge variant="warning">Scheduled for Phase 7</Badge>}
      />

      <div className="grid gap-4 md:grid-cols-3">
        {RISK_LEVELS.map((item) => (
          <div key={item.label} className={`rounded-xl border p-4 ${item.tint}`}>
            <p className="text-sm font-bold">{item.label}</p>
            <p className="mt-1 text-xs leading-relaxed opacity-90">{item.detail}</p>
          </div>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Activity className="h-4 w-4 text-primary" aria-hidden="true" />
            How impact tracing will work
          </CardTitle>
          <CardDescription>
            Built on real cross-file dependency chains rather than guesswork. Any uncertain link
            will always be labeled clearly.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-ink">
            <span className="rounded-lg bg-lavender px-3 py-1.5 text-ink-primary">Selected file</span>
            <ArrowRight className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            <span className="rounded-lg bg-sky-soft px-3 py-1.5 text-ink-secondary-brand">
              Direct imports &amp; callers
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            <span className="rounded-lg bg-butter-soft px-3 py-1.5 text-ink-butter">
              Downstream ripple
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            <span className="rounded-lg bg-mint-soft px-3 py-1.5 text-ink-mint">
              Plain-language summary
            </span>
          </div>

          <Button asChild size="sm" variant="secondary">
            <Link to="/explorer">
              <Code2 className="h-4 w-4" aria-hidden="true" />
              Explore repository files
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
