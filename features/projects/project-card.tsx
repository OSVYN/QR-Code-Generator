"use client";

import Link from "next/link";
import { CopyIcon, DownloadIcon, MoreHorizontalIcon, PencilIcon, SquarePenIcon, Trash2Icon } from "lucide-react";
import type { QrProject } from "@/types/project";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CONTENT_TYPE_DEFINITIONS } from "@/features/qr-generator/content-types";
import { useI18n } from "@/lib/i18n/provider";

interface ProjectCardProps {
  project: QrProject;
  onRename: () => void;
  onDuplicate: () => void;
  onDownload: () => void;
  onDelete: () => void;
}

export function ProjectCard({ project, onRename, onDuplicate, onDownload, onDelete }: ProjectCardProps) {
  const { t, formatDate } = useI18n();
  const TypeIcon = CONTENT_TYPE_DEFINITIONS[project.content.type].icon;
  const href = `/editor?id=${encodeURIComponent(project.id)}`;

  return (
    <article className="group relative grid overflow-hidden rounded-lg border bg-card transition-colors focus-within:border-ring hover:border-muted-foreground/40">
      <div className="proof-stage grid aspect-[4/3] place-items-center p-6">
        <div className="aspect-square w-[58%] bg-paper p-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.15),0_10px_24px_-12px_rgba(0,0,0,0.4)]">
          {project.thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element -- locally generated data URL
            <img src={project.thumbnail} alt="" className="size-full object-contain" draggable={false} />
          ) : (
            <div className="grid size-full place-items-center text-xs text-slate-500">{t("dashboard.noPreview")}</div>
          )}
        </div>
      </div>
      <div className="flex items-start gap-2 border-t p-3 ps-4">
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-medium">
            <Link href={href} className="outline-none after:absolute after:inset-0 after:content-[''] focus-visible:underline">
              {project.name}
            </Link>
          </h3>
          <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-accent-foreground">
            <TypeIcon className="size-3.5 shrink-0" aria-hidden />
            {t(`types.${project.content.type}.label`)}
          </p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            <time dateTime={new Date(project.updatedAt).toISOString()}>{t("dashboard.edited", { date: formatDate(project.updatedAt) })}</time>
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" className="relative z-10 -me-1" aria-label={t("common.moreActions", { name: project.name })}>
              <MoreHorizontalIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link href={href}>
                <SquarePenIcon /> {t("common.open")}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onRename}>
              <PencilIcon /> {t("common.rename")}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onDuplicate}>
              <CopyIcon /> {t("common.duplicate")}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onDownload}>
              <DownloadIcon /> {t("dashboard.download")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={onDelete}>
              <Trash2Icon /> {t("common.delete")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </article>
  );
}
