import { useState } from "react";
import { ArrowRight, Database, FolderGit2, Globe, Network, Server, Terminal } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface PipelineNode {
  id: string;
  label: string;
  role: string;
  description: string;
  tech: string[];
  colorClass: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PLATFORM_NODES: PipelineNode[] = [
  {
    id: "frontend",
    label: "React Studio",
    role: "Client Interface",
    description:
      "Warm, approachable workspace for connecting repositories, reading code safely, and invoking live MCP tools.",
    tech: ["React 19", "TypeScript", "Vite", "Tailwind CSS"],
    colorClass: "border-primary/40 bg-lavender-soft text-ink-primary",
    icon: Globe,
  },
  {
    id: "api",
    label: "FastAPI Layer",
    role: "REST & Validation",
    description:
      "Validates every owner, repo, ref, and file path, handles errors consistently, and serves cached GitHub data.",
    tech: ["FastAPI", "Pydantic", "TTL Cache"],
    colorClass: "border-secondary/40 bg-sky-soft text-ink-secondary-brand",
    icon: Server,
  },
  {
    id: "mcp",
    label: "FastMCP Server",
    role: "Protocol Layer",
    description:
      "Genuine official MCP Python SDK server exposing 4 validated read-only tools over stdio and HTTP inspection.",
    tech: ["MCP Python SDK", "stdio transport", "JSON Schema"],
    colorClass: "border-success/40 bg-mint-soft text-ink-mint",
    icon: Terminal,
  },
  {
    id: "github",
    label: "GitHub API",
    role: "External Source",
    description:
      "Supplies live repository metadata, language breakdowns, recursive Git trees, and file contents in read-only mode.",
    tech: ["PyGithub", "REST v3", "Rate-limit aware"],
    colorClass: "border-accent/45 bg-coral-soft text-ink-coral",
    icon: FolderGit2,
  },
  {
    id: "planned-db",
    label: "AST & Vector Store",
    role: "Coming in Phases 2–3",
    description:
      "Will store Tree-sitter parsed symbols, dependency edges, and semantic embeddings for any connected repository.",
    tech: ["Tree-sitter", "PostgreSQL", "ChromaDB"],
    colorClass: "border-warning/80 bg-butter-soft text-ink-butter",
    icon: Database,
  },
];

export function ArchitecturePage() {
  const [selectedId, setSelectedId] = useState<string>("mcp");
  const activeNode = PLATFORM_NODES.find((node) => node.id === selectedId) ?? PLATFORM_NODES[0];

  return (
    <div className="space-y-6 animate-soft-enter">
      <PageHeader
        title="Architecture Explorer"
        description="Interactive map of the live Phase 1 platform architecture. Per-repository AST dependency graphs arrive in Phase 3."
        badge={<Badge variant="warning">Repo graphs in Phase 3</Badge>}
      />

      {/* Interactive Node Canvas */}
      <Card className="bg-paper-dots">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Network className="h-4 w-4 text-primary" aria-hidden="true" />
            Live Platform Flow (click any node to inspect)
          </CardTitle>
          <CardDescription>
            Shows how requests travel safely from your browser through FastAPI and MCP to GitHub.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap items-center justify-center gap-3">
            {PLATFORM_NODES.slice(0, 4).map((node, idx) => {
              const Icon = node.icon;
              const isSelected = node.id === selectedId;
              return (
                <div key={node.id} className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedId(node.id)}
                    className={`flex w-44 flex-col items-start gap-2 rounded-xl border-2 p-4 text-left transition-all cursor-pointer ${node.colorClass} ${
                      isSelected ? "shadow-card-hover ring-2 ring-primary/30" : "opacity-90 hover:opacity-100"
                    }`}
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface shadow-xs">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-ink">{node.label}</p>
                      <p className="text-[11px] opacity-85">{node.role}</p>
                    </div>
                  </button>
                  {idx < 3 && (
                    <ArrowRight className="hidden h-4 w-4 shrink-0 text-ink-muted md:block" aria-hidden="true" />
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setSelectedId("planned-db")}
              className={`flex w-full max-w-md items-center gap-3 rounded-xl border-2 border-dashed p-3.5 text-left transition-all cursor-pointer ${PLATFORM_NODES[4].colorClass} ${
                selectedId === "planned-db" ? "shadow-card-hover ring-2 ring-warning/50" : "opacity-90 hover:opacity-100"
              }`}
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface">
                <Database className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-bold text-ink">{PLATFORM_NODES[4].label}</p>
                <p className="text-xs opacity-85">{PLATFORM_NODES[4].role}</p>
              </div>
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Selected Node Detail Panel */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>{activeNode.label}</CardTitle>
            <Badge variant={activeNode.id === "planned-db" ? "warning" : "success"}>
              {activeNode.id === "planned-db" ? "Planned · Phase 2–3" : "Active in Phase 1"}
            </Badge>
          </div>
          <CardDescription>{activeNode.description}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {activeNode.tech.map((item) => (
            <span
              key={item}
              className="rounded-full border border-border-subtle bg-surface-elevated px-3 py-1 font-mono text-xs text-ink"
            >
              {item}
            </span>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
