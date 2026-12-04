"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FileQuestionIcon, Loader2Icon, ServerCrashIcon } from "lucide-react";
import { QR_CONTENT_TYPES, type QrContentType } from "@/types/qr";
import { AppHeader } from "@/components/layout/app-header";
import { StatePanel } from "@/components/feedback/state-panel";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import { createDefaultContent, createDefaultDesign } from "@/lib/qr/defaults";
import { getProject } from "@/lib/storage/projects-repository";
import { QrEditor, type EditorInitialState } from "./qr-editor";

type LoadState =
  | { status: "loading" }
  | { status: "ready"; initial: EditorInitialState; key: string }
  | { status: "not-found" }
  | { status: "error" };

function isContentType(value: string | null): value is QrContentType {
  return value !== null && (QR_CONTENT_TYPES as readonly string[]).includes(value);
}

function blankState(type: string | null): LoadState {
  return {
    status: "ready",
    key: `new-${type ?? "url"}`,
    initial: {
      projectId: null,
      name: "",
      content: createDefaultContent(isContentType(type) ? type : "url"),
      design: createDefaultDesign(),
    },
  };
}

/** Loads an existing project (?id=) or starts a new design (?type=) and hands it to the editor. */
export function EditorScreen() {
  const { t } = useI18n();
  const params = useSearchParams();
  const id = params.get("id");
  const type = params.get("type");
  const [state, setState] = useState<LoadState>(() => (id ? { status: "loading" } : blankState(type)));
  // Id of a project created by the mounted editor; its URL update must not trigger a reload.
  const createdIdRef = useRef<string | null>(null);

  const load = useCallback(async (projectId: string) => {
    setState({ status: "loading" });
    try {
      const project = await getProject(projectId);
      if (!project) {
        setState({ status: "not-found" });
        return;
      }
      setState({
        status: "ready",
        key: project.id,
        initial: { projectId: project.id, name: project.name, content: project.content, design: project.design },
      });
    } catch (error) {
      console.error(error);
      setState({ status: "error" });
    }
  }, []);

  useEffect(() => {
    // Only (re)load when the URL points at a different project than the one being edited,
    // e.g. not after the editor itself records a newly created id in the URL.
    if (id && id !== createdIdRef.current && !(state.status === "ready" && state.initial.projectId === id)) {
      void load(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, load]);

  if (state.status === "ready") {
    return <QrEditor key={state.key} initial={state.initial} onCreated={(newId) => (createdIdRef.current = newId)} />;
  }

  return (
    <>
      <AppHeader />
      <main id="main" className="mx-auto max-w-[1400px] px-4 sm:px-6">
        {state.status === "loading" && (
          <div role="status" className="flex items-center justify-center gap-3 py-32 text-sm text-muted-foreground">
            <Loader2Icon className="size-5 animate-spin" aria-hidden />
            {t("editor.loadingProject")}
          </div>
        )}
        {state.status === "not-found" && (
          <StatePanel
            icon={FileQuestionIcon}
            title={t("editor.notFoundTitle")}
            body={t("editor.notFoundBody")}
            actions={
              <Button asChild>
                <Link href="/">{t("editor.backToProjects")}</Link>
              </Button>
            }
          />
        )}
        {state.status === "error" && (
          <StatePanel
            tone="error"
            icon={ServerCrashIcon}
            title={t("editor.loadErrorTitle")}
            body={t("editor.loadErrorBody")}
            actions={
              <>
                <Button onClick={() => id && void load(id)}>{t("common.retry")}</Button>
                <Button variant="outline" asChild>
                  <Link href="/">{t("editor.backToProjects")}</Link>
                </Button>
              </>
            }
          />
        )}
      </main>
    </>
  );
}
