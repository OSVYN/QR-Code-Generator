# QR Studio

QR Studio is a QR code creation and customization studio. Pick what the code should open, style it, check that it will scan, and export it as PNG, SVG, JPEG or a print-ready PDF. Everything runs in the browser and designs are saved locally — nothing is uploaded to a server.

The interface is available in English, French and Arabic (with full right-to-left layout), in dark and light themes.

## Features

**Content types** — each with its own fields, validation and correctly formatted payload:

| Type | Encoded as |
| --- | --- |
| Website | `https://…` (scheme added automatically) |
| Text | UTF-8 text, including Arabic, accents and emoji |
| Wi-Fi | `WIFI:T:WPA;S:…;P:…;H:true;;` with reserved characters escaped |
| Email | `mailto:` with encoded subject and body |
| Phone | `tel:` with formatting characters removed |
| SMS | `SMSTO:number:message` |
| Contact | vCard 3.0 (RFC 6350 escaping, CRLF line endings) |
| WhatsApp | `https://wa.me/<number>?text=…` |
| Location | Google Maps search link or `geo:` URI from coordinates, or a pasted maps link; can use the device location |

**Customization studio**

- Pattern, corner frame and corner center shapes (6 / 3 / 2 styles)
- Solid or gradient (linear with angle, or radial) pattern colors
- Custom background color, background gradient or transparent background
- Logo upload (PNG, JPG, SVG, WebP up to 2 MB) with size, clear space and dot removal controls — SVGs and oversized images are rasterised so every export looks the same
- Design size, quiet zone (margin) and error correction level (L/M/Q/H)
- Six contrast-checked presets
- Live preview on a print-proof stage, updated on every change

**Scan check** — a live readability analysis that flags low contrast (WCAG contrast ratio), inverted colors, logos that are too large for the selected error correction level, and a missing quiet zone. Adding a logo raises error correction to High automatically.

**Export**

- PNG and JPEG from 128 to 4096 px (presets or a custom size)
- SVG (vector, logo embedded)
- PDF on A4, US Letter or a page fitted to the code, at a chosen printed size in millimetres, embedded at 300 DPI
- JPEG always gets an opaque background; PNG, SVG and PDF keep transparency

**Projects**

- Save designs locally (IndexedDB), with an auto-generated thumbnail
- Rename, duplicate and delete (with confirmation)
- Reopen and keep editing; search and sort on the dashboard
- Unsaved-change indicator, <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>S</kbd> to save, and a warning before leaving with unsaved changes

**Experience**

- Dark theme by default, plus light and system themes
- English, French and Arabic, chosen from the language menu or the browser's language; the server renders the right language and direction on first paint
- Toast notifications, loading skeletons, empty, error and not-found states
- Keyboard accessible, labelled controls, visible focus, reduced-motion support, responsive down to small phones

## Screenshots

| Dashboard | Editor |
| --- | --- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Editor](docs/screenshots/editor.png) |
| **Arabic (RTL)** | **Export** |
| ![Arabic editor](docs/screenshots/editor-ar.png) | ![Export dialog](docs/screenshots/export.png) |

## Technology stack

- [Next.js 16](https://nextjs.org) (App Router) and React 19
- TypeScript 5 (strict)
- Tailwind CSS 4 with [shadcn/ui](https://ui.shadcn.com) components on Radix UI
- [Lucide](https://lucide.dev) icons
- [qr-code-styling](https://github.com/kozakdenys/qr-code-styling) for QR rendering
- [jsPDF](https://github.com/parallax/jsPDF) for PDF export
- IndexedDB for local persistence (small built-in wrapper, no extra dependency)
- [next-themes](https://github.com/pacocoursey/next-themes) and [sonner](https://sonner.emilkowal.ski) for theming and toasts
- [Vitest](https://vitest.dev) with fake-indexeddb for tests

## Getting started

Requirements: Node.js 20.9 or newer and npm.

```bash
git clone https://github.com/<your-account>/qr-studio.git
cd qr-studio
npm install
npm run dev
```

Open http://localhost:3000.

> Fonts are loaded through `next/font/google`, which downloads them at build time. Builds need network access to Google Fonts the first time.

## Development commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Type-check with `tsc --noEmit` |
| `npm test` | Run the unit tests once |
| `npm run test:watch` | Run the tests in watch mode |
| `npm run check` | Lint, type-check, test and build in one go |

## Building for production

```bash
npm run build
npm start
```

`npm start` serves the optimised build on port 3000. Pages are rendered on the server so that the language and text direction are correct on first paint; all QR work happens in the browser.

## Project architecture

```
app/                     Routes: dashboard (/), editor (/editor), error and not-found pages
components/
  ui/                    shadcn/ui primitives (button, dialog, select, slider, tabs, …)
  layout/                App header, brand mark, language switcher, theme toggle
  feedback/              Shared empty / error state panel
  providers.tsx          Theme, i18n, text direction, tooltips and toasts
features/
  qr-generator/          Content type definitions, type picker and schema-driven form
  qr-editor/             Editor screen, live preview, scan check, design / logo / settings panels, export dialog
  projects/              Dashboard, project card, rename dialog, projects hook
lib/
  qr/                    Pure QR logic: payload builders, validation, capacity, defaults, presets,
                         scannability analysis, qr-code-styling option mapping, rendering, logo handling
  export/                Export settings, PDF layout, file naming and the export pipeline
  storage/               IndexedDB wrapper and project repository
  i18n/                  Locale config, translation and pluralisation, React provider
hooks/                   Shared React hooks
types/                   Domain types (content, design, project)
locales/                 en.json, fr.json, ar.json — all UI text lives here
tests/                   Vitest unit tests
```

Design decisions worth knowing:

- **QR logic is UI-free.** Everything under `lib/qr` and `lib/export` is plain TypeScript, unit-tested in Node, and the React components only call into it.
- **UTF-8 safe encoding.** qr-code-styling's default encoder truncates characters outside Latin-1. Payloads are converted to UTF-8 bytes first (`toUtf8BinaryString`), so Arabic text, accents and emoji scan correctly.
- **Capacity checks.** Payloads are checked against the byte capacity of the selected error correction level before rendering, with a clear message instead of a failed render.
- **Forward-compatible storage.** Saved projects are merged with current defaults when loaded, so designs saved by older versions keep working.
- **Translations are complete by test.** A test fails if any locale is missing a key or a placeholder that English has.

## Testing

```bash
npm test
```

The suite covers payload generation for every content type (including Wi-Fi escaping and vCard formatting), input validation, QR capacity limits, the scannability analysis and presets, option mapping, project save / load / update / rename / duplicate / delete (against an in-memory IndexedDB), logo upload validation, export settings, PDF layout and PDF generation, and translation completeness, plural rules and locale detection.

## License

[MIT](LICENSE)
