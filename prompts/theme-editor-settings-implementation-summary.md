# Theme and Editor Display Settings Implementation Summary

## What Was Built
- Settings → Appearance in the GUI: Theme (System, Light, Dark), Editor theme, Font family, Font size, Line numbers. Saved with the existing Save button and applied right after saving.
- The same settings in `config.yaml` under `appearance` and through `snipgo config set appearance.*`. `snipgo config show` prints them.

## Backend
- `internal/config`
  - `AppearanceConfig` (`theme`, `editor_theme`, `editor_font_family`, `editor_font_size`, `line_numbers`; JSON keys in camelCase like `SyncConfig`).
  - `DefaultAppearanceConfig`: `system`, `default`, empty font family, 14, line numbers on.
  - `EditorThemes` lists the allowed editor themes. It must stay in sync with `EDITOR_THEME_OPTIONS` in `frontend/src/constants/appearance.ts`.
  - `ValidateAppearance` rejects bad values on save (theme, editor theme, font size 8 to 32, font family with a line break). `NormalizeAppearance` replaces bad values from the file with defaults and logs a warning.
  - `LoadConfig` unmarshals the file over defaults, so a missing or partial `appearance` block keeps defaults, including `line_numbers: true`.
  - `SetValue` handles the five `appearance.*` keys. The font family is trimmed.
- `app.App`: `GetAppearanceSettings`, `SaveAppearanceSettings`. Bindings regenerated with `wails generate module`.
- `cmd/snipgo/config.go`: `config show` output and `config set` help list the new keys.

## Frontend
- `constants/appearance.ts`: defaults, font size range, theme and editor theme options, and `editorTheme(id, isDark)`, which returns the theme extension, or `"light"`/`"dark"` for `default`.
- New devDependencies: `@uiw/codemirror-theme-github`, `-dracula`, `-nord`, `-solarized` (^4.25.14, same line as `@uiw/react-codemirror`).
- `hooks/useAppearance.ts`: loads settings (keeps defaults on failure), follows `prefers-color-scheme` for `system` including live OS changes, sets the `dark` class and `color-scheme` on `<html>`.
- `contexts/AppearanceContext.ts`: provided by `App` and read by `CodeEditor`. The default value is the default appearance, so components rendered without the provider behave as before.
- `CodeEditor.tsx`: theme, font size and family (`EditorView.theme`), and `basicSetup.lineNumbers` from the context instead of the hard-coded `true`. The raw mode textarea gets the font too.
- `AppearanceSettingsSection.tsx` + `SettingsPage.tsx`: new section, font size validation ("Font size must be between 8 and 32"), separate load error ("Failed to load appearance settings: ...") that keeps the other sections usable, `onAppearanceChange` callback. The settings body now scrolls (`max-h-[70vh]`) because the modal got taller.
- Dark UI: `tailwind.config.js` `darkMode: "class"` and `.dark` overrides in `index.css` for the white, gray, blue, yellow, red, and green utility classes the components already use, plus transparent inputs. No component markup changed for dark mode.

## Tests
- `internal/config/config_test.go`: load defaults, full and partial blocks, invalid values falling back, `ValidateAppearance`, `SetValue` for every key, save/load round trip.
- `hooks/useAppearance.test.tsx`: dark, system following the OS (including a live change), light ignoring the OS, `setSettings`, defaults on load failure.
- `components/CodeEditor.test.tsx`: line numbers on by default and off when set, `default` editor theme following dark mode, explicit editor theme, font on the raw view.
- `components/SettingsPage.test.tsx`: save (with trimmed font family and callback), font size validation, load failure.

## Known Limitations
- Not checked visually in the running app. The dark overrides cover the classes in use today. New components that use other color utilities need an override or `dark:` variants.
- Settings apply on Save, not as a live preview while editing.
- Toast colors and native dialogs follow the remapped classes or the OS, not the editor theme.
