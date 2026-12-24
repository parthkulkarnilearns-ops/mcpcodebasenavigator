import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpenText, Check, Copy, Download, Eye, FileCode, FolderGit2 } from "lucide-react";
import { useRepository } from "@/context/RepositoryContext";
import { formatDate, formatNumber } from "@/lib/utils";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function DocumentationPage() {
  const { repository, languages, notify } = useRepository();
  const [mode, setMode] = useState<"preview" | "markdown">("preview");
  const [copied, setCopied] = useState(false);

  const generatedMarkdown = useMemo(() => {
    if (!repository) return "";
    const langLines = languages.length
      ? languages.slice(0, 6).map((l) => `- **${l.name}**: ${l.percentage}%`).join("\n")
      : "- Not reported by GitHub";

    return `# ${repository.full_name}

${repository.description ?? "No description provided on GitHub."}

## Repository Overview

- **Default branch:** \`${repository.default_branch}\`
- **Primary language:** ${repository.primary_language ?? "Not specified"}
- **License:** ${repository.license_name ?? "Not specified"}
- **Visibility:** ${repository.visibility}
- **Stars / Forks:** ${formatNumber(repository.stargazers_count)} / ${formatNumber(repository.forks_count)}
- **Last updated:** ${formatDate(repository.pushed_at)}

## Languages

${langLines}

## Quick Clone

\`\`\`bash
git clone ${repository.html_url}.git
cd ${repository.name}
\`\`\`

## Source Link

Explore on GitHub: ${repository.html_url}

---
*Generated from live GitHub metadata by MCP Codebase Navigator (Phase 1 starter view). Deep AI architecture and API documentation will arrive in Phase 5.*
`;
  }, [repository, languages]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedMarkdown);
      setCopied(true);
      notify("Markdown copied to clipboard");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownload = () => {
    if (!repository) return;
    const blob = new Blob([generatedMarkdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${repository.name}-overview.md`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Downloaded ${repository.name}-overview.md`);
  };

  if (!repository) {
    return (
      <div className="mx-auto max-w-2xl py-8 animate-soft-enter">
        <Card className="bg-lavender-soft/60 text-center">
          <CardHeader className="items-center space-y-3 pt-10">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface text-primary shadow-xs">
              <BookOpenText className="h-6 w-6" aria-hidden="true" />
            </div>
            <CardTitle className="text-xl">Connect a repository to draft documentation</CardTitle>
            <CardDescription className="max-w-md">
              We&apos;ll immediately build a clean Markdown summary from live repository metadata
              that you can preview, copy, or export.
            </CardDescription>
          </CardHeader>
          <CardContent className="pb-10">
            <Button asChild>
              <Link to="/connect">
                <FolderGit2 className="h-4 w-4" aria-hidden="true" />
                Connect a Repository
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-soft-enter">
      <PageHeader
        title="Documentation Studio"
        description="Live Markdown overview generated strictly from GitHub metadata. Full AI-written API & architecture docs arrive in Phase 5."
        badge={<Badge variant="blue">Live starter · Phase 5 full AI</Badge>}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-border-subtle bg-surface p-0.5">
              <button
                type="button"
                onClick={() => setMode("preview")}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  mode === "preview"
                    ? "bg-lavender text-ink-primary"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Preview
              </button>
              <button
                type="button"
                onClick={() => setMode("markdown")}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  mode === "markdown"
                    ? "bg-lavender text-ink-primary"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                <FileCode className="h-3.5 w-3.5" aria-hidden="true" />
                Markdown
              </button>
            </div>
            <Button variant="secondary" size="sm" onClick={() => void handleCopy()}>
              {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy"}
            </Button>
            <Button size="sm" onClick={handleDownload}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export .md
            </Button>
          </div>
        }
      />

      <Card className="mx-auto max-w-4xl">
        <CardContent className="p-6 sm:p-10">
          {mode === "preview" ? (
            <article className="doc-prose">
              <h1>{repository.full_name}</h1>
              <p>{repository.description ?? "No description provided on GitHub."}</p>

              <h2>Repository Overview</h2>
              <ul>
                <li>
                  <strong>Default branch:</strong> <code>{repository.default_branch}</code>
                </li>
                <li>
                  <strong>Primary language:</strong> {repository.primary_language ?? "Not specified"}
                </li>
                <li>
                  <strong>License:</strong> {repository.license_name ?? "Not specified"}
                </li>
                <li>
                  <strong>Visibility:</strong> {repository.visibility}
                </li>
                <li>
                  <strong>Stars / Forks:</strong> {formatNumber(repository.stargazers_count)} /{" "}
                  {formatNumber(repository.forks_count)}
                </li>
                <li>
                  <strong>Last updated:</strong> {formatDate(repository.pushed_at)}
                </li>
              </ul>

              <h2>Languages</h2>
              {languages.length > 0 ? (
                <ul>
                  {languages.slice(0, 6).map((l) => (
                    <li key={l.name}>
                      <strong>{l.name}:</strong> {l.percentage}%
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No language statistics were reported by GitHub.</p>
              )}

              <h2>Quick Clone</h2>
              <pre>{`git clone ${repository.html_url}.git\ncd ${repository.name}`}</pre>

              <p className="border-t border-border-subtle pt-4 text-xs text-ink-muted">
                Generated from live GitHub metadata by MCP Codebase Navigator. Full AI-powered API
                and architecture documentation is scheduled for Phase 5.
              </p>
            </article>
          ) : (
            <pre className="overflow-auto rounded-xl border border-border-subtle bg-code-bg p-5 font-mono text-xs leading-6 text-ink">
              {generatedMarkdown}
            </pre>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
