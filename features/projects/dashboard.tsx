"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FolderOpenIcon, PlusIcon, SearchIcon, SearchXIcon, ServerCrashIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { QR_CONTENT_TYPES } from "@/types/qr";
import type { QrProject } from "@/types/project";
import { AppHeader } from "@/components/layout/app-header";
import { StatePanel } from "@/components/feedback/state-panel";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { CONTENT_TYPE_DEFINITIONS } from "@/features/qr-generator/content-types";
import { DEFAULT_EXPORT_SETTINGS } from "@/lib/export/export";
import { exportQrCode } from "@/lib/export/run-export";
import { useI18n } from "@/lib/i18n/provider";
import { generateQrData } from "@/lib/qr/validation";
import { ProjectCard } from "./project-card";
import { RenameDialog } from "./rename-dialog";
import { useProjects } from "./use-projects";

type SortKey = "updated" | "created" | "name";

export function Dashboard() {
  const { t, tp, locale } = useI18n();
  const { status, projects, reload, rename, duplicate, remove } = useProjects();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("updated");
  const [renaming, setRenaming] = useState<QrProject | null>(null);
  const [deleting, setDeleting] = useState<QrProject | null>(null);

  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase(locale);
    const filtered = q ? projects.filter((p) => p.name.toLocaleLowerCase(locale).includes(q)) : projects;
    const collator = new Intl.Collator(locale, { sensitivity: "base", numeric: true });
    return [...filtered].sort((a, b) =>
      sort === "name" ? collator.compare(a.name, b.name) : sort === "created" ? b.createdAt - a.createdAt : b.updatedAt - a.updatedAt,
    );
  }, [projects, query, sort, locale]);

  const failed = () => toast.error(t("projects.actionFailed"));

  const handleDuplicate = async (project: QrProject) => {
    try {
      const copy = await duplicate(project.id, (name) => t("projects.copyName", { name }));
      toast.success(t("projects.duplicated", { name: copy.name }));
    } catch {
      failed();
    }
  };

  const handleDownload = async (project: QrProject) => {
    const result = generateQrData(project.content, project.design.errorCorrectionLevel);
    if (!result.ok) {
      toast.error(t("export.invalid"));
      return;
    }
    try {
      const file = await exportQrCode({ design: project.design, data: result.data, name: project.name, settings: DEFAULT_EXPORT_SETTINGS });
      toast.success(t("export.done", { file }));
    } catch {
      toast.error(t("export.failed"));
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    const target = deleting;
    setDeleting(null);
    try {
      await remove(target.id);
      toast.success(t("projects.deleted", { name: target.name }));
    } catch {
      failed();
    }
  };

  const hasProjects = projects.length > 0;

  return (
    <>
      <AppHeader />
      <main id="main" className="mx-auto w-full max-w-[1400px] px-4 pt-10 pb-20 sm:px-6 lg:pt-14">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <div className="grid max-w-2xl gap-2">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-balance sm:text-[2.5rem] sm:leading-[1.1]">
              {t("dashboard.title")}
            </h1>
            <p className="text-pretty text-muted-foreground">{t("dashboard.subtitle")}</p>
          </div>
          <Button asChild size="lg">
            <Link href="/editor">
              <PlusIcon />
              {t("nav.newQr")}
            </Link>
          </Button>
        </div>

        <section aria-labelledby="quick-start" className="mt-10">
          <h2 id="quick-start" className="mb-3 text-sm font-medium text-muted-foreground">
            {t("dashboard.quickStart")}
          </h2>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
            {QR_CONTENT_TYPES.map((type) => {
              const Icon = CONTENT_TYPE_DEFINITIONS[type].icon;
              return (
                <li key={type}>
                  <Link
                    href={`/editor?type=${type}`}
                    className="grid h-full gap-2 rounded-lg border bg-card px-3 py-3 outline-none transition-colors hover:border-primary/60 hover:bg-accent/40 focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    <Icon className="size-5 text-primary" aria-hidden />
                    <span className="grid gap-0.5">
                      <span className="text-sm font-medium">{t(`types.${type}.label`)}</span>
                      <span className="text-xs leading-snug text-muted-foreground">{t(`types.${type}.description`)}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="saved-designs" className="mt-14">
          <div className="mb-5 flex flex-wrap items-center gap-3 border-b pb-4">
            <h2 id="saved-designs" className="me-auto font-display text-lg font-semibold">
              {status === "loading" && !hasProjects ? t("common.loading") : tp("dashboard.count", projects.length)}
            </h2>
            {hasProjects && (
              <>
                <div className="relative w-full sm:w-64">
                  <SearchIcon className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                  <Input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t("dashboard.searchPlaceholder")}
                    aria-label={t("dashboard.searchLabel")}
                    className="ps-8"
                  />
                </div>
                <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
                  <SelectTrigger className="w-full sm:w-48" aria-label={t("dashboard.sortLabel")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent align="end">
                    {(["updated", "created", "name"] as const).map((key) => (
                      <SelectItem key={key} value={key}>
                        {t(`dashboard.sort.${key}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </>
            )}
          </div>

          {status === "loading" && !hasProjects && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-hidden>
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="overflow-hidden rounded-lg border bg-card">
                  <Skeleton className="aspect-[4/3] rounded-none" />
                  <div className="grid gap-2 p-4">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {status === "error" && (
            <StatePanel
              tone="error"
              icon={ServerCrashIcon}
              title={t("dashboard.errorTitle")}
              body={t("dashboard.errorBody")}
              actions={<Button onClick={() => void reload()}>{t("common.retry")}</Button>}
            />
          )}

          {status === "ready" && !hasProjects && (
            <StatePanel
              icon={FolderOpenIcon}
              title={t("dashboard.emptyTitle")}
              body={t("dashboard.emptyBody")}
              actions={
                <Button asChild>
                  <Link href="/editor">
                    <PlusIcon />
                    {t("dashboard.emptyAction")}
                  </Link>
                </Button>
              }
            />
          )}

          {hasProjects && visible.length === 0 && (
            <StatePanel
              icon={SearchXIcon}
              title={t("dashboard.noResultsTitle", { query: query.trim() })}
              body={t("dashboard.noResultsBody")}
              actions={
                <Button variant="outline" onClick={() => setQuery("")}>
                  <XIcon />
                  {t("dashboard.clearSearch")}
                </Button>
              }
            />
          )}

          {visible.length > 0 && (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visible.map((project) => (
                <li key={project.id}>
                  <ProjectCard
                    project={project}
                    onRename={() => setRenaming(project)}
                    onDuplicate={() => void handleDuplicate(project)}
                    onDownload={() => void handleDownload(project)}
                    onDelete={() => setDeleting(project)}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      {renaming && (
        <RenameDialog
          key={renaming.id}
          initialName={renaming.name}
          open
          onOpenChange={(open) => !open && setRenaming(null)}
          onSubmit={async (name) => {
            try {
              const updated = await rename(renaming.id, name);
              toast.success(t("projects.renamed", { name: updated.name }));
            } catch {
              failed();
            }
          }}
        />
      )}

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("projects.deleteTitle", { name: deleting?.name ?? "" })}</AlertDialogTitle>
            <AlertDialogDescription>{t("projects.deleteBody")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => void confirmDelete()}>
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
