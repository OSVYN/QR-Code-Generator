"use client";

import { useCallback, useEffect, useState } from "react";
import type { QrProject } from "@/types/project";
import {
  deleteProject,
  duplicateProject,
  listProjects,
  renameProject,
} from "@/lib/storage/projects-repository";

export type ProjectsState =
  | { status: "loading"; projects: QrProject[] }
  | { status: "ready"; projects: QrProject[] }
  | { status: "error"; projects: QrProject[] };

/** Loads saved projects and exposes mutations that keep the list in sync. */
export function useProjects() {
  const [state, setState] = useState<ProjectsState>({ status: "loading", projects: [] });

  const reload = useCallback(async () => {
    setState((s) => ({ status: "loading", projects: s.projects }));
    try {
      setState({ status: "ready", projects: await listProjects() });
    } catch (error) {
      console.error(error);
      setState((s) => ({ status: "error", projects: s.projects }));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading external (IndexedDB) data
    void reload();
    // Refresh when another tab may have changed the data.
    const onFocus = () => document.visibilityState === "visible" && void reload();
    document.addEventListener("visibilitychange", onFocus);
    return () => document.removeEventListener("visibilitychange", onFocus);
  }, [reload]);

  const rename = useCallback(async (id: string, name: string) => {
    const updated = await renameProject(id, name);
    setState((s) => ({ ...s, projects: [updated, ...s.projects.filter((p) => p.id !== id)] }));
    return updated;
  }, []);

  const duplicate = useCallback(async (id: string, copyName: (name: string) => string) => {
    const copy = await duplicateProject(id, copyName);
    setState((s) => ({ ...s, projects: [copy, ...s.projects] }));
    return copy;
  }, []);

  const remove = useCallback(async (id: string) => {
    await deleteProject(id);
    setState((s) => ({ ...s, projects: s.projects.filter((p) => p.id !== id) }));
  }, []);

  return { ...state, reload, rename, duplicate, remove };
}
