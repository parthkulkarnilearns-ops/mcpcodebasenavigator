import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const alertVariants = cva(
  "relative flex w-full items-start gap-3 rounded-xl border p-3.5 text-sm leading-relaxed",
  {
    variants: {
      variant: {
        info: "border-secondary/30 bg-sky-soft text-ink-secondary-brand",
        warning: "border-warning/70 bg-butter-soft text-ink-butter",
        error: "border-accent/45 bg-coral-soft text-ink-coral",
        success: "border-success/35 bg-mint-soft text-ink-mint",
      },
    },
    defaultVariants: {
      variant: "info",
    },
  }
);

export interface AlertProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {}

function Alert({ className, variant, ...props }: AlertProps) {
  return (
    <div role="alert" className={cn(alertVariants({ variant }), className)} {...props} />
  );
}

export { Alert };
