import { describe, expect, it } from "vitest";
import {
  buildEmail,
  buildLocation,
  buildPhone,
  buildQrData,
  buildSms,
  buildText,
  buildUrl,
  buildVCard,
  buildWhatsApp,
  buildWifi,
  escapeVCardValue,
  escapeWifiValue,
  normalizePhone,
  normalizeUrl,
} from "@/lib/qr/content";
import { createDefaultContentValues } from "@/lib/qr/defaults";

const values = createDefaultContentValues();

describe("URL content", () => {
  it("adds https:// to bare domains", () => {
    expect(normalizeUrl("example.com/path")).toBe("https://example.com/path");
    expect(buildUrl({ url: "  example.com " })).toBe("https://example.com");
  });
  it("keeps existing schemes", () => {
    expect(buildUrl({ url: "http://example.com" })).toBe("http://example.com");
  });
});

describe("plain text", () => {
  it("encodes text verbatim, including non-Latin characters", () => {
    expect(buildText({ text: "مرحبا\nsecond line" })).toBe("مرحبا\nsecond line");
  });
});

describe("Wi-Fi formatting", () => {
  it("formats a WPA network", () => {
    expect(buildWifi({ ssid: "Home", password: "secret123", encryption: "WPA", hidden: false })).toBe(
      "WIFI:T:WPA;S:Home;P:secret123;;",
    );
  });
  it("escapes reserved characters", () => {
    expect(escapeWifiValue(String.raw`a;b,c:d"e\f`)).toBe(String.raw`a\;b\,c\:d\"e\\f`);
    expect(buildWifi({ ssid: "Café;5G", password: 'p:a"ss,word', encryption: "WPA", hidden: false })).toBe(
      String.raw`WIFI:T:WPA;S:Café\;5G;P:p\:a\"ss\,word;;`,
    );
  });
  it("omits the password for open networks and flags hidden networks", () => {
    expect(buildWifi({ ssid: "Guest", password: "ignored", encryption: "nopass", hidden: true })).toBe(
      "WIFI:T:nopass;S:Guest;H:true;;",
    );
  });
  it("supports WEP", () => {
    expect(buildWifi({ ssid: "Old", password: "abcde", encryption: "WEP", hidden: false })).toBe(
      "WIFI:T:WEP;S:Old;P:abcde;;",
    );
  });
});

describe("email, phone, SMS and WhatsApp", () => {
  it("builds a mailto link with encoded subject and body", () => {
    expect(buildEmail({ to: "hi@example.com", subject: "Hello there", body: "Line 1\nLine & 2" })).toBe(
      "mailto:hi@example.com?subject=Hello%20there&body=Line%201%0ALine%20%26%202",
    );
    expect(buildEmail({ to: "hi@example.com", subject: "", body: "" })).toBe("mailto:hi@example.com");
  });
  it("normalises phone numbers", () => {
    expect(normalizePhone(" +1 (555) 010-9999 ")).toBe("+15550109999");
    expect(buildPhone({ phone: "+33 1 23 45 67 89" })).toBe("tel:+33123456789");
  });
  it("builds SMSTO payloads", () => {
    expect(buildSms({ phone: "+1 555 0100", message: "On my way" })).toBe("SMSTO:+15550100:On my way");
    expect(buildSms({ phone: "5550100", message: "  " })).toBe("SMSTO:5550100");
  });
  it("builds wa.me links with digits only", () => {
    expect(buildWhatsApp({ phone: "+971 50 123 4567", message: "Hi! ¿Qué tal?" })).toBe(
      "https://wa.me/971501234567?text=Hi!%20%C2%BFQu%C3%A9%20tal%3F",
    );
  });
});

describe("location", () => {
  const base = values.location;
  it("builds a Google Maps search link from coordinates", () => {
    expect(buildLocation({ ...base, latitude: "48.8584", longitude: "2.2945" })).toBe(
      "https://www.google.com/maps/search/?api=1&query=48.8584%2C2.2945",
    );
  });
  it("builds a geo URI with an optional label", () => {
    expect(buildLocation({ ...base, format: "geo", latitude: "-33.8568", longitude: "151.2153", label: "Opera House" })).toBe(
      "geo:-33.8568,151.2153?q=-33.8568,151.2153(Opera%20House)",
    );
  });
  it("passes through a maps URL", () => {
    expect(buildLocation({ ...base, mode: "url", mapsUrl: "maps.app.goo.gl/abc" })).toBe("https://maps.app.goo.gl/abc");
  });
});

describe("vCard formatting", () => {
  it("escapes special characters per RFC 6350", () => {
    expect(escapeVCardValue("a,b;c\\d\ne")).toBe(String.raw`a\,b\;c\\d\ne`);
  });

  it("produces a complete vCard 3.0 with CRLF line endings", () => {
    const card = buildVCard({
      ...values.vcard,
      firstName: "Layla",
      lastName: "Haddad",
      organization: "Acme, Inc.",
      title: "Designer",
      mobile: "+44 7700 900123",
      email: "layla@example.com",
      website: "example.com",
      street: "1 Main St",
      city: "London",
      postalCode: "N1 1AA",
      country: "UK",
      note: "Met at; the expo",
    });
    expect(card.split("\r\n")).toEqual([
      "BEGIN:VCARD",
      "VERSION:3.0",
      "N:Haddad;Layla;;;",
      "FN:Layla Haddad",
      String.raw`ORG:Acme\, Inc.`,
      "TITLE:Designer",
      "TEL;TYPE=CELL:+447700900123",
      "EMAIL;TYPE=INTERNET:layla@example.com",
      "URL:https://example.com",
      "ADR;TYPE=WORK:;;1 Main St;London;;N1 1AA;UK",
      String.raw`NOTE:Met at\; the expo`,
      "END:VCARD",
    ]);
  });

  it("falls back to the organisation for the formatted name", () => {
    const card = buildVCard({ ...values.vcard, organization: "Studio" });
    expect(card).toContain("FN:Studio");
    expect(card).not.toContain("ADR");
  });
});

describe("buildQrData dispatch", () => {
  it("routes each type to its builder", () => {
    expect(buildQrData("phone", { phone: "123" })).toBe("tel:123");
    expect(buildQrData("text", { text: "x" })).toBe("x");
  });
});
