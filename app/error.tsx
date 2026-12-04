"use client";

import { useEffect } from "react";
import { ServerCrashIcon } from "lucide-react";
import { AppHeader } from "@/components/layout/app-header";
import { StatePanel } from "@/components/feedback/state-panel";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n();
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <>
      <AppHeader />
      <main id="main">
        <StatePanel
          tone="error"
          icon={ServerCrashIcon}
          title={t("errors.unexpectedTitle")}
          body={t("errors.unexpectedBody")}
          actions={<Button onClick={reset}>{t("common.retry")}</Button>}
        />
      </main>
    </>
  );
}
