import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { useAppearance } from "./useAppearance";
import { AppearanceSettings } from "../types";

vi.mock("../bridge", () => ({
  app: {
    GetAppearanceSettings: vi.fn(),
  },
}));

const settings = (theme: AppearanceSettings["theme"]): AppearanceSettings => ({
  theme,
  editorTheme: "default",
  editorFontFamily: "",
  editorFontSize: 14,
  lineNumbers: true,
});

let systemDark = false;
let listeners: ((e: { matches: boolean }) => void)[] = [];

function setSystemDark(matches: boolean) {
  systemDark = matches;
  listeners.forEach((l) => l({ matches }));
}

describe("useAppearance", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    systemDark = false;
    listeners = [];
    window.matchMedia = vi.fn().mockImplementation(() => ({
      get matches() {
        return systemDark;
      },
      addEventListener: (_: string, l: (e: { matches: boolean }) => void) => listeners.push(l),
      removeEventListener: (_: string, l: (e: { matches: boolean }) => void) => {
        listeners = listeners.filter((x) => x !== l);
      },
    }));
  });

  afterEach(() => {
    document.documentElement.classList.remove("dark");
  });

  it("applies the dark class for the dark theme", async () => {
    const { app } = await import("../bridge");
    vi.mocked(app.GetAppearanceSettings).mockResolvedValue(settings("dark"));
    const { result } = renderHook(() => useAppearance());

    await waitFor(() => expect(result.current.isDark).toBe(true));
    expect(document.documentElement).toHaveClass("dark");
  });

  it("follows the OS setting for the system theme", async () => {
    const { app } = await import("../bridge");
    vi.mocked(app.GetAppearanceSettings).mockResolvedValue(settings("system"));
    const { result } = renderHook(() => useAppearance());
    await waitFor(() => expect(result.current.settings.theme).toBe("system"));
    expect(result.current.isDark).toBe(false);

    act(() => setSystemDark(true));

    expect(result.current.isDark).toBe(true);
    expect(document.documentElement).toHaveClass("dark");
  });

  it("ignores the OS setting for the light theme", async () => {
    const { app } = await import("../bridge");
    systemDark = true;
    vi.mocked(app.GetAppearanceSettings).mockResolvedValue(settings("light"));
    const { result } = renderHook(() => useAppearance());

    await waitFor(() => expect(result.current.settings.theme).toBe("light"));
    expect(result.current.isDark).toBe(false);
    expect(document.documentElement).not.toHaveClass("dark");
  });

  it("applies settings passed to setSettings", async () => {
    const { app } = await import("../bridge");
    vi.mocked(app.GetAppearanceSettings).mockResolvedValue(settings("light"));
    const { result } = renderHook(() => useAppearance());
    await waitFor(() => expect(result.current.settings.theme).toBe("light"));

    act(() => result.current.setSettings(settings("dark")));

    expect(document.documentElement).toHaveClass("dark");
  });

  it("keeps defaults when loading fails", async () => {
    const { app } = await import("../bridge");
    vi.mocked(app.GetAppearanceSettings).mockRejectedValue("boom");
    const { result } = renderHook(() => useAppearance());

    await waitFor(() => expect(app.GetAppearanceSettings).toHaveBeenCalled());
    expect(result.current.settings).toEqual(settings("system"));
  });
});
