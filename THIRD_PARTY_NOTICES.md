# Third-party notices

Plainly is MIT licensed (see [LICENSE](LICENSE)). It bundles or downloads the following third-party work at runtime. Versions are the ones in `package-lock.json` when this file was written.

## Fonts

| Font | Source | License |
| --- | --- | --- |
| Onest | Google Fonts, served through `next/font/google` (`src/app/layout.tsx`) | SIL Open Font License 1.1 |
| Geist Mono | Google Fonts, served through `next/font/google` | SIL Open Font License 1.1 |

## Icons

Lucide icons (`lucide-react` 1.89.0), ISC License. Some icons derive from Feather, MIT License.

## Code shipped to the browser

| Package | Version | License |
| --- | --- | --- |
| next | 16.5.1 | MIT |
| react, react-dom | 19.3.1 | MIT |
| @base-ui/react | 1.9.0 | MIT |
| cmdk | 1.1.1 | MIT |
| sonner | 2.0.8 | MIT |
| motion | 15.0.2 | MIT |
| zod | 4.6.7 | MIT |
| unpdf (bundles pdf.js) | 3.0.0 | MIT (pdf.js: Apache-2.0) |
| tesseract.js | 7.0.0 | Apache-2.0 |
| class-variance-authority, clsx, tailwind-merge | see `package-lock.json` | Apache-2.0, MIT, MIT |

tesseract.js downloads its worker, the WebAssembly core and language data (`eng`, `hin`, `ben`, `tam`, `tel`, `kan`, `mal`, `guj`, `pan`, `spa`) from a public CDN when a photo is read. The trained language data is Apache-2.0.

Components in `src/components/ui` were generated with the shadcn CLI (MIT) and edited for this project.

## Server-side packages

| Package | Version | License |
| --- | --- | --- |
| @anthropic-ai/sdk | 1.18.0 | Apache-2.0 |
| neo4j-driver | 6.3.2 | Apache-2.0 |

## Hosted services

Claude (Anthropic), Sarvam AI, Neo4j Aura, Wolfram|Alpha, Render and Namecheap are used under their own terms of service. None is required to run Plainly.
