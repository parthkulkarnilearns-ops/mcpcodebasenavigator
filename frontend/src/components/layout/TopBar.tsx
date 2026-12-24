import { Link } from "react-router-dom";
import { FolderGit2, Gauge, Menu, Plus, ShieldCheck } from "lucide-react";
import { useRepository } from "@/context/RepositoryContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatusDot } from "@/components/common/StatusDot";

interface TopBarProps {
  onOpenMobile: () => void;
}

export function TopBar({ onOpenMobile }: TopBarProps) {
  const { repository, rateLimit, health, healthError } = useRepository();
  const backendStatus = health ? "online" : healthError ? "offline" : "idle";

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border-subtle bg-surface/95 px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open navigation menu"
          className="rounded-lg border border-border-subtle bg-surface p-2 text-ink-secondary hover:bg-surface-hover hover:text-ink lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        {repository ? (
          <Link
            to="/dashboard"
            className="flex min-w-0 items-center gap-2 rounded-lg border border-border-subtle bg-surface-elevated px-3 py-1.5 transition-colors hover:border-primary/40 hover:bg-lavender-soft"
          >
            <FolderGit2 className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate font-mono text-xs font-semibold text-ink">
              {repository.full_name}
            </span>
            <span className="hidden rounded-md bg-lavender px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-primary sm:inline">
              {repository.default_branch}
            </span>
          </Link>
        ) : (
          <span className="text-xs font-medium text-ink-muted">
            No repository selected yet
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5">
        {rateLimit && (
          <Badge
            variant={rateLimit.remaining < 10 ? "warning" : "muted"}
            className="hidden sm:inline-flex"
            title="GitHub API requests remaining this hour"
          >
            <Gauge className="h-3 w-3" aria-hidden="true" />
            <span className="font-mono">
              {rateLimit.remaining}/{rateLimit.limit}
            </span>
          </Badge>
        )}

        <Link
          to="/settings"
          className="hidden items-center gap-2 rounded-full border border-border-subtle bg-surface-elevated px-3 py-1 text-xs font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink md:inline-flex"
          title={healthError ?? "Backend API and MCP server connection"}
        >
          <StatusDot status={backendStatus} />
          <span>{health ? `MCP ready · ${health.mcp_tools_available} tools` : "API offline"}</span>
        </Link>

        <Badge variant="success" className="hidden xl:inline-flex">
          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
          Read-only
        </Badge>

        <Button asChild size="sm" variant={repository ? "soft" : "default"}>
          <Link to="/connect">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{repository ? "Switch repo" : "Add repo"}</span>
          </Link>
        </Button>
      </div>
    </header>
  );
}
