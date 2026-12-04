import type { NewQrProject, QrProject } from "@/types/project";
import { normalizeContent, normalizeDesign } from "@/lib/qr/defaults";
import { withStore } from "./db";

export const PROJECT_NAME_MAX_LENGTH = 80;

export class ProjectNotFoundError extends Error {
  constructor(id: string) {
    super(`Project ${id} was not found.`);
    this.name = "ProjectNotFoundError";
  }
}

export class InvalidProjectNameError extends Error {
  constructor() {
    super("Project name must be between 1 and 80 characters.");
    this.name = "InvalidProjectNameError";
  }
}

export function validateProjectName(name: string): string {
  const trimmed = name.replace(/\s+/g, " ").trim();
  if (!trimmed || trimmed.length > PROJECT_NAME_MAX_LENGTH) throw new InvalidProjectNameError();
  return trimmed;
}

let lastTimestamp = 0;

/** Strictly increasing timestamp, so ordering by recency is stable even within one millisecond. */
function monotonicNow(): number {
  const now = Date.now();
  lastTimestamp = now > lastTimestamp ? now : lastTimestamp + 1;
  return lastTimestamp;
}

function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Fills in missing fields of records written by older versions of the app. */
function hydrate(record: QrProject): QrProject {
  return {
    ...record,
    content: normalizeContent(record.content),
    design: normalizeDesign(record.design),
    thumbnail: record.thumbnail ?? null,
  };
}

export async function listProjects(): Promise<QrProject[]> {
  const all = await withStore<QrProject[]>("readonly", (store) => store.getAll());
  return (all ?? []).map(hydrate).sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getProject(id: string): Promise<QrProject | null> {
  const record = await withStore<QrProject | undefined>("readonly", (store) => store.get(id));
  return record ? hydrate(record) : null;
}

export async function createProject(input: NewQrProject): Promise<QrProject> {
  const now = monotonicNow();
  const project: QrProject = {
    ...structuredClone(input),
    name: validateProjectName(input.name),
    id: createId(),
    createdAt: now,
    updatedAt: now,
  };
  await withStore("readwrite", (store) => store.add(project));
  return project;
}

export async function updateProject(
  id: string,
  changes: Partial<Omit<QrProject, "id" | "createdAt">>,
): Promise<QrProject> {
  const existing = await getProject(id);
  if (!existing) throw new ProjectNotFoundError(id);
  const updated: QrProject = {
    ...existing,
    ...structuredClone(changes),
    name: changes.name !== undefined ? validateProjectName(changes.name) : existing.name,
    id,
    createdAt: existing.createdAt,
    updatedAt: Math.max(monotonicNow(), existing.updatedAt + 1),
  };
  await withStore("readwrite", (store) => store.put(updated));
  return updated;
}

export function renameProject(id: string, name: string): Promise<QrProject> {
  return updateProject(id, { name });
}

export async function duplicateProject(id: string, copyName: (name: string) => string): Promise<QrProject> {
  const existing = await getProject(id);
  if (!existing) throw new ProjectNotFoundError(id);
  const name = copyName(existing.name).slice(0, PROJECT_NAME_MAX_LENGTH);
  return createProject({
    name,
    content: existing.content,
    design: existing.design,
    thumbnail: existing.thumbnail,
  });
}

export async function deleteProject(id: string): Promise<void> {
  await withStore("readwrite", (store) => store.delete(id));
}
