import { Link, NavLink } from "react-router-dom";
import {
  Activity,
  BookOpenText,
  Bug,
  Code2,
  FolderGit2,
  LayoutDashboard,
  MessageCircle,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/common/BrandLogo";

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
  phase?: number;
}

const WORKSPACE_ITEMS: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, accentClass: "text-primary" },
  { to: "/connect", label: "My Repositories", icon: FolderGit2, accentClass: "text-secondary" },
  { to: "/architecture", label: "Architecture Explorer", icon: Network, accentClass: "text-primary", phase: 3 },
  { to: "/explorer", label: "Code Intelligence", icon: Code2, accentClass: "text-secondary" },
];

const ANALYSIS_ITEMS: NavItem[] = [
  { to: "/bug-hunter", label: "Bug Hunter", icon: Bug, accentClass: "text-ink-coral", phase: 4 },
  { to: "/security", label: "Security Center", icon: ShieldCheck, accentClass: "text-success" },
  { to: "/docs", label: "Documentation Studio", icon: BookOpenText, accentClass: "text-ink-secondary-brand" },
  { to: "/chat", label: "Ask Your Codebase", icon: MessageCircle, accentClass: "text-primary", phase: 6 },
  { to: "/impact", label: "Impact Simulator", icon: Activity, accentClass: "text-ink-butter", phase: 7 },
];

interface SidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
}

export function Sidebar({
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
}: SidebarProps) {
  const renderLink = (item: NavItem) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        onClick={onCloseMobile}
        title={collapsed ? item.label : undefined}
        className={({ isActive }) =>
          cn(
            "group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-medium transition-colors",
            isActive
              ? "bg-lavender text-ink-primary before:absolute before:inset-y-1.5 before:left-0 before:w-1 before:rounded-r-full before:bg-primary"
              : "text-ink-secondary hover:bg-surface-hover hover:text-ink",
            collapsed && "justify-center px-2"
          )
        }
      >
        {({ isActive }) => (
          <>
            <Icon
              className={cn(
                "h-4 w-4 shrink-0 transition-colors",
                isActive ? "text-primary" : item.accentClass
              )}
              aria-hidden="true"
            />
            {!collapsed && (
              <>
                <span className="truncate">{item.label}</span>
                {item.phase && (
                  <span className="ml-auto rounded-md bg-canvas px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-muted">
                    P{item.phase}
                  </span>
                )}
              </>
            )}
          </>
        )}
      </NavLink>
    );
  };

  return (
    <>
      {mobileOpen && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-[2px] lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        aria-label="Workspace navigation"
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col border-r border-border-subtle bg-surface transition-all duration-200 lg:static lg:translate-x-0",
          collapsed ? "lg:w-[72px]" : "lg:w-[252px]",
          mobileOpen ? "w-[252px] translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Brand */}
        <div className="flex h-16 items-center justify-between border-b border-border-subtle px-4">
          <Link
            to="/"
            onClick={onCloseMobile}
            className="min-w-0 focus-visible:rounded-lg"
          >
            <BrandLogo compact={collapsed} />
          </Link>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-md p-1 text-ink-secondary hover:bg-surface-hover hover:text-ink lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation groups */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Sidebar">
          <div className="space-y-0.5">
            {!collapsed && (
              <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Workspace
              </p>
            )}
            {WORKSPACE_ITEMS.map(renderLink)}
          </div>

          <div className="space-y-0.5">
            {!collapsed && (
              <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Understand &amp; Review
              </p>
            )}
            {ANALYSIS_ITEMS.map(renderLink)}
          </div>
        </nav>

        {/* Bottom Settings + Collapse */}
        <div className="space-y-1 border-t border-border-subtle p-3">
          {renderLink({
            to: "/settings",
            label: "Settings",
            icon: Settings,
            accentClass: "text-ink-secondary",
          })}
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={cn(
              "hidden w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink lg:flex",
              collapsed && "justify-center px-2"
            )}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
                <span>Collapse menu</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
