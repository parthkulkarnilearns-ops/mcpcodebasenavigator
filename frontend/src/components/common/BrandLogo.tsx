import { cn } from "@/lib/utils";

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
}

export function BrandLogo({ compact = false, className }: BrandLogoProps) {
  return (
    <div className={cn("flex items-center gap-2.5 overflow-hidden", className)}>
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary shadow-xs">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="text-white"
        >
          <path
            d="M12 3.5L19 19.5L12 15.8L5 19.5L12 3.5Z"
            fill="currentColor"
          />
          <circle cx="12" cy="12.5" r="2.1" fill="#F28B72" />
        </svg>
      </div>
      {!compact && (
        <div className="truncate leading-tight">
          <p className="truncate text-sm font-bold tracking-tight text-ink">
            Codebase Navigator
          </p>
          <p className="truncate text-[11px] font-medium text-ink-muted">
            MCP Explorer
          </p>
        </div>
      )}
    </div>
  );
}
