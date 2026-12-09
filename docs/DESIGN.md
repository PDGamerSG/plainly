# Design

Plainly is a quiet workbench: zinc neutrals, one warm amber accent that works like a highlighter pen, and colour kept for meaning. Tokens live in `src/app/globals.css`; components use them through Tailwind classes.

## Tokens

| Token | Light (default) | Dark | Used for |
| --- | --- | --- | --- |
| `--background` | white | zinc 950 | Page |
| `--card` | zinc 50 | zinc 900 | Panels, tables, inputs on cards |
| `--primary` | zinc 900 | amber `#f5b85a` | Solid buttons |
| `--brand` | amber `#b45309` | amber `#f5b85a` | Active navigation, the lead figure, links and small icons |
| `--highlight` | `#fcd779` | `#f5b85a` | `.mark`: quoted evidence and the word "Plainly." in the headline |
| `--risk-high` / `--risk-medium` / `--risk-low` | red / orange / blue | lighter tints | Flags, overdue dates, status pills |
| `--safe` | green | mint | Low scam scores, "on track" |
| `--radius` | 12px controls, 16px cards | same | Every rounded corner |

Type is Onest for text and headings (`font-display` sets weight 600 and tight tracking) and Geist Mono for document text. Money and counts use `.figure` for tabular numbers. The page background has a faint 44px grid and a soft amber glow at the top.

## Layout

- **Landing** (`src/components/site/landing.tsx`): a header with links, the headline, two actions, and a picture of a report in the real layout (`hero-document.tsx`).
- **App pages** (`src/components/app-shell/app-sidebar.tsx`): a full-height 256px sidebar (my documents, new document, navigation with the vault count, the open report's sections, recent reports, the privacy note) and a top bar with breadcrumbs, search, language, text size and theme. Under 1024px the sidebar becomes a drawer.
- **Page heading** (`PageHeading`): a small kicker with an icon, the title, one line of context, and the page's actions on the right.
- **Report**: the lead figure sits beside three quieter ones (amount due, next deadline, flags, scam risk). The lead is a likely scam's score, else the amount due, else the next deadline. Toolbar buttons show labels only when the report column is wide (a container query), otherwise icons with titles.

## Themes, language and text size

Light is the default. The theme, the interface language (English or Hindi) and the text size (100%, 112.5%, 125%) are stored in `localStorage` and applied by a script before first paint (`src/lib/boot-scripts.ts`), so there is no flash.

## Accessibility

- A skip link to the main content on every app page.
- Real buttons and links, radio groups for toggles, `aria-current` on the active page and section.
- Colour is never the only signal: every status pill and flag has a word.
- Motion is limited to short colour and transform transitions, and `prefers-reduced-motion` turns transitions off.
- Read-aloud, print styles and three text sizes.

No WCAG audit has been done.
