# Image Export Implementation Summary

## What Was Built
- The editor's more menu (`⋮`) has **Export image...** and **Copy as image**.
- The image is a Carbon/ray.so style PNG at 2x pixel ratio: purple-blue gradient padding, a dark window with traffic light dots, the snippet title in the title bar, and the body with syntax highlighting (One Dark-like colors).
- Export uses the current editor content (title, body, language), including unsaved edits.

## Backend
- New package `internal/imageexport` (no Wails dependency).
  - `DecodePNGDataURL` accepts only `data:image/png;base64,` and checks the PNG signature.
  - `FileName(title)` replaces `/ \ : * ? " < > |` with `_` and falls back to `snippet.png`.
  - `WithPNGExt(path)` appends `.png` unless the path already ends with it (case-insensitive).
  - `CopyPNG(ctx, data)` writes a temp file and runs `osascript` with `set the clipboard to (read (POSIX file ...) as «class PNGf»)` on macOS. Other platforms return an error.
- `app.App`
  - `SaveImage(dataURL, title) (string, error)` opens `runtime.SaveFileDialog` with a PNG filter and returns the saved path, or `""` when canceled.
  - `CopyImageToClipboard(dataURL) error` with a 10 second timeout, because the Wails v2 runtime clipboard only supports text.
- Wails bindings regenerated with `wails generate module` (`frontend/wailsjs` is gitignored).

## Frontend
- New dependencies (devDependencies, like the other CodeMirror packages): `html-to-image` ^1.11.13, and `@codemirror/language` and `@lezer/highlight`, which were already installed transitively.
- `constants/editor.ts`: `languageExtensions` is typed `Record<string, LanguageSupport>` so the parser can be reached. CodeMirror still accepts the values as extensions.
- `utils/highlight.ts`: `highlightLines(code, language)` uses `highlightCode` + `classHighlighter` and returns tokens per line.
- `components/SnippetImage.tsx`: the image layout with inline styles, so `html-to-image` does not depend on stylesheet cloning.
- `components/ActionButtons.tsx`: renders `SnippetImage` off screen only while an export runs, calls `toPng(node, { pixelRatio: 2, skipFonts: true })`, then `SaveImage` or `CopyImageToClipboard`. Results and errors use the native alert dialog like the existing copy action.

## Tests
- `internal/imageexport/imageexport_test.go`: data URL decoding, file names, extension handling, and AppleScript quoting.
- `utils/highlight.test.ts`: line splitting, highlight classes, case-insensitive language, plain text fallback.
- `components/ActionButtons.test.tsx`: save, canceled save, copy, render failure (`html-to-image` and the bridge are mocked).

## Known Limitations
- Not checked visually in the running app. The PNG output and the macOS clipboard path were not exercised end to end. Only unit tests and `wails build` were run.
- `skipFonts: true` skips embedding web fonts. The image uses system fonts (Menlo / -apple-system), so this only matters if a web font is added later.
- Image clipboard copy works only on macOS, the only platform the GUI is released for.
- No theme, background, or padding options yet.
