import { cn } from "@/lib/utils";

interface StatusDotProps {
  status: "online" | "warning" | "offline" | "idle";
  className?: string;
}

export function StatusDot({ status, className }: StatusDotProps) {
  const colorMap = {
    online: "bg-success",
    warning: "bg-warning",
    offline: "bg-accent",
    idle: "bg-border-strong",
  };
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block h-2 w-2 shrink-0 rounded-full", colorMap[status], className)}
    />
  );
}
