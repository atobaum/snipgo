# Theme and Editor Display Settings Implementation Plan

## Project Goal
- Let users pick Light, Dark, or System appearance for the GUI, choose an editor theme, and set the editor font family, font size, and line numbers.

## Requirements
1. App theme: `light`, `dark`, or `system` (follows the OS and updates when the OS setting changes). Default `system`.
2. Editor theme: `default` (CodeMirror light or dark, following the app theme), `github-light`, `github-dark`, `dracula`, `nord`, `solarized-light`, `solarized-dark`. Default `default`.
3. Editor font family (free text, empty means the built-in monospace stack) and font size (8 to 32, default 14).
4. Line numbers toggle (default on). Today `lineNumbers` is hard-coded `true` in `CodeEditor.tsx`.
5. Settings are stored in `config.yaml` like `sync`, editable from the GUI Settings page and `snipgo config set`.

## Design Decisions
- New `appearance` block in `config.Config` with `AppearanceConfig`, mirroring `SyncConfig`: `DefaultAppearanceConfig`, `ValidateAppearance` (rejects bad values on save), `NormalizeAppearance` (replaces bad values from the file with defaults and logs a warning), and `SetValue` keys `appearance.theme`, `appearance.editor_theme`, `appearance.editor_font_family`, `appearance.editor_font_size`, `appearance.line_numbers`.
- The file is unmarshaled over defaults so a config without `appearance` (or with only some keys) keeps the defaults, including `line_numbers: true`.
- App methods `GetAppearanceSettings` and `SaveAppearanceSettings`, same shape as the sync ones.
- Frontend: `useAppearance` hook in `App` loads the settings, resolves `system` with `matchMedia('(prefers-color-scheme: dark)')`, and toggles the `dark` class on `<html>`. An `AppearanceContext` passes the resolved settings to `CodeEditor`, so `SnippetEditor` props do not change. The context default is the default appearance, so components rendered without the provider behave as today.
- Dark UI: Tailwind `darkMode: "class"` plus a small set of `.dark` overrides in `index.css` for the gray, white, and blue utility classes the app already uses. This keeps the change in one file instead of adding `dark:` variants to every component. Components can move to `dark:` variants later without changing settings.
- Editor themes come from the `@uiw/codemirror-theme-*` packages (same maintainer and version line as `@uiw/react-codemirror`). Font family and size are applied with `EditorView.theme`.
- Settings page: a new "Appearance" section, saved with the existing Save button like the sync section, and applied immediately after save.

## Implementation Steps
### Step 1: Go config tests (load defaults, partial block, invalid values, `SetValue`, round trip), then `AppearanceConfig`
### Step 2: App methods, `snipgo config show/set`, `wails generate module`
### Step 3: Frontend tests (`AppearanceSettingsSection`, `SettingsPage` save, `useAppearance`, `CodeEditor` line numbers and font), then implementation
### Step 4: Dark styles, docs

## Critical Files
- `internal/config/config.go`, `internal/config/config_test.go`
- `app/app.go`, `cmd/snipgo/config.go`
- `frontend/src/types.ts`, `frontend/src/bridge.ts`
- `frontend/src/hooks/useAppearance.ts`, `frontend/src/contexts/AppearanceContext.ts`, `frontend/src/constants/editorThemes.ts`
- `frontend/src/components/AppearanceSettingsSection.tsx`, `SettingsPage.tsx`, `CodeEditor.tsx`, `App.tsx`
- `frontend/src/index.css`, `frontend/tailwind.config.js`, `frontend/package.json`

## Backward Compatibility
- Existing config files without `appearance` load with defaults. The only visible change for them is that `system` follows the OS, so users on a dark OS get the dark UI. Choosing `light` restores the old look.
- Line numbers stay on by default.
