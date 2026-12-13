import { AppearanceSettings, EditorThemeId, ThemeMode } from "../types";
import {
  EDITOR_THEME_OPTIONS,
  MAX_EDITOR_FONT_SIZE,
  MIN_EDITOR_FONT_SIZE,
  THEME_OPTIONS,
} from "../constants/appearance";

interface AppearanceSettingsSectionProps {
  value: AppearanceSettings;
  onChange: (value: AppearanceSettings) => void;
}

export function AppearanceSettingsSection({ value, onChange }: AppearanceSettingsSectionProps) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium text-gray-700">Appearance</h3>
      <div className="flex gap-4">
        <label className="flex flex-col text-sm text-gray-700">
          Theme
          <select
            value={value.theme}
            onChange={(e) => onChange({ ...value, theme: e.target.value as ThemeMode })}
            className="mt-1 px-3 py-2 border border-gray-300 rounded-lg"
          >
            {THEME_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col text-sm text-gray-700">
          Editor theme
          <select
            value={value.editorTheme}
            onChange={(e) => onChange({ ...value, editorTheme: e.target.value as EditorThemeId })}
            className="mt-1 px-3 py-2 border border-gray-300 rounded-lg"
          >
            {EDITOR_THEME_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="flex gap-4">
        <label className="flex flex-col flex-1 text-sm text-gray-700">
          Font family
          <input
            type="text"
            value={value.editorFontFamily}
            onChange={(e) => onChange({ ...value, editorFontFamily: e.target.value })}
            placeholder="Default monospace"
            className="mt-1 px-3 py-2 border border-gray-300 rounded-lg"
          />
        </label>
        <label className="flex flex-col text-sm text-gray-700">
          Font size
          <input
            type="number"
            min={MIN_EDITOR_FONT_SIZE}
            max={MAX_EDITOR_FONT_SIZE}
            value={Number.isNaN(value.editorFontSize) ? "" : value.editorFontSize}
            onChange={(e) => onChange({ ...value, editorFontSize: e.target.valueAsNumber })}
            className="mt-1 w-24 px-3 py-2 border border-gray-300 rounded-lg"
          />
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input
          type="checkbox"
          checked={value.lineNumbers}
          onChange={(e) => onChange({ ...value, lineNumbers: e.target.checked })}
        />
        Line numbers
      </label>
    </div>
  );
}
