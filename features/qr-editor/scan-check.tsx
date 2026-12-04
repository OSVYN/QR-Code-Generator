"use client";

import { AlertOctagonIcon, AlertTriangleIcon, CheckCircle2Icon, InfoIcon } from "lucide-react";
import type { ScanReport } from "@/lib/qr/scannability";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

const STATUS_STYLE = {
  good: { icon: CheckCircle2Icon, className: "text-success" },
  warning: { icon: AlertTriangleIcon, className: "text-warning" },
  error: { icon: AlertOctagonIcon, className: "text-destructive" },
} as const;

export function ScanCheck({ report }: { report: ScanReport }) {
  const { t } = useI18n();
  const { icon: StatusIcon, className } = STATUS_STYLE[report.status];
  const ratio = Number.isFinite(report.contrast) ? report.contrast.toFixed(1) : "21.0";

  return (
    <section aria-labelledby="scan-check-title" className="rounded-xl border bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 id="scan-check-title" className="flex items-center gap-2 text-sm font-semibold">
          <StatusIcon className={cn("size-4", className)} aria-hidden />
          <span className="sr-only">{t("scan.title")}: </span>
          {t(`scan.${report.status}`)}
        </h2>
        <span className="text-xs text-muted-foreground tabular-nums" dir="ltr">
          {t("scan.contrast", { ratio })}
        </span>
      </div>
      <ul className="mt-3 grid gap-2 text-sm" aria-live="polite">
        {report.issues.length === 0 && <li className="text-muted-foreground">{t("scan.goodBody")}</li>}
        {report.issues.map((issue) => {
          const Icon = issue.severity === "error" ? AlertOctagonIcon : issue.severity === "warning" ? AlertTriangleIcon : InfoIcon;
          return (
            <li key={issue.id} className="flex gap-2 text-muted-foreground">
              <Icon
                className={cn(
                  "mt-0.5 size-4 shrink-0",
                  issue.severity === "error" ? "text-destructive" : issue.severity === "warning" ? "text-warning" : "text-primary",
                )}
                aria-hidden
              />
              <span>{t(issue.key, issue.values)}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
