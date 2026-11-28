# Paradox Code — Write. Build. Innovate.

**Paradox Code** is a local-first, privacy-focused, browser-based Integrated Development Environment developed under **Paradox Orbit**.

All project files, settings, and execution history stay in your browser's IndexedDB database with zero backend server, zero cloud database, and zero mandatory accounts.

## Key Features

- **VS Code-Inspired Interface**: Multi-tab Monaco Editor, split editor, File Explorer with drag-and-drop and context menus, Command Palette (`Ctrl+Shift+P`), Quick Open (`Ctrl+P`), Search Across Files (`Ctrl+Shift+F`), Problems panel, and 7 built-in themes.
- **Python Execution (Pyodide WebAssembly)**: Runs locally inside a dedicated Web Worker with interactive `input()`, VFS file sync, traceback line markers, on-demand packages (`numpy`, `pandas`, `matplotlib`, `sympy`, `scikit-learn`), and Matplotlib PNG chart export.
- **Web Development Workspace**: HTML, CSS, JavaScript, TypeScript, JSON, SVG, and local assets with an isolated sandboxed `<iframe>` live preview (`sandbox="allow-scripts"`), responsive viewports, zoom, and console bridge.
- **JavaScript & TypeScript Workers**: Isolated Web Worker execution with TypeScript compilation and hard worker termination for infinite loops.
- **C & C++ Local Engine (JSCPP)**: Web Worker interpreter supporting `stdio.h`, `iostream`, `cmath`, `cstring`, loops, arrays, functions, pointers, and structs. *(Core interpreter subset; full GCC/POSIX syscalls are not available in-browser.)*
- **SQLite Workspace (`sql.js`)**: Local WebAssembly SQLite engine with table/schema inspection, CSV import/export, and `.sqlite` file import/download.
- **Virtual Terminal (`xterm.js`)**: Browser-sandboxed VFS terminal supporting `ls`, `pwd`, `cd`, `mkdir`, `touch`, `cat`, `rm`, `echo`, `python`, `run`, `format`, `clear`, and command history.
- **21 Project Templates**: Ready-to-run starters across Python, C/C++, Web Development, SQL, Markdown, and TypeScript.
- **Import & Export**: Native `.pcode` project archives, `.zip` import/export (with ZIP bomb & path traversal checks), individual file downloads, and File System Access API folder integration where supported.
- **Offline PWA Support**: Installable Progressive Web App with Service Worker asset caching and an on-demand Language Runtime Manager.

## Language Support Summary

- **Executable / Previewable Locally**: Python (Pyodide WASM), JavaScript (Worker), TypeScript (Local TS + Worker), C & C++ (JSCPP Worker Subset), HTML / CSS / Markdown (Sandboxed Live Preview), SQL (SQLite WASM).
- **Syntax Highlighting & Editing Only**: Java, PHP, Kotlin, Rust, Go, XML, YAML, JSON (with schema/syntax check & Prettier formatting), Bash/Shell.

## Local Development

```bash
npm install
npm run dev
```

Run unit tests:

```bash
npx --yes tsx --test src/filesystem/vfs.test.ts src/analyzers/codeAnalyzer.test.ts src/preview/previewBuilder.test.ts src/importers/zipSecurity.test.ts
```

Build production bundle:

```bash
npm run build
```

## GitHub Pages Deployment

Paradox Code includes `.github/workflows/deploy.yml` configured with `VITE_BASE_PATH=/paradox-code/` and HashRouter (`#/`) routing so static hosting never returns 404 errors on refresh.

1. Push this repository to GitHub with `main` as your default branch.
2. Open **Settings → Pages** in your GitHub repository and set **Source** to **GitHub Actions**.
3. If your repository name is not `paradox-code`, update `VITE_BASE_PATH` in `.github/workflows/deploy.yml` to `/<your-repo-name>/`.
4. Push to `main` (or trigger the workflow manually) — your app will deploy to `https://<yourusername>.github.io/paradox-code/`.

---

© 2026 Paradox Orbit. All rights reserved.
