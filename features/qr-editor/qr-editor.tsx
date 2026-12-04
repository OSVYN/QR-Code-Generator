"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeftIcon,
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  ImageIcon,
  Loader2Icon,
  PaletteIcon,
  SaveIcon,
  SlidersHorizontalIcon,
  TypeIcon,
} from "lucide-react";
import { toast } from "sonner";
import type { QrProject } from "@/types/project";
import type { QrContentMap, QrContentState, QrContentType, QrDesign } from "@/types/qr";
import { AppHeader } from "@/components/layout/app-header";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ContentForm } from "@/features/qr-generator/content-form";
import { ContentTypePicker } from "@/features/qr-generator/content-type-picker";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { DEFAULT_EXPORT_SETTINGS } from "@/lib/export/export";
import { exportQrCode } from "@/lib/export/run-export";
import { useI18n } from "@/lib/i18n/provider";
import { createDefaultDesign } from "@/lib/qr/defaults";
import { renderThumbnail } from "@/lib/qr/render";
import { analyzeScannability } from "@/lib/qr/scannability";
import { generateQrData } from "@/lib/qr/validation";
import { PROJECT_NAME_MAX_LENGTH, createProject, updateProject } from "@/lib/storage/projects-repository";
import { cn } from "@/lib/utils";
import { DesignPanel } from "./design-panel";
import { ExportDialog } from "./export-dialog";
import { LogoPanel } from "./logo-panel";
import { QrPreview } from "./qr-preview";
import { ScanCheck } from "./scan-check";
import { SettingsPanel } from "./settings-panel";

export interface EditorInitialState {
  projectId: string | null;
  name: string;
  content: QrContentState;
  design: QrDesign;
}

type Tab = "content" | "design" | "logo" | "settings";

function snapshot(name: string, content: QrContentState, design: QrDesign): string {
  // Only the active type's values matter: switching types and back is not a change.
  return JSON.stringify([name.trim(), content.type, content.values[content.type], design]);
}

export function QrEditor({ initial, onCreated }: { initial: EditorInitialState; onCreated?: (id: string) => void }) {
  const { t } = useI18n();
  const router = useRouter();
  const [projectId, setProjectId] = useState(initial.projectId);
  const [name, setName] = useState(initial.name);
  const [content, setContent] = useState(initial.content);
  const [design, setDesign] = useState(initial.design);
  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    initial.projectId ? snapshot(initial.name, initial.content, initial.design) : null,
  );
  const [initialSnapshot] = useState(() => snapshot(initial.name, initial.content, initial.design));
  const [saving, setSaving] = useState(false);
  const [showAllErrors, setShowAllErrors] = useState(false);
  const [tab, setTab] = useState<Tab>("content");
  const [exportOpen, setExportOpen] = useState(false);
  const [quickExporting, setQuickExporting] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);

  const current = snapshot(name, content, design);
  // A new design is "dirty" once it differs from the blank state it started from.
  const dirty = savedSnapshot === null ? current !== initialSnapshot : current !== savedSnapshot;
  const displayName = name.trim() || t("editor.untitled");

  const result = useMemo(() => generateQrData(content, design.errorCorrectionLevel), [content, design.errorCorrectionLevel]);
  const data = result.ok ? result.data : null;
  const previewState = result.ok ? "ready" : result.empty ? "empty" : "invalid";
  const errors = result.ok ? {} : result.errors;

  // Colour pickers fire continuously; debounce what reaches the renderer.
  const previewDesign = useDebouncedValue(design, 60);
  const previewData = useDebouncedValue(data, 120);
  const report = useMemo(() => analyzeScannability(design), [design]);

  const updateDesign = useCallback((updater: (d: QrDesign) => QrDesign) => setDesign((d) => updater(d)), []);

  const setType = (type: QrContentType) => {
    setContent((c) => ({ ...c, type }));
    setShowAllErrors(false);
  };

  const setValues = <K extends QrContentType>(values: QrContentMap[K]) =>
    setContent((c) => ({ ...c, values: { ...c.values, [c.type]: values } }));

  const save = useCallback(async () => {
    if (saving) return;
    if (!result.ok) {
      setShowAllErrors(true);
      setTab("content");
      toast.error(t("projects.invalidSave"));
      return;
    }
    setSaving(true);
    try {
      const thumbnail = await renderThumbnail(design, result.data).catch(() => null);
      const finalName = name.trim() || t("editor.untitled");
      let project: QrProject;
      if (projectId) {
        project = await updateProject(projectId, { name: finalName, content, design, thumbnail });
        toast.success(t("projects.updated"));
      } else {
        project = await createProject({ name: finalName, content, design, thumbnail });
        setProjectId(project.id);
        onCreated?.(project.id);
        // Keep the URL shareable/reloadable without remounting the editor.
        window.history.replaceState(null, "", `/editor?id=${encodeURIComponent(project.id)}`);
        toast.success(t("projects.created"));
      }
      setName(project.name);
      setSavedSnapshot(snapshot(project.name, content, design));
    } catch (error) {
      console.error(error);
      toast.error(t("projects.saveFailed"));
    } finally {
      setSaving(false);
    }
  }, [saving, result, design, name, projectId, content, t, onCreated]);

  // Ctrl/Cmd + S saves.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [save]);

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const quickDownload = async () => {
    if (!data) {
      setShowAllErrors(true);
      setTab("content");
      toast.error(t("export.invalid"));
      return;
    }
    setQuickExporting(true);
    try {
      const file = await exportQrCode({ design, data, name: displayName, settings: DEFAULT_EXPORT_SETTINGS });
      toast.success(t("export.done", { file }));
    } catch (error) {
      console.error(error);
      toast.error(t("export.failed"));
    } finally {
      setQuickExporting(false);
    }
  };

  const openExport = () => {
    if (!data) {
      setShowAllErrors(true);
      setTab("content");
      toast.error(t("export.invalid"));
      return;
    }
    setExportOpen(true);
  };

  const copyPayload = async () => {
    if (!data) return;
    try {
      await navigator.clipboard.writeText(data);
      toast.success(t("common.copied"));
    } catch {
      toast.error(t("common.copyFailed"));
    }
  };

  const status = saving ? t("editor.saving") : dirty ? t("editor.unsaved") : projectId ? t("editor.saved") : t("editor.notSaved");

  return (
    <>
      <AppHeader>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("editor.backToProjects")}
          onClick={() => (dirty ? setLeaveOpen(true) : router.push("/"))}
        >
          <ArrowLeftIcon className="rtl:rotate-180" />
        </Button>
        <div className="hidden min-w-0 items-center gap-2 md:flex">
          <Input
            aria-label={t("editor.nameLabel")}
            value={name}
            placeholder={t("editor.untitled")}
            maxLength={PROJECT_NAME_MAX_LENGTH}
            onChange={(e) => setName(e.target.value)}
            className="h-8 w-64 border-transparent bg-transparent font-medium shadow-none hover:border-input focus-visible:border-ring lg:w-80"
          />
        </div>
      </AppHeader>

      <main id="main" className="mx-auto w-full max-w-[1400px] px-4 pt-4 pb-16 sm:px-6 lg:pt-6">
        {/* Toolbar */}
        <div className="mb-4 flex flex-wrap items-center gap-2 lg:mb-6">
          <Input
            aria-label={t("editor.nameLabel")}
            value={name}
            placeholder={t("editor.untitled")}
            maxLength={PROJECT_NAME_MAX_LENGTH}
            onChange={(e) => setName(e.target.value)}
            className="h-9 min-w-0 flex-1 basis-full font-medium md:hidden"
          />
          <p className="flex basis-full items-center gap-2 text-sm text-muted-foreground sm:me-auto sm:basis-auto" aria-live="polite">
            <span
              className={cn("size-2 rounded-full", dirty ? "bg-warning" : projectId ? "bg-success" : "bg-muted-foreground/50")}
              aria-hidden
            />
            {status}
          </p>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" onClick={() => void save()} disabled={saving} aria-keyshortcuts="Control+S Meta+S">
                {saving ? <Loader2Icon className="animate-spin" /> : !dirty && projectId ? <CheckIcon /> : <SaveIcon />}
                {t("editor.save")}
              </Button>
            </TooltipTrigger>
            <TooltipContent>{t("editor.shortcutSave")}</TooltipContent>
          </Tooltip>
          <Button variant="outline" onClick={() => void quickDownload()} disabled={quickExporting}>
            {quickExporting ? <Loader2Icon className="animate-spin" /> : <ImageIcon />}
            <span className="hidden sm:inline">{t("editor.quickDownload")}</span>
            <span className="sm:hidden" dir="ltr">PNG</span>
          </Button>
          <Button onClick={openExport}>
            <DownloadIcon />
            {t("editor.export")}
          </Button>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(340px,440px)] lg:items-start xl:gap-10">
          {/* Controls */}
          <section className="order-2 rounded-xl border bg-card p-4 sm:p-6 lg:order-1" aria-label={t("editor.tabs.content")}>
            <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
              <TabsList>
                <TabsTrigger value="content">
                  <TypeIcon aria-hidden />
                  {t("editor.tabs.content")}
                </TabsTrigger>
                <TabsTrigger value="design">
                  <PaletteIcon aria-hidden />
                  {t("editor.tabs.design")}
                </TabsTrigger>
                <TabsTrigger value="logo">
                  <ImageIcon aria-hidden />
                  {t("editor.tabs.logo")}
                </TabsTrigger>
                <TabsTrigger value="settings">
                  <SlidersHorizontalIcon aria-hidden />
                  <span className="hidden sm:inline">{t("editor.tabs.settings")}</span>
                  <span className="sr-only sm:hidden">{t("editor.tabs.settings")}</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="content" className="grid gap-6 pt-2">
                <ContentTypePicker value={content.type} onChange={setType} className="sm:grid-cols-5 xl:grid-cols-9" />
                <ContentForm
                  key={content.type}
                  type={content.type}
                  values={content.values[content.type]}
                  errors={errors}
                  showAllErrors={showAllErrors}
                  onChange={setValues}
                />
              </TabsContent>
              <TabsContent value="design" className="pt-2">
                <DesignPanel design={design} onChange={updateDesign} />
              </TabsContent>
              <TabsContent value="logo" className="pt-2">
                <LogoPanel design={design} onChange={updateDesign} />
              </TabsContent>
              <TabsContent value="settings" className="pt-2">
                <SettingsPanel
                  design={design}
                  onChange={updateDesign}
                  onReset={() => {
                    setDesign(createDefaultDesign());
                    toast(t("settings.resetDone"));
                  }}
                />
              </TabsContent>
            </Tabs>
          </section>

          {/* Preview */}
          <aside className="order-1 grid gap-4 lg:sticky lg:top-20 lg:order-2" aria-label={t("editor.preview")}>
            <QrPreview design={previewDesign} data={previewData} state={data && previewData ? "ready" : previewState} />
            <ScanCheck report={report} />
            {data && (
              <section className="rounded-xl border bg-card p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold">{t("editor.payload")}</h2>
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {t("editor.payloadBytes", { bytes: result.ok ? result.bytes : 0 })}
                    </span>
                    <Button variant="ghost" size="icon-sm" onClick={() => void copyPayload()} aria-label={t("common.copy")}>
                      <CopyIcon />
                    </Button>
                  </div>
                </div>
                <pre
                  dir="ltr"
                  className="mt-2 max-h-36 overflow-auto rounded-md bg-muted/60 p-3 text-start font-mono text-xs leading-relaxed break-all whitespace-pre-wrap text-muted-foreground"
                >
                  {data}
                </pre>
              </section>
            )}
          </aside>
        </div>
      </main>

      <ExportDialog open={exportOpen} onOpenChange={setExportOpen} design={design} data={data} name={displayName} />

      <AlertDialog open={leaveOpen} onOpenChange={setLeaveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("editor.leaveTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("editor.leaveBody")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("editor.leaveCancel")}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => router.push("/")}>
              {t("editor.leaveConfirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

