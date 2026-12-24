import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bot,
  Box,
  Code2,
  FileCode2,
  FolderGit2,
  FolderTree,
  GitBranch,
  Globe,
  Layers,
  Loader2,
  Network,
  Server,
  Sparkles,
  Terminal,
} from "lucide-react";
import { useRepository } from "@/context/RepositoryContext";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { TreeEntry } from "@/lib/types";

interface ModuleNode {
  id: string;
  name: string;
  kind: "directory" | "root";
  fileCount: number;
  dirCount: number;
  sampleFiles: string[];
  role: string;
  tone: string;
}

interface PlatformNode {
  id: string;
  label: string;
  role: string;
  summary: string;
  tone: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PLATFORM_NODES: PlatformNode[] = [
  {
    id: "frontend",
    label: "React Studio",
    role: "UI & Explorer",
    summary: "Interactive repository browser, MCP inspector, and local agent chat.",
    tone: "border-primary/35 bg-lavender-soft/75 text-ink-primary",
    icon: Globe,
  },
  {
    id: "api",
    label: "FastAPI",
    role: "REST & Security",
    summary: "Validates inputs, caches GitHub calls, and serves `/api/v1` endpoints.",
    tone: "border-secondary/35 bg-sky-soft/75 text-ink-secondary-brand",
    icon: Server,
  },
  {
    id: "agent",
    label: "Ollama Agent",
    role: "Local Reasoning",
    summary: "Runs tool-calling loops locally via Ollama to answer codebase questions.",
    tone: "border-primary/35 bg-lavender-soft/75 text-ink-primary",
    icon: Bot,
  },
  {
    id: "mcp",
    label: "FastMCP",
    role: "4 Read-Only Tools",
    summary: "Official MCP Python SDK server exposing validated repository tools.",
    tone: "border-success/35 bg-mint-soft/75 text-ink-mint",
    icon: Terminal,
  },
  {
    id: "github",
    label: "GitHub API",
    role: "Live Source",
    summary: "Provides metadata, language stats, Git trees, and text files.",
    tone: "border-accent/40 bg-coral-soft/75 text-ink-coral",
    icon: FolderGit2,
  },
];

const MODULE_TONES = [
  "border-primary/35 bg-lavender-soft/70 text-ink-primary",
  "border-secondary/35 bg-sky-soft/70 text-ink-secondary-brand",
  "border-success/35 bg-mint-soft/70 text-ink-mint",
  "border-accent/35 bg-coral-soft/70 text-ink-coral",
  "border-warning/60 bg-butter-soft/70 text-ink-butter",
];

function inferModuleRole(name: string): string {
  const lower = name.toLowerCase();
  if (["src", "app", "lib", "core", "pkg"].includes(lower)) return "Core source";
  if (["frontend", "client", "web", "ui", "pages", "components"].includes(lower)) return "Frontend UI";
  if (["backend", "server", "api", "services", "routes"].includes(lower)) return "Backend API";
  if (["test", "tests", "__tests__", "spec"].includes(lower)) return "Test suite";
  if (["docs", "doc", "documentation"].includes(lower)) return "Documentation";
  if ([".github", "ci", "scripts", "infra", "docker"].includes(lower)) return "Tooling & CI";
  if (lower === "(root)") return "Root config";
  return "Module";
}

function buildModuleNodes(entries: TreeEntry[]): ModuleNode[] {
  const groups = new Map<
    string,
    { kind: "directory" | "root"; fileCount: number; dirCount: number; sampleFiles: string[] }
  >();

  for (const entry of entries) {
    const parts = entry.path.split("/");
    const isRootFile = parts.length === 1 && entry.type === "file";
    const key = isRootFile ? "(root)" : parts[0];

    let bucket = groups.get(key);
    if (!bucket) {
      bucket = {
        kind: isRootFile ? "root" : "directory",
        fileCount: 0,
        dirCount: 0,
        sampleFiles: [],
      };
      groups.set(key, bucket);
    }

    if (entry.type === "file") {
      bucket.fileCount += 1;
      if (bucket.sampleFiles.length < 5) {
        bucket.sampleFiles.push(entry.path);
      }
    } else if (entry.type === "dir" && parts.length > 1) {
      bucket.dirCount += 1;
    }
  }

  return Array.from(groups.entries())
    .sort((a, b) => {
      if (a[0] === "(root)") return 1;
      if (b[0] === "(root)") return -1;
      return b[1].fileCount - a[1].fileCount;
    })
    .slice(0, 8)
    .map(([name, info], idx) => ({
      id: name,
      name,
      kind: info.kind,
      fileCount: info.fileCount,
      dirCount: info.dirCount,
      sampleFiles: info.sampleFiles,
      role: inferModuleRole(name),
      tone: MODULE_TONES[idx % MODULE_TONES.length],
    }));
}

export function ArchitecturePage() {
  const { repository, languages, tree, loadingTree, loadTree } = useRepository();
  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(null);
  const [selectedPlatformId, setSelectedPlatformId] = useState<string>("mcp");

  useEffect(() => {
    if (repository && !tree && !loadingTree) {
      const [owner, repo] = repository.full_name.split("/");
      if (owner && repo) {
        void loadTree(owner, repo, repository.default_branch);
      }
    }
  }, [repository, tree, loadingTree, loadTree]);

  const moduleNodes = useMemo(
    () => (tree ? buildModuleNodes(tree.entries) : []),
    [tree]
  );

  const activeModule = useMemo(() => {
    if (moduleNodes.length === 0) return null;
    return moduleNodes.find((m) => m.id === selectedModuleId) ?? moduleNodes[0];
  }, [moduleNodes, selectedModuleId]);

  const activePlatform =
    PLATFORM_NODES.find((node) => node.id === selectedPlatformId) ?? PLATFORM_NODES[0];

  const totalFiles = useMemo(
    () => (tree ? tree.entries.filter((e) => e.type === "file").length : 0),
    [tree]
  );

  const repoBrief = useMemo(() => {
    if (!repository) return "";
    if (repository.description?.trim()) return repository.description.trim();
    const topLangs = languages.slice(0, 2).map((l) => l.name).join(" & ");
    const topDirs = moduleNodes
      .filter((m) => m.kind === "directory")
      .slice(0, 3)
      .map((m) => `${m.name}/`)
      .join(", ");
    const langPart = topLangs ? `${topLangs} repository` : "Repository";
    const structPart = topDirs ? ` organized across ${topDirs}` : "";
    const countPart = totalFiles > 0 ? ` (${totalFiles} files)` : "";
    return `${langPart}${structPart}${countPart}.`;
  }, [repository, languages, moduleNodes, totalFiles]);

  return (
    <div className="mx-auto max-w-5xl space-y-5 animate-soft-enter">
      <PageHeader
        title="Architecture Explorer"
        description="Visual structure of your connected repository and the live MCP platform pipeline."
        badge={
          repository ? (
            <Badge variant="success">{repository.full_name}</Badge>
          ) : (
            <Badge variant="default">Platform Overview</Badge>
          )
        }
      />

      {/* Connected Repository Brief + Visual Module Map */}
      {repository ? (
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-border-subtle bg-surface-elevated/60 pb-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
                    {repository.full_name}
                  </CardTitle>
                  <Badge variant="muted">
                    <GitBranch className="h-3 w-3" aria-hidden="true" />
                    {repository.default_branch}
                  </Badge>
                  {repository.license_name && (
                    <Badge variant="muted">{repository.license_name}</Badge>
                  )}
                </div>
                <CardDescription className="max-w-2xl text-sm text-ink-secondary">
                  {repoBrief}
                </CardDescription>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {languages.slice(0, 4).map((lang) => (
                  <span
                    key={lang.name}
                    className="rounded-full border border-border-subtle bg-surface px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary"
                  >
                    {lang.name} {lang.percentage.toFixed(0)}%
                  </span>
                ))}
              </div>
            </div>
          </CardHeader>

          <CardContent className="bg-paper-dots p-5 space-y-5">
            {loadingTree ? (
              <div className="flex items-center justify-center gap-2 py-10 text-xs text-ink-secondary">
                <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
                <span>Mapping repository modules...</span>
              </div>
            ) : moduleNodes.length > 0 ? (
              <>
                {/* Root Hub */}
                <div className="flex flex-col items-center">
                  <div className="inline-flex items-center gap-2.5 rounded-2xl border border-primary/30 bg-surface px-4 py-2.5 shadow-xs">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-lavender-soft text-primary">
                      <FolderGit2 className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-ink">{repository.name}</p>
                      <p className="text-[11px] text-ink-muted">
                        {totalFiles} files · {moduleNodes.length} top-level areas
                      </p>
                    </div>
                  </div>
                  <div className="h-4 w-px bg-border-strong" aria-hidden="true" />
                  <div className="h-px w-3/4 max-w-xl bg-border-subtle" aria-hidden="true" />
                </div>

                {/* Module Nodes Grid */}
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {moduleNodes.map((mod) => {
                    const isSelected = activeModule?.id === mod.id;
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => setSelectedModuleId(mod.id)}
                        className={`group flex flex-col justify-between rounded-xl border p-3.5 text-left transition-all cursor-pointer ${mod.tone} ${
                          isSelected
                            ? "ring-2 ring-primary/35 shadow-card-hover -translate-y-0.5"
                            : "opacity-90 hover:opacity-100 hover:-translate-y-0.5"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-ink truncate">
                            {mod.kind === "root" ? (
                              <Box className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            ) : (
                              <FolderTree className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            )}
                            {mod.name}
                          </span>
                          <span className="rounded-md bg-surface/80 px-1.5 py-0.5 text-[10px] font-semibold text-ink-secondary">
                            {mod.fileCount}
                          </span>
                        </div>
                        <p className="mt-2 text-[11px] opacity-85">{mod.role}</p>
                      </button>
                    );
                  })}
                </div>

                {/* Brief Selected Module Strip */}
                {activeModule && (
                  <div className="flex flex-col gap-3 rounded-xl border border-border-subtle bg-surface p-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <Layers className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                        <span className="font-mono text-xs font-semibold text-ink">
                          {activeModule.name}
                        </span>
                        <span className="text-xs text-ink-muted">
                          {activeModule.role} · {activeModule.fileCount} files
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {activeModule.sampleFiles.map((file) => (
                          <span
                            key={file}
                            className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-surface-elevated px-2 py-0.5 font-mono text-[11px] text-ink-secondary"
                          >
                            <FileCode2 className="h-3 w-3 text-primary" aria-hidden="true" />
                            {file}
                          </span>
                        ))}
                      </div>
                    </div>
                    <Button asChild size="sm" variant="secondary" className="shrink-0">
                      <Link to="/explorer">
                        <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Open Explorer
                      </Link>
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <p className="py-6 text-center text-xs text-ink-muted">
                No file tree entries available for this repository.
              </p>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-between gap-3 py-6 text-center sm:flex-row sm:text-left">
            <div>
              <p className="text-sm font-semibold text-ink">No repository connected yet</p>
              <p className="text-xs text-ink-secondary">
                Connect a public GitHub repo to visualize its modules and summary here.
              </p>
            </div>
            <Button asChild size="sm">
              <Link to="/connect">Connect Repository</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Compact Platform Pipeline */}
      <Card className="overflow-hidden">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Network className="h-4 w-4 text-primary" aria-hidden="true" />
            Platform Request Flow
          </CardTitle>
          <CardDescription className="text-xs">
            Click a layer to see its role in the read-only MCP pipeline.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {PLATFORM_NODES.map((node, idx) => {
              const Icon = node.icon;
              const isSelected = node.id === selectedPlatformId;
              return (
                <div key={node.id} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedPlatformId(node.id)}
                    className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer ${node.tone} ${
                      isSelected ? "ring-2 ring-primary/30 shadow-xs" : "opacity-85 hover:opacity-100"
                    }`}
                  >
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface shadow-xs">
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-ink">{node.label}</p>
                      <p className="text-[10px] opacity-85">{node.role}</p>
                    </div>
                  </button>
                  {idx < PLATFORM_NODES.length - 1 && (
                    <ArrowRight className="hidden h-3.5 w-3.5 shrink-0 text-ink-muted md:block" aria-hidden="true" />
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-3 rounded-lg border border-border-subtle bg-surface-elevated px-3.5 py-2 text-xs">
            <div>
              <span className="font-semibold text-ink">{activePlatform.label}: </span>
              <span className="text-ink-secondary">{activePlatform.summary}</span>
            </div>
            <Badge variant="success" className="shrink-0">Active</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
