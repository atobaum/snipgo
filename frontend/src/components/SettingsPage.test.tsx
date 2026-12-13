import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SettingsPage } from "./SettingsPage";
import { SyncStatus } from "../types";

let emitSyncStatus: (s: SyncStatus) => void = () => {};
const unsubscribeSyncStatus = vi.fn();

vi.mock("../bridge", () => ({
  onSyncStatus: vi.fn((cb: (s: SyncStatus) => void) => {
    emitSyncStatus = cb;
    return unsubscribeSyncStatus;
  }),
  app: {
    GetConfigPath: vi.fn().mockResolvedValue("/c/config.yaml"),
    GetDataDirectory: vi.fn().mockResolvedValue("/data"),
    SetDataDirectory: vi.fn().mockResolvedValue(undefined),
    BrowseForDirectory: vi.fn(),
    GetSyncSettings: vi.fn(),
    SaveSyncSettings: vi.fn().mockResolvedValue(undefined),
    GetSyncStatus: vi.fn(),
    SyncNow: vi.fn(),
    GetAppearanceSettings: vi.fn(),
    SaveAppearanceSettings: vi.fn().mockResolvedValue(undefined),
  },
}));

const DEFAULT_APPEARANCE = { theme: "system", editorTheme: "default", editorFontFamily: "", editorFontSize: 14, lineNumbers: true } as const;

describe("SettingsPage sync", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    const { app } = await import("../bridge");
    vi.mocked(app.GetSyncSettings).mockResolvedValue({ enabled: false, intervalMinutes: 10, conflict: "manual" });
    vi.mocked(app.GetSyncStatus).mockResolvedValue({ lastRunAt: "", ok: false, manual: false, summary: "", errorKind: "", message: "", conflictFiles: [], paused: false });
    vi.mocked(app.SyncNow).mockResolvedValue({ lastRunAt: "2026-10-15T21:50:00Z", ok: true, manual: true, summary: "Synced: pushed", errorKind: "", message: "", conflictFiles: [], paused: false });
    vi.mocked(app.GetAppearanceSettings).mockResolvedValue({ ...DEFAULT_APPEARANCE });
  });

  it("saves changed sync settings without touching the data directory", async () => {
    const { app } = await import("../bridge");
    const onClose = vi.fn();
    render(<SettingsPage onClose={onClose} onSettingsChange={vi.fn()} />);
    await userEvent.click(await screen.findByLabelText("Automatic sync"));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(app.SaveSyncSettings).toHaveBeenCalledWith({ enabled: true, intervalMinutes: 10, conflict: "manual" }));
    expect(app.SetDataDirectory).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it("shows a validation error for an interval below 1", async () => {
    const { app } = await import("../bridge");
    render(<SettingsPage onClose={vi.fn()} onSettingsChange={vi.fn()} />);
    const interval = await screen.findByLabelText("Interval (minutes)");
    await userEvent.clear(interval);
    await userEvent.type(interval, "0");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Interval must be at least 1 minute")).toBeInTheDocument();
    expect(app.SaveSyncSettings).not.toHaveBeenCalled();
  });

  it("shows an error and re-enables sync now when sync now rejects", async () => {
    const { app } = await import("../bridge");
    vi.mocked(app.SyncNow).mockRejectedValue("boom");
    render(<SettingsPage onClose={vi.fn()} onSettingsChange={vi.fn()} />);
    await userEvent.click(await screen.findByRole("button", { name: "Sync now" }));
    expect(await screen.findByText("boom")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sync now" })).toBeEnabled();
  });

  it("keeps the data directory usable when sync settings fail to load", async () => {
    const { app } = await import("../bridge");
    vi.mocked(app.GetSyncSettings).mockRejectedValue("no git");
    render(<SettingsPage onClose={vi.fn()} onSettingsChange={vi.fn()} />);
    expect(await screen.findByDisplayValue("/data")).toBeInTheDocument();
    expect(screen.getByText("Failed to load sync settings: no git")).toBeInTheDocument();
    expect(screen.queryByLabelText("Automatic sync")).not.toBeInTheDocument();
  });

  it("runs sync now and shows the result", async () => {
    const { app } = await import("../bridge");
    render(<SettingsPage onClose={vi.fn()} onSettingsChange={vi.fn()} />);
    await userEvent.click(await screen.findByRole("button", { name: "Sync now" }));
    expect(app.SyncNow).toHaveBeenCalled();
    expect(await screen.findByText(/Synced: pushed/)).toBeInTheDocument();
  });

  it("updates the last run line and paused notice from sync events while open", async () => {
    const { unmount } = render(<SettingsPage onClose={vi.fn()} onSettingsChange={vi.fn()} />);
    expect(await screen.findByText("Never synced")).toBeInTheDocument();
    act(() =>
      emitSyncStatus({
        lastRunAt: "2026-10-15T21:50:00Z",
        ok: false,
        manual: false,
        summary: "",
        errorKind: "conflict",
        message: "Sync conflict in 1 file(s): a.md.",
        conflictFiles: ["a.md"],
        paused: true,
      }),
    );
    expect(screen.getByText(/failed: Sync conflict in 1 file\(s\): a\.md\./)).toBeInTheDocument();
    expect(screen.getByText(/Automatic sync is paused/)).toBeInTheDocument();
    expect(screen.getByText("a.md")).toBeInTheDocument();
    unmount();
    expect(unsubscribeSyncStatus).toHaveBeenCalled();
  });
});

describe("SettingsPage appearance", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    const { app } = await import("../bridge");
    vi.mocked(app.GetSyncSettings).mockResolvedValue({ enabled: false, intervalMinutes: 10, conflict: "manual" });
    vi.mocked(app.GetSyncStatus).mockResolvedValue({ lastRunAt: "", ok: false, manual: false, summary: "", errorKind: "", message: "", conflictFiles: [], paused: false });
    vi.mocked(app.GetAppearanceSettings).mockResolvedValue({ ...DEFAULT_APPEARANCE });
  });

  it("saves changed appearance settings and reports them", async () => {
    const { app } = await import("../bridge");
    const onAppearanceChange = vi.fn();
    render(<SettingsPage onClose={vi.fn()} onSettingsChange={vi.fn()} onAppearanceChange={onAppearanceChange} />);

    await userEvent.selectOptions(await screen.findByLabelText("Theme"), "dark");
    await userEvent.selectOptions(screen.getByLabelText("Editor theme"), "dracula");
    await userEvent.type(screen.getByLabelText("Font family"), "  Fira Code ");
    const size = screen.getByLabelText("Font size");
    await userEvent.clear(size);
    await userEvent.type(size, "16");
    await userEvent.click(screen.getByLabelText("Line numbers"));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    const saved = { theme: "dark", editorTheme: "dracula", editorFontFamily: "Fira Code", editorFontSize: 16, lineNumbers: false };
    await waitFor(() => expect(app.SaveAppearanceSettings).toHaveBeenCalledWith(saved));
    expect(onAppearanceChange).toHaveBeenCalledWith(saved);
    expect(app.SaveSyncSettings).not.toHaveBeenCalled();
  });

  it("rejects a font size out of range", async () => {
    const { app } = await import("../bridge");
    render(<SettingsPage onClose={vi.fn()} onSettingsChange={vi.fn()} />);
    const size = await screen.findByLabelText("Font size");
    await userEvent.clear(size);
    await userEvent.type(size, "40");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Font size must be between 8 and 32")).toBeInTheDocument();
    expect(app.SaveAppearanceSettings).not.toHaveBeenCalled();
  });

  it("keeps other settings usable when appearance settings fail to load", async () => {
    const { app } = await import("../bridge");
    vi.mocked(app.GetAppearanceSettings).mockRejectedValue("bad config");
    render(<SettingsPage onClose={vi.fn()} onSettingsChange={vi.fn()} />);
    expect(await screen.findByLabelText("Automatic sync")).toBeInTheDocument();
    expect(screen.getByText("Failed to load appearance settings: bad config")).toBeInTheDocument();
    expect(screen.queryByLabelText("Theme")).not.toBeInTheDocument();
  });
});
