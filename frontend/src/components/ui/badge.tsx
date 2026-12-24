import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "border-primary/20 bg-lavender text-ink-primary",
        blue: "border-secondary/25 bg-sky-soft text-ink-secondary-brand",
        coral: "border-accent/35 bg-coral-soft text-ink-coral",
        success: "border-success/30 bg-mint-soft text-ink-mint",
        warning: "border-warning/60 bg-butter-soft text-ink-butter",
        error: "border-accent/45 bg-coral-soft text-ink-coral",
        muted: "border-border-subtle bg-surface-elevated text-ink-secondary",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
