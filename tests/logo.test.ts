import { describe, expect, it } from "vitest";
import { LOGO_MAX_BYTES, LogoError, validateLogoFile } from "@/lib/qr/logo";

function code(fn: () => void): string | undefined {
  try {
    fn();
    return undefined;
  } catch (e) {
    return e instanceof LogoError ? e.code : "unexpected";
  }
}

describe("logo upload validation", () => {
  it("accepts supported images", () => {
    for (const type of ["image/png", "image/jpeg", "image/svg+xml", "image/webp"]) {
      expect(code(() => validateLogoFile({ type, size: 1000 }))).toBeUndefined();
    }
  });
  it("recognises SVGs without a MIME type by extension", () => {
    expect(code(() => validateLogoFile({ type: "", size: 10, name: "logo.SVG" }))).toBeUndefined();
  });
  it("rejects other file types", () => {
    expect(code(() => validateLogoFile({ type: "application/pdf", size: 10 }))).toBe("type");
    expect(code(() => validateLogoFile({ type: "image/gif", size: 10 }))).toBe("type");
  });
  it("rejects files over 2 MB with the size in the error", () => {
    try {
      validateLogoFile({ type: "image/png", size: LOGO_MAX_BYTES + 300_000 });
      expect.unreachable();
    } catch (e) {
      expect((e as LogoError).code).toBe("size");
      expect((e as LogoError).sizeMb).toBe("2.3");
    }
  });
  it("rejects empty files", () => {
    expect(code(() => validateLogoFile({ type: "image/png", size: 0 }))).toBe("read");
  });
});
