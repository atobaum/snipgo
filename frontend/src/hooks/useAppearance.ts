import { useEffect, useState } from "react";
import { app } from "../bridge";
import { AppearanceSettings } from "../types";
import { DEFAULT_APPEARANCE } from "../constants/appearance";

const DARK_QUERY = "(prefers-color-scheme: dark)";

function systemPrefersDark(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia(DARK_QUERY).matches;
}

export function useAppearance() {
  const [settings, setSettings] = useState<AppearanceSettings>(DEFAULT_APPEARANCE);
  const [systemDark, setSystemDark] = useState(systemPrefersDark);

  useEffect(() => {
    const load = async () => {
      try {
        const loaded = await app.GetAppearanceSettings();
        if (loaded) setSettings(loaded);
      } catch (err) {
        console.error("Failed to load appearance settings:", err);
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia(DARK_QUERY);
    const onChange = (e: { matches: boolean }) => setSystemDark(e.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const isDark = settings.theme === "dark" || (settings.theme === "system" && systemDark);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", isDark);
    root.style.colorScheme = isDark ? "dark" : "light";
  }, [isDark]);

  return { settings, isDark, setSettings };
}
