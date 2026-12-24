import { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  FileCode2,
  FileJson,
  FileText,
  Folder,
  FolderOpen,
  Search,
} from "lucide-react";
import type { TreeEntry } from "@/lib/types";
import { cn, formatBytes } from "@/lib/utils";
import { Input } from "@/components/ui/input";

interface TreeNode {
  entry: TreeEntry;
  children: TreeNode[];
}

function buildHierarchy(entries: TreeEntry[]): TreeNode[] {
  const rootNodes: TreeNode[] = [];
  const map = new Map<string, TreeNode>();

  for (const entry of entries) {
    map.set(entry.path, { entry, children: [] });
  }

  for (const entry of entries) {
    const node = map.get(entry.path)!;
    const lastSlash = entry.path.lastIndexOf("/");
    if (lastSlash === -1) {
      rootNodes.push(node);
    } else {
      const parentPath = entry.path.slice(0, lastSlash);
      const parent = map.get(parentPath);
      if (parent) {
        parent.children.push(node);
      } else {
        rootNodes.push(node);
      }
    }
  }

  const sortNodes = (nodes: TreeNode[]) => {
    nodes.sort((a, b) => {
      if (a.entry.type === "dir" && b.entry.type !== "dir") return -1;
      if (a.entry.type !== "dir" && b.entry.type === "dir") return 1;
      return a.entry.name.localeCompare(b.entry.name);
    });
    for (const node of nodes) {
      if (node.children.length > 0) sortNodes(node.children);
    }
  };
  sortNodes(rootNodes);
  return rootNodes;
}

function getFileIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.endsWith(".json") || lower.endsWith(".yaml") || lower.endsWith(".yml") || lower.endsWith(".toml")) {
    return <FileJson className="h-4 w-4 shrink-0 text-ink-butter" aria-hidden="true" />;
  }
  if (lower.endsWith(".md") || lower.endsWith(".txt") || lower.startsWith("license")) {
    return <FileText className="h-4 w-4 shrink-0 text-ink-coral" aria-hidden="true" />;
  }
  return <FileCode2 className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />;
}

interface FileTreeProps {
  entries: TreeEntry[];
  selectedPath: string | null;
  onSelectFile: (entry: TreeEntry) => void;
}

export function FileTree({ entries, selectedPath, onSelectFile }: FileTreeProps) {
  const [filter, setFilter] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    for (const entry of entries) {
      if (entry.type === "dir" && !entry.path.includes("/")) {
        if (["src", "app", "backend", "frontend", "lib", "packages"].includes(entry.name.toLowerCase())) {
          initial.add(entry.path);
        }
      }
    }
    return initial;
  });

  const normalizedFilter = filter.trim().toLowerCase();
  const hierarchy = useMemo(() => buildHierarchy(entries), [entries]);

  const filteredFiles = useMemo(() => {
    if (!normalizedFilter) return null;
    return entries.filter((entry) => entry.path.toLowerCase().includes(normalizedFilter));
  }, [entries, normalizedFilter]);

  const toggleFolder = (path: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const renderNode = (node: TreeNode, depth: number) => {
    const { entry } = node;
    const isDir = entry.type === "dir";
    const isOpen = expanded.has(entry.path);
    const isSelected = selectedPath === entry.path;

    return (
      <div key={entry.path} role="treeitem" aria-expanded={isDir ? isOpen : undefined}>
        <button
          type="button"
          onClick={() => (isDir ? toggleFolder(entry.path) : onSelectFile(entry))}
          style={{ paddingLeft: `${depth * 14 + 10}px` }}
          className={cn(
            "group flex w-full items-center gap-2 rounded-lg py-1.5 pr-2.5 text-left text-xs transition-colors",
            isSelected
              ? "bg-lavender font-semibold text-ink-primary"
              : "text-ink-secondary hover:bg-surface-hover hover:text-ink"
          )}
        >
          {isDir ? (
            <>
              {isOpen ? (
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
              )}
              {isOpen ? (
                <FolderOpen className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              ) : (
                <Folder className="h-4 w-4 shrink-0 text-primary/80" aria-hidden="true" />
              )}
            </>
          ) : (
            <>
              <span className="inline-block w-3.5 shrink-0" aria-hidden="true" />
              {getFileIcon(entry.name)}
            </>
          )}
          <span className="min-w-0 flex-1 truncate font-mono">{entry.name}</span>
          {!isDir && entry.size !== null && (
            <span className="hidden text-[10px] text-ink-muted group-hover:inline">
              {formatBytes(entry.size)}
            </span>
          )}
        </button>

        {isDir && isOpen && node.children.length > 0 && (
          <div role="group">
            {node.children.map((child) => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex h-full flex-col bg-surface">
      <div className="border-b border-border-subtle bg-surface-elevated p-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-ink-muted"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Find a file or folder..."
            aria-label="Filter repository files"
            className="h-9 bg-surface pl-8 text-xs"
          />
        </div>
      </div>

      <div role="tree" aria-label="Repository files" className="flex-1 overflow-y-auto p-2">
        {filteredFiles ? (
          filteredFiles.length === 0 ? (
            <p className="px-3 py-8 text-center text-xs text-ink-muted">
              Nothing matches &ldquo;{filter}&rdquo;.
            </p>
          ) : (
            <div className="space-y-0.5">
              {filteredFiles.map((entry) => (
                <button
                  key={entry.path}
                  type="button"
                  onClick={() => (entry.type === "dir" ? toggleFolder(entry.path) : onSelectFile(entry))}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors",
                    selectedPath === entry.path
                      ? "bg-lavender font-semibold text-ink-primary"
                      : "text-ink-secondary hover:bg-surface-hover hover:text-ink"
                  )}
                >
                  {entry.type === "dir" ? (
                    <Folder className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  ) : (
                    getFileIcon(entry.name)
                  )}
                  <span className="truncate font-mono">{entry.path}</span>
                </button>
              ))}
            </div>
          )
        ) : (
          <div className="space-y-0.5">{hierarchy.map((node) => renderNode(node, 0))}</div>
        )}
      </div>
    </div>
  );
}
