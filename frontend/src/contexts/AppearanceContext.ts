import { createContext } from "react";
import { AppearanceSettings } from "../types";
import { DEFAULT_APPEARANCE } from "../constants/appearance";

export interface ResolvedAppearance {
  settings: AppearanceSettings;
  isDark: boolean;
}

export const AppearanceContext = createContext<ResolvedAppearance>({ settings: DEFAULT_APPEARANCE, isDark: false });
