# Image Export Implementation Plan

## Project Goal
- Export the open snippet as a Carbon/ray.so style PNG that can be saved to a file or pasted into chats and docs.

## Requirements
1. The image shows a padded gradient background, a window with macOS style traffic lights, the snippet title in the title bar, and the body with syntax highlighting.
2. "Export image..." in the editor's more menu opens a native save dialog and writes a PNG.
3. "Copy as image" in the same menu puts the PNG on the system clipboard.
4. Errors are reported with the existing native alert dialog.

## Design Decisions
- Rendering in the frontend with `html-to-image` (`toPng`, latest 1.11.13). It turns a DOM node into a PNG data URL, has no runtime dependencies, and is the library suggested in the task. `pixelRatio: 2` keeps the image sharp on Retina screens.
- The image node is rendered off screen only while an export runs, so the editor DOM is unchanged the rest of the time.
- Syntax highlighting reuses the CodeMirror language parsers already in `constants/editor.ts` and `highlightCode` + `classHighlighter` from `@lezer/highlight`. Colors are applied as inline styles so `html-to-image` does not depend on stylesheet cloning. Languages without a parser are shown as plain text, as in the editor.
- Saving goes through Go because the webview cannot write files. `SaveImage(dataURL, title)` opens `runtime.SaveFileDialog`, decodes the data URL, checks the PNG signature, and writes the file.
- Copy tries the browser Clipboard API first: `navigator.clipboard.write` with a `ClipboardItem` whose PNG is a `Promise<Blob>`, started synchronously in the click so WebKit's user gesture rule is met. Wails v2 runtime clipboard only supports text, so the fallback `CopyImageToClipboard(dataURL)` writes a temp PNG and sets the clipboard with `osascript` (`«class PNGf»`) on macOS, which is the only platform the GUI is released for. Other platforms return an error from the fallback.
- Decoding, file name and extension handling live in a new `internal/imageexport` package so they can be unit tested without Wails.

## Implementation Steps
### Step 1: `internal/imageexport` tests (data URL decode, file name, extension), then implementation
### Step 2: App methods `SaveImage`, `CopyImageToClipboard`, `wails generate module`, `bridge.ts`
### Step 3: Frontend tests for highlighting and the export menu actions, then `utils/highlight.ts`, `SnippetImage.tsx`, `ActionButtons.tsx`
### Step 4: Docs (`docs/FEATURES.md`, `README.md`)

## Critical Files
- `internal/imageexport/imageexport.go`, `clipboard_darwin.go`, `clipboard_other.go`, tests
- `app/app.go`, `frontend/src/bridge.ts`
- `frontend/src/utils/highlight.ts`, `frontend/src/components/SnippetImage.tsx`, `frontend/src/components/ActionButtons.tsx`, `frontend/src/components/SnippetEditor.tsx`
- `frontend/src/constants/editor.ts` (`languageExtensions` typed as `LanguageSupport` to reach the parsers)
- `frontend/package.json`

## Backward Compatibility
- New menu items and new Go methods only. No change to snippet files, config, or CLI.
