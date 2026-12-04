import { describe, expect, it } from "vitest";
import { createDefaultContent, createDefaultContentValues } from "@/lib/qr/defaults";
import {
  QR_BYTE_CAPACITY,
  generateQrData,
  isValidEmail,
  isValidHttpUrl,
  isValidPhone,
  validateContent,
} from "@/lib/qr/validation";
import { analyzeScannability, contrastRatio, isValidHexColor } from "@/lib/qr/scannability";
import { createDefaultDesign, normalizeContent, normalizeDesign } from "@/lib/qr/defaults";
import { toQrStylingOptions, toUtf8BinaryString } from "@/lib/qr/options";

const v = createDefaultContentValues();

describe("primitive validators", () => {
  it("validates emails", () => {
    expect(isValidEmail("a@b.co")).toBe(true);
    expect(isValidEmail("a@b")).toBe(false);
    expect(isValidEmail("a b@c.com")).toBe(false);
  });
  it("validates phone numbers", () => {
    expect(isValidPhone("+1 (555) 010-9999")).toBe(true);
    expect(isValidPhone("12")).toBe(false);
    expect(isValidPhone("call me")).toBe(false);
    expect(isValidPhone("1234567890123456")).toBe(false);
  });
  it("validates http(s) URLs", () => {
    expect(isValidHttpUrl("example.com")).toBe(true);
    expect(isValidHttpUrl("https://sub.example.co.uk/a?b=c")).toBe(true);
    expect(isValidHttpUrl("not a url")).toBe(false);
    expect(isValidHttpUrl("https://localhost:3000")).toBe(true);
    expect(isValidHttpUrl("https://example")).toBe(false);
  });
});

describe("content validation", () => {
  it("requires a URL and rejects other protocols", () => {
    expect(validateContent("url", { url: "" })).toEqual({ url: { key: "validation.required" } });
    expect(validateContent("url", { url: "javascript:alert(1)" }).url.key).toBe("validation.urlProtocol");
    expect(validateContent("url", { url: "example.com" })).toEqual({});
  });

  it("enforces Wi-Fi password rules per encryption", () => {
    const wifi = { ...v.wifi, ssid: "Home" };
    expect(validateContent("wifi", { ...wifi, password: "short" }).password.key).toBe("validation.wpaLength");
    expect(validateContent("wifi", { ...wifi, password: "longenough" })).toEqual({});
    expect(validateContent("wifi", { ...wifi, encryption: "WEP", password: "abcdef" }).password.key).toBe("validation.wepLength");
    expect(validateContent("wifi", { ...wifi, encryption: "nopass", password: "" })).toEqual({});
    expect(validateContent("wifi", { ...wifi, ssid: "x".repeat(33), encryption: "nopass" }).ssid.key).toBe("validation.ssidLength");
  });

  it("requires a name or organisation on vCards and checks optional fields", () => {
    expect(validateContent("vcard", v.vcard).firstName.key).toBe("validation.vcardName");
    const errors = validateContent("vcard", { ...v.vcard, lastName: "Doe", email: "nope", website: "bad url", mobile: "abc" });
    expect(Object.keys(errors).sort()).toEqual(["email", "mobile", "website"]);
    expect(validateContent("vcard", { ...v.vcard, organization: "Acme" })).toEqual({});
  });

  it("validates coordinates", () => {
    const loc = v.location;
    expect(validateContent("location", { ...loc, latitude: "91", longitude: "0" }).latitude.key).toBe("validation.latitude");
    expect(validateContent("location", { ...loc, latitude: "10", longitude: "-181" }).longitude.key).toBe("validation.longitude");
    expect(validateContent("location", { ...loc, latitude: "12.5", longitude: "-7.25" })).toEqual({});
    expect(validateContent("location", { ...loc, mode: "url", mapsUrl: "" }).mapsUrl.key).toBe("validation.required");
  });

  it("validates WhatsApp, SMS, email and phone", () => {
    expect(validateContent("whatsapp", { phone: "12345", message: "" }).phone.key).toBe("validation.whatsappPhone");
    expect(validateContent("sms", { phone: "", message: "hi" }).phone.key).toBe("validation.required");
    expect(validateContent("email", { to: "x", subject: "", body: "" }).to.key).toBe("validation.email");
    expect(validateContent("phone", { phone: "+15550100" })).toEqual({});
  });
});

describe("generateQrData", () => {
  it("reports empty, invalid content", () => {
    const result = generateQrData(createDefaultContent("url"), "M");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.empty).toBe(true);
  });

  it("returns data and byte length for valid content", () => {
    const content = createDefaultContent("text");
    content.values.text.text = "héllo";
    const result = generateQrData(content, "M");
    expect(result).toEqual({ ok: true, data: "héllo", bytes: 6 });
  });

  it("rejects payloads exceeding the capacity of the error correction level", () => {
    const content = createDefaultContent("text");
    content.values.text.text = "a".repeat(QR_BYTE_CAPACITY.H + 1);
    const high = generateQrData(content, "H");
    expect(high.ok).toBe(false);
    if (!high.ok) expect(high.errors._form.key).toBe("validation.tooLong");
    expect(generateQrData(content, "L").ok).toBe(true);
  });
});

describe("scannability analysis", () => {
  it("computes WCAG contrast", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 0);
    expect(isValidHexColor("#abc")).toBe(true);
    expect(isValidHexColor("blue")).toBe(false);
  });

  it("accepts the default design", () => {
    expect(analyzeScannability(createDefaultDesign()).status).toBe("good");
  });

  it("flags low contrast and inverted colours", () => {
    const d = createDefaultDesign();
    d.dots.color = "#eeeeee";
    d.cornerSquares.color = "#eeeeee";
    d.cornerDots.color = "#eeeeee";
    const report = analyzeScannability(d);
    expect(report.status).toBe("error");
    expect(report.issues.map((i) => i.id)).toContain("contrast");

    const inv = createDefaultDesign();
    inv.background.color = "#000000";
    inv.dots.color = inv.cornerDots.color = inv.cornerSquares.color = "#ffffff";
    expect(analyzeScannability(inv).issues.map((i) => i.id)).toContain("inverted");
  });

  it("warns about logos with low error correction or excessive size", () => {
    const d = createDefaultDesign();
    d.logo.src = "data:image/png;base64,AAAA";
    d.errorCorrectionLevel = "M";
    d.logo.size = 0.4;
    expect(analyzeScannability(d).issues.map((i) => i.id)).toEqual(expect.arrayContaining(["logo-ec", "logo-size"]));
    d.errorCorrectionLevel = "H";
    d.logo.size = 0.3;
    expect(analyzeScannability(d).status).toBe("good");
  });

  it("considers gradient stops", () => {
    const d = createDefaultDesign();
    d.dots.gradient = { ...d.dots.gradient, enabled: true, startColor: "#000000", endColor: "#f0f0f0" };
    expect(analyzeScannability(d).status).toBe("error");
  });
});

describe("rendering options", () => {
  it("encodes payloads as UTF-8 byte strings", () => {
    expect(toUtf8BinaryString("é")).toBe("Ã©");
    expect(toUtf8BinaryString("abc")).toBe("abc");
  });

  it("scales margins with the output size and keeps JPEG opaque", () => {
    const d = createDefaultDesign();
    d.background.transparent = true;
    const opts = toQrStylingOptions(d, "hi", { size: d.size * 4, type: "canvas", opaqueBackground: true });
    expect(opts.width).toBe(1200);
    expect(opts.margin).toBe(d.margin * 4);
    expect(opts.backgroundOptions?.color).toBe("#ffffff");
    expect(toQrStylingOptions(d, "hi").backgroundOptions?.color).toBe("transparent");
  });

  it("maps gradients and logos", () => {
    const d = createDefaultDesign();
    d.dots.gradient.enabled = true;
    d.dots.gradient.rotation = 90;
    d.logo.src = "data:image/png;base64,AAAA";
    const opts = toQrStylingOptions(d, "hi");
    expect(opts.dotsOptions?.gradient?.rotation).toBeCloseTo(Math.PI / 2);
    expect(opts.image).toBe(d.logo.src);
    expect(opts.imageOptions?.imageSize).toBe(d.logo.size);
    expect(toQrStylingOptions(createDefaultDesign(), "hi").image).toBe("");
  });
});

describe("normalisation of stored data", () => {
  it("fills missing design and content fields", () => {
    const design = normalizeDesign({ size: 400, dots: { style: "dots" } } as never);
    expect(design.size).toBe(400);
    expect(design.dots.style).toBe("dots");
    expect(design.dots.gradient.type).toBe("linear");
    const content = normalizeContent({ type: "wifi", values: { wifi: { ssid: "X" } } } as never);
    expect(content.values.wifi).toEqual({ ssid: "X", password: "", encryption: "WPA", hidden: false });
    expect(content.values.url).toEqual({ url: "" });
    expect(normalizeContent({ type: "bogus" } as never).type).toBe("url");
  });
});

describe("design presets", () => {
  it("all produce scannable designs", async () => {
    const { DESIGN_PRESETS } = await import("@/lib/qr/presets");
    for (const p of DESIGN_PRESETS) {
      const report = analyzeScannability(p.apply(createDefaultDesign()));
      expect(report.status, p.id).toBe("good");
      expect(report.contrast, p.id).toBeGreaterThanOrEqual(4.5);
    }
  });
});
