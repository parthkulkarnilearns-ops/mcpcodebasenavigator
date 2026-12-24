import { Link } from "react-router-dom";
import { Code2, MessageCircle, Sparkles } from "lucide-react";
import { useRepository } from "@/context/RepositoryContext";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const EXAMPLE_QUESTIONS = [
  "Explain the architecture of this project in plain language.",
  "Where is authentication implemented?",
  "How does the frontend talk to the backend?",
  "Which files depend on the main router?",
  "Walk me through this file line by line.",
];

export function ChatPage() {
  const { repository } = useRepository();

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-soft-enter">
      <PageHeader
        title="Ask Your Codebase"
        description="A friendly conversational space for asking questions about how a repository works, grounded in real file references."
        badge={<Badge variant="default">Scheduled for Phase 6</Badge>}
      />

      <Card className="overflow-hidden">
        <div className="border-b border-border-subtle bg-lavender-soft p-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-surface text-primary shadow-xs">
            <MessageCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-ink">
            {repository ? `Chat about ${repository.full_name}` : "Repository Q&A is on the roadmap"}
          </h2>
          <p className="mx-auto mt-1.5 max-w-xl text-sm text-ink-secondary">
            To avoid pretending an LLM is connected, chat input will turn on in Phase 6 once
            hybrid retrieval (Tree-sitter + embeddings) and your preferred model provider are configured.
          </p>
        </div>

        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
            Questions you&apos;ll be able to ask
          </CardTitle>
          <CardDescription className="text-xs">
            Every answer will cite exact file paths and treat repository contents as untrusted input.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-2">
            {EXAMPLE_QUESTIONS.map((q) => (
              <div
                key={q}
                className="rounded-xl border border-border-subtle bg-surface-elevated px-3.5 py-2.5 text-xs text-ink-secondary"
              >
                &ldquo;{q}&rdquo;
              </div>
            ))}
          </div>

          <div className="pt-2">
            <Button asChild size="sm">
              <Link to="/explorer">
                <Code2 className="h-4 w-4" aria-hidden="true" />
                Read files in Code Intelligence
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
