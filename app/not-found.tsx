"use client";

import Link from "next/link";
import { FileQuestionIcon } from "lucide-react";
import { AppHeader } from "@/components/layout/app-header";
import { StatePanel } from "@/components/feedback/state-panel";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";

export default function NotFound() {
  const { t } = useI18n();
  return (
    <>
      <AppHeader />
      <main id="main">
        <StatePanel
          icon={FileQuestionIcon}
          title={t("errors.notFoundTitle")}
          body={t("errors.notFoundBody")}
          actions={
            <Button asChild>
              <Link href="/">{t("editor.backToProjects")}</Link>
            </Button>
          }
        />
      </main>
    </>
  );
}
