# TinyNote

A cross-platform code editor with a file explorer sidebar, markdown preview, syntax highlighting, and theme support (dark/light).

## Install

### Windows

**Portable** — download `dist/TinyNote 1.0.0.exe` and run it directly. No install needed.

**Installer** — run `dist/TinyNote Setup 1.0.0.exe` to install to Program Files with a desktop shortcut.

### Linux

Build from source (see below).

### macOS

Download `dist/TinyNote-1.0.0.dmg`, open it, and drag TinyNote to Applications.

### Build from source (all platforms)

Requires Node.js 18+ and npm.

```sh
git clone <repo-url>
cd TinyNote
npm install
npm start            # run in dev mode
npm run dist:win     # build Windows .exe + installer
npm run dist:linux   # build Linux AppImage + .deb
npm run dist:mac     # build macOS .dmg + .zip
```

Output goes to `dist/`.

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Ctrl+N` | New file |
| `Ctrl+O` | Open file |
| `Ctrl+Shift+O` | Open folder |
| `Ctrl+S` | Save |
| `Ctrl+Shift+S` | Save As |
| `Ctrl+W` | Close tab |
| `Ctrl+Shift+W` | Close all tabs |
| `Ctrl+B` | Toggle sidebar |
| `Ctrl+Shift+P` | Command palette |
| `Ctrl+Shift+M` | Toggle markdown preview |
| `Ctrl+Shift+T` | Toggle dark/light theme |
| `Ctrl+Shift+K` | Show all shortcuts |
| `Ctrl+F` / `Ctrl+H` | Find / Replace |
| `Ctrl+D` | Select next occurrence |
| `Ctrl+G` | Go to line |
| `Alt` | Show menu bar |
