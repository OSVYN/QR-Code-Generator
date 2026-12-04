import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Centered message used for empty, error and not-found states. */
export function StatePanel({
  icon: Icon,
  title,
  body,
  actions,
  tone = "neutral",
  className,
}: {
  icon: LucideIcon;
  title: string;
  body?: string;
  actions?: ReactNode;
  tone?: "neutral" | "error";
  className?: string;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : undefined}
      className={cn("mx-auto grid max-w-md justify-items-center gap-4 px-6 py-16 text-center", className)}
    >
      <div
        className={cn(
          "grid size-12 place-items-center rounded-xl border",
          tone === "error" ? "border-destructive/40 bg-destructive/10 text-destructive" : "bg-card text-muted-foreground",
        )}
      >
        <Icon className="size-6" aria-hidden />
      </div>
      <div className="grid gap-1.5">
        <h2 className="font-display text-xl font-semibold text-balance">{title}</h2>
        {body && <p className="text-sm text-pretty text-muted-foreground">{body}</p>}
      </div>
      {actions && <div className="flex flex-wrap justify-center gap-2">{actions}</div>}
    </div>
  );
}
