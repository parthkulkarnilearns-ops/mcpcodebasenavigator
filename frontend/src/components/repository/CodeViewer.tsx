import { useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  FileWarning,
  Moon,
  ShieldCheck,
  Sun,
  Terminal,
} from "lucide-react";
import type { FileContentResponse } from "@/lib/types";
import { formatBytes } from "@/lib/utils";
import { highlightLine } from "@/lib/highlight";
import { useRepository } from "@/context/RepositoryContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface CodeViewerProps {
  file: FileContentResponse;
  onInspectViaMcp?: (path: string) => void;
}

export function CodeViewer({ file, onInspectViaMcp }: CodeViewerProps) {
  const { notify } = useRepository();
  const [copied, setCopied] = useState(false);
  const [darkEditor, setDarkEditor] = useState(false);

  const handleCopy = async () => {
    if (!file.content) return;
    try {
      await navigator.clipboard.writeText(file.content);
      setCopied(true);
      notify(`Copied ${file.name} to clipboard`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in restricted browser contexts
    }
  };

  const lines = file.content ? file.content.split("\n") : [];

  return (
    <div className="flex h-full flex-col overflow-hidden bg-surface">
      {/* File Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-surface-elevated px-4 py-3">
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate font-mono text-sm font-semibold text-ink">{file.path}</span>
            {file.language && <Badge variant="blue">{file.language}</Badge>}
            {file.cached && <Badge variant="muted">Cached</Badge>}
          </div>
          <p className="text-xs text-ink-muted">
            {formatBytes(file.size)} · {file.line_count.toLocaleString()} lines · branch{" "}
            <span className="font-mono text-ink-secondary">{file.ref}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {!file.is_binary && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDarkEditor((prev) => !prev)}
              title={darkEditor ? "Switch editor to light paper theme" : "Switch editor to dark theme"}
            >
              {darkEditor ? (
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{darkEditor ? "Light" : "Dark"}</span>
            </Button>
          )}
          {onInspectViaMcp && (
            <Button variant="soft" size="sm" onClick={() => onInspectViaMcp(file.path)}>
              <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
              Inspect via MCP
            </Button>
          )}
          {!file.is_binary && file.content !== null && (
            <Button variant="secondary" size="sm" onClick={handleCopy}>
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy
                </>
              )}
            </Button>
          )}
          {file.html_url && (
            <Button asChild variant="ghost" size="sm">
              <a href={file.html_url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                GitHub
              </a>
            </Button>
          )}
        </div>
      </div>

      {/* Read-only notice */}
      <div className="flex items-center gap-2 border-b border-border-subtle bg-mint-soft/60 px-4 py-1.5 text-[11px] text-ink-mint">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          Read-only view — syntax highlighted safely as plain text without executing repository code.
        </span>
      </div>

      {/* Code Canvas */}
      {file.is_binary ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-butter-soft text-ink-butter">
            <FileWarning className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-ink">Binary file preview skipped</p>
          <p className="max-w-sm text-xs leading-relaxed text-ink-secondary">
            {file.name} ({formatBytes(file.size)}) looks like a binary asset. Use the GitHub link
            above to view or download it directly.
          </p>
        </div>
      ) : (
        <div
          className={`flex-1 overflow-auto font-mono text-[12.5px] leading-[1.65] transition-colors ${
            darkEditor ? "bg-[#1e2738] text-[#e6ecf5]" : "bg-code-bg text-code-ink"
          }`}
        >
          <table className="w-full border-collapse">
            <tbody>
              {lines.map((line, index) => (
                <tr
                  key={index}
                  className={darkEditor ? "hover:bg-white/5" : "hover:bg-lavender-soft/60"}
                >
                  <td
                    aria-hidden="true"
                    className={`w-12 select-none border-r px-3 text-right align-top text-[11px] ${
                      darkEditor
                        ? "border-white/10 bg-[#182030] text-[#7b8aa6]"
                        : "border-border-subtle bg-code-gutter text-ink-muted"
                    }`}
                  >
                    {index + 1}
                  </td>
                  <td className="whitespace-pre px-4 align-top">
                    {highlightLine(line, file.language, darkEditor)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
