import { Link } from "react-router-dom";
import { Bug, CheckCircle2, Code2, Info, ShieldAlert } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const SEVERITY_GUIDE = [
  {
    level: "Critical",
    desc: "Potential security risks or crash paths verified by static rules.",
    tint: "bg-coral-soft border-accent/40 text-ink-coral",
    icon: ShieldAlert,
  },
  {
    level: "Warning",
    desc: "Suspicious patterns, risky defaults, or maintainability concerns.",
    tint: "bg-butter-soft border-warning/70 text-ink-butter",
    icon: Bug,
  },
  {
    level: "Suggestion",
    desc: "Optional improvements clearly labeled as AI guidance.",
    tint: "bg-sky-soft border-secondary/35 text-ink-secondary-brand",
    icon: Info,
  },
  {
    level: "Reviewed",
    desc: "Items checked and dismissed safely — code is never auto-edited.",
    tint: "bg-mint-soft border-success/35 text-ink-mint",
    icon: CheckCircle2,
  },
];

export function BugHunterPage() {
  return (
    <div className="space-y-6 animate-soft-enter">
      <PageHeader
        title="Bug Hunter"
        description="Find potential bugs and suspicious patterns with clear severity labels and readable explanations."
        badge={<Badge variant="coral">Scheduled for Phase 4</Badge>}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {SEVERITY_GUIDE.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.level} className={`rounded-xl border p-4 ${item.tint}`}>
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {item.level}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed opacity-90">{item.desc}</p>
            </div>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>No fabricated bug reports</CardTitle>
          <CardDescription>
            Static analysis and AI review pipelines arrive in Phase 4 after Tree-sitter parsing is
            added in Phase 2. Until then, we keep this workspace honest and never display fake issues.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2.5">
          <Button asChild size="sm">
            <Link to="/explorer">
              <Code2 className="h-4 w-4" aria-hidden="true" />
              Inspect code manually
            </Link>
          </Button>
          <Button asChild variant="secondary" size="sm">
            <Link to="/security">View Security Center</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
