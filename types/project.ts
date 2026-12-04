import type { QrContentState, QrDesign } from "./qr";

export interface QrProject {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  content: QrContentState;
  design: QrDesign;
  /** Small PNG preview as a data URL, generated on save. */
  thumbnail: string | null;
}

export type NewQrProject = Omit<QrProject, "id" | "createdAt" | "updatedAt">;
