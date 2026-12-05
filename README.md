# NEXORA — Intelligence for a Living Planet

Official web application for **NEXORA**, an emerging environmental technology venture founded in India, focused on building intelligent environmental data platforms starting with **NEXORA Air Intelligence**.

## Tech Stack
- **React 19 + Vite**
- **Space Grotesk** (headings) & **Inter** (body)
- **Lucide React** icons
- Modular CSS with custom design tokens (`src/styles/tokens.css`)

## Running Without a Server (Offline / Double-Click)

You do **not** need a server to run the website. Simply double-click:

- `index.html` (or `dist/index.html`)

Everything (HTML, CSS, JavaScript, React, icons, and SVG visualisations) is compiled into a single self-contained file that runs directly over `file://` in any browser.

> Note: `app.html` is the source HTML template used by Vite during development (`npm run dev`) and builds (`npm run build`).

## Getting Started (Development Mode)

```bash
npm install
npm run dev
```

To create a production build:

```bash
npm run build
npm run preview
```

## Notes
- All metrics displayed in the **NEXORA Air Intelligence** dashboard are clearly labeled **DEMONSTRATION DATA** for interface preview purposes only.
- The contact form performs client-side validation and prepares the inquiry locally; connect a backend endpoint or form service in `src/components/ContactSection.jsx` for live delivery.


## Multi-page structure

The site is now a multi-page app using `HashRouter` (so the single-file `index.html` still works by double-click).
Pages: Home, About, Air Intelligence, Technology (+ Research), Divisions, Founder, Contact.
Page transitions use `framer-motion` and are disabled automatically for `prefers-reduced-motion`.
Section components, text, backend and API code are unchanged; only routing and navigation were rewired.
