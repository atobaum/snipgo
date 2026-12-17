import type { Extension } from "@codemirror/state";
import { githubDark, githubLight } from "@uiw/codemirror-theme-github";
import { dracula } from "@uiw/codemirror-theme-dracula";
import { nord } from "@uiw/codemirror-theme-nord";
import { solarizedDark, solarizedLight } from "@uiw/codemirror-theme-solarized";
import { AppearanceSettings, EditorThemeId, ThemeMode } from "../types";

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  theme: "system",
  editorTheme: "default",
  editorFontFamily: "",
  editorFontSize: 14,
  lineNumbers: true,
};

export const MIN_EDITOR_FONT_SIZE = 8;
export const MAX_EDITOR_FONT_SIZE = 32;

export const THEME_OPTIONS: { value: ThemeMode; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

// Keep in sync with config.EditorThemes in internal/config/config.go.
export const EDITOR_THEME_OPTIONS: { value: EditorThemeId; label: string; extension?: Extension }[] = [
  { value: "default", label: "Default (follows theme)" },
  { value: "github-light", label: "GitHub Light", extension: githubLight },
  { value: "github-dark", label: "GitHub Dark", extension: githubDark },
  { value: "dracula", label: "Dracula", extension: dracula },
  { value: "nord", label: "Nord", extension: nord },
  { value: "solarized-light", label: "Solarized Light", extension: solarizedLight },
  { value: "solarized-dark", label: "Solarized Dark", extension: solarizedDark },
];

export function editorTheme(id: EditorThemeId, isDark: boolean): Extension | "light" | "dark" {
  return EDITOR_THEME_OPTIONS.find((o) => o.value === id)?.extension ?? (isDark ? "dark" : "light");
}
