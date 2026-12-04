# QR Studio

A modern, customizable QR code generator with live preview, logo integration, and high-quality exports. Create QR codes for links, text, Wi-Fi, contacts, email, phone numbers, WhatsApp, and locations — right in your browser.

## Getting started

### Requirements

- Node.js 20.9 or newer
- npm

### Installation

Clone the repository and install the dependencies:

```bash
git clone https://github.com/OSVYN/QR-Code-Generator.git
cd QR-Code-Generator
npm install
```

### Run locally

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Features

- Generate QR codes for websites, plain text, Wi-Fi, email, phone, SMS, vCard contacts, WhatsApp, and locations.
- Customize colors, gradients, patterns, corner styles, backgrounds, and logos.
- Preview changes instantly and check QR readability.
- Export as PNG, SVG, JPEG, or PDF.
- Save, rename, duplicate, search, and manage designs locally.
- English, French, and Arabic interfaces with full RTL support.
- Dark, light, and system themes.

## Development commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript checks |
| `npm test` | Run unit tests |
| `npm run build` | Create a production build |
| `npm start` | Run the production server |

## Production build

```bash
npm run build
npm start
```

## Notes

- QR generation and customization run in the browser.
- Saved projects are stored locally on your device.
- No backend or API key is required.

## License

This project is licensed under the [MIT License](LICENSE).
