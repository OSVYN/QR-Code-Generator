"use client";

import { useEffect, useRef, useState } from "react";
import type QRCodeStyling from "qr-code-styling";
import { AlertTriangleIcon, QrCodeIcon } from "lucide-react";
import type { QrDesign } from "@/types/qr";
import { toQrStylingOptions } from "@/lib/qr/options";
import { createQrInstance } from "@/lib/qr/render";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

export type PreviewState = "ready" | "empty" | "invalid";

interface QrPreviewProps {
  design: QrDesign;
  /** Encoded payload, or null when the content is empty or invalid. */
  data: string | null;
  state: PreviewState;
}

/**
 * Live preview drawn by qr-code-styling into a "proof sheet" with crop marks. The instance is
 * created once and updated in place; failures surface as an error state instead of a blank box.
 */
export function QrPreview({ design, data, state }: QrPreviewProps) {
  const { t } = useI18n();
  const containerRef = useRef<HTMLDivElement>(null);
  const qrRef = useRef<QRCodeStyling | null>(null);
  const [renderError, setRenderError] = useState(false);

  useEffect(() => {
    if (!data || !containerRef.current) return;
    let cancelled = false;
    const options = toQrStylingOptions(design, data, { type: "svg" });
    (async () => {
      try {
        if (!qrRef.current) {
          const qr = await createQrInstance(options);
          if (cancelled || !containerRef.current) return;
          containerRef.current.replaceChildren();
          qr.append(containerRef.current);
          qrRef.current = qr;
        } else {
          qrRef.current.update(options);
        }
        const svg = containerRef.current?.querySelector("svg");
        svg?.setAttribute("role", "img");
        svg?.setAttribute("aria-label", t("editor.previewLabel"));
        if (!cancelled) setRenderError(false);
      } catch {
        if (!cancelled) setRenderError(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [design, data, t]);

  const showCode = state === "ready" && !renderError;
  const transparent = design.background.transparent;

  return (
    <div className="proof-stage grid place-items-center rounded-xl border px-8 py-10 sm:px-10 sm:py-14">
      <div className="crop-marks w-full max-w-[340px]">
        <div
          className={cn(
            "relative aspect-square w-full overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.12),0_12px_32px_-12px_rgba(0,0,0,0.35)]",
            transparent ? "checkerboard" : "bg-paper",
          )}
        >
          <div ref={containerRef} className={cn("qr-canvas size-full transition-opacity duration-200", showCode ? "opacity-100" : "opacity-0")} />
          {!showCode && (
            <div className="absolute inset-0 grid place-items-center bg-paper p-8 text-center text-slate-600">
              <div className="grid justify-items-center gap-3" role="status">
                {renderError ? (
                  <AlertTriangleIcon className="size-8 text-amber-600" aria-hidden />
                ) : (
                  <QrCodeIcon className="size-10 text-slate-300" strokeWidth={1.25} aria-hidden />
                )}
                <p className="max-w-[22ch] text-sm leading-snug">
                  {renderError ? t("editor.previewError") : state === "invalid" ? t("editor.previewInvalid") : t("editor.previewEmpty")}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
