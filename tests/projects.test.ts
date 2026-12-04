import { beforeEach, describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { createDefaultContent, createDefaultDesign } from "@/lib/qr/defaults";
import { resetDatabaseConnection } from "@/lib/storage/db";
import {
  InvalidProjectNameError,
  ProjectNotFoundError,
  createProject,
  deleteProject,
  duplicateProject,
  getProject,
  listProjects,
  renameProject,
  updateProject,
} from "@/lib/storage/projects-repository";

function draft(name = "Menu QR") {
  const content = createDefaultContent("url");
  content.values.url.url = "example.com/menu";
  return { name, content, design: createDefaultDesign(), thumbnail: null };
}

beforeEach(() => {
  resetDatabaseConnection();
  globalThis.indexedDB = new IDBFactory();
});

describe("project repository", () => {
  it("saves and loads a project with its content and design", async () => {
    const created = await createProject(draft());
    expect(created.id).toBeTruthy();
    expect(created.createdAt).toBe(created.updatedAt);
    const loaded = await getProject(created.id);
    expect(loaded).toEqual(created);
    expect(loaded?.content.values.url.url).toBe("example.com/menu");
  });

  it("does not share references with the caller", async () => {
    const input = draft();
    const created = await createProject(input);
    input.design.dots.color = "#ff0000";
    expect((await getProject(created.id))?.design.dots.color).toBe(createDefaultDesign().dots.color);
  });

  it("lists projects most recently updated first", async () => {
    const a = await createProject(draft("A"));
    const b = await createProject(draft("B"));
    await updateProject(a.id, { design: { ...a.design, margin: 20 } });
    const list = await listProjects();
    expect(list.map((p) => p.name)).toEqual(["A", "B"]);
    expect(list[0].design.margin).toBe(20);
    expect(b.id).not.toBe(a.id);
  });

  it("renames with validation", async () => {
    const p = await createProject(draft());
    const renamed = await renameProject(p.id, "  Spring   menu  ");
    expect(renamed.name).toBe("Spring menu");
    expect(renamed.updatedAt).toBeGreaterThan(p.updatedAt);
    await expect(renameProject(p.id, "   ")).rejects.toBeInstanceOf(InvalidProjectNameError);
    await expect(renameProject(p.id, "x".repeat(81))).rejects.toBeInstanceOf(InvalidProjectNameError);
    await expect(createProject(draft(""))).rejects.toBeInstanceOf(InvalidProjectNameError);
  });

  it("duplicates a project as an independent copy", async () => {
    const p = await createProject(draft("Flyer"));
    const copy = await duplicateProject(p.id, (n) => `${n} (copy)`);
    expect(copy.id).not.toBe(p.id);
    expect(copy.name).toBe("Flyer (copy)");
    expect(copy.content).toEqual(p.content);
    await renameProject(copy.id, "Changed");
    expect((await getProject(p.id))?.name).toBe("Flyer");
    expect(await listProjects()).toHaveLength(2);
  });

  it("deletes projects", async () => {
    const p = await createProject(draft());
    await deleteProject(p.id);
    expect(await getProject(p.id)).toBeNull();
    expect(await listProjects()).toEqual([]);
  });

  it("throws for unknown projects", async () => {
    await expect(updateProject("missing", { name: "x" })).rejects.toBeInstanceOf(ProjectNotFoundError);
    await expect(duplicateProject("missing", (n) => n)).rejects.toBeInstanceOf(ProjectNotFoundError);
  });

  it("upgrades records saved without newer fields", async () => {
    const p = await createProject(draft());
    const legacy = { ...p, design: { size: 320 }, thumbnail: undefined };
    const { withStore } = await import("@/lib/storage/db");
    await withStore("readwrite", (store) => store.put(legacy));
    const loaded = await getProject(p.id);
    expect(loaded?.design.size).toBe(320);
    expect(loaded?.design.dots.style).toBe(createDefaultDesign().dots.style);
    expect(loaded?.thumbnail).toBeNull();
  });
});
