import { useState, useEffect } from "react";
import { app, onSyncStatus } from "../bridge";
import { AppearanceSettings, SyncSettings, SyncStatus } from "../types";
import { SyncSettingsSection } from "./SyncSettingsSection";
import { AppearanceSettingsSection } from "./AppearanceSettingsSection";
import { MAX_EDITOR_FONT_SIZE, MIN_EDITOR_FONT_SIZE } from "../constants/appearance";

const EMPTY_STATUS: SyncStatus = { lastRunAt: "", ok: false, manual: false, summary: "", errorKind: "", message: "", conflictFiles: [], paused: false };

interface SettingsPageProps {
  onClose: () => void;
  onSettingsChange: () => void;
  onAppearanceChange?: (settings: AppearanceSettings) => void;
}

export function SettingsPage({ onClose, onSettingsChange, onAppearanceChange }: SettingsPageProps) {
  const [configPath, setConfigPath] = useState("");
  const [dataDirectory, setDataDirectory] = useState("");
  const [originalDataDirectory, setOriginalDataDirectory] = useState("");
  const [sync, setSync] = useState<SyncSettings | null>(null);
  const [originalSync, setOriginalSync] = useState<SyncSettings | null>(null);
  const [appearance, setAppearance] = useState<AppearanceSettings | null>(null);
  const [originalAppearance, setOriginalAppearance] = useState<AppearanceSettings | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(EMPTY_STATUS);
  const [syncing, setSyncing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        setLoading(true);
        const [configPathResult, dataDirectoryResult] = await Promise.all([
          app.GetConfigPath(),
          app.GetDataDirectory(),
        ]);
        setConfigPath(configPathResult);
        setDataDirectory(dataDirectoryResult);
        setOriginalDataDirectory(dataDirectoryResult);
        try {
          const appearanceResult = await app.GetAppearanceSettings();
          setAppearance(appearanceResult);
          setOriginalAppearance(appearanceResult);
        } catch (err) {
          setError(`Failed to load appearance settings: ${err instanceof Error ? err.message : String(err)}`);
        }
        try {
          const [syncResult, statusResult] = await Promise.all([
            app.GetSyncSettings(),
            app.GetSyncStatus(),
          ]);
          setSync(syncResult);
          setOriginalSync(syncResult);
          setSyncStatus(statusResult);
        } catch (err) {
          setError(`Failed to load sync settings: ${err instanceof Error ? err.message : String(err)}`);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load settings");
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, []);

  useEffect(() => onSyncStatus(setSyncStatus), []);

  const handleBrowse = async () => {
    try {
      const result = await app.BrowseForDirectory();
      if (result) {
        setDataDirectory(result);
      }
    } catch (err) {
      console.error("Failed to open directory picker:", err);
    }
  };

  const dataDirDirty = dataDirectory !== originalDataDirectory;
  const syncDirty = JSON.stringify(sync) !== JSON.stringify(originalSync);
  const appearanceDirty = JSON.stringify(appearance) !== JSON.stringify(originalAppearance);
  const isDirty = dataDirDirty || syncDirty || appearanceDirty;

  const handleSave = async () => {
    if (!isDirty) {
      onClose();
      return;
    }
    if (sync && (!Number.isInteger(sync.intervalMinutes) || sync.intervalMinutes < 1)) {
      setError("Interval must be at least 1 minute");
      return;
    }
    if (
      appearance &&
      (!Number.isInteger(appearance.editorFontSize) ||
        appearance.editorFontSize < MIN_EDITOR_FONT_SIZE ||
        appearance.editorFontSize > MAX_EDITOR_FONT_SIZE)
    ) {
      setError(`Font size must be between ${MIN_EDITOR_FONT_SIZE} and ${MAX_EDITOR_FONT_SIZE}`);
      return;
    }

    try {
      setSaving(true);
      setError(null);
      if (dataDirDirty) {
        await app.SetDataDirectory(dataDirectory);
        setOriginalDataDirectory(dataDirectory);
        onSettingsChange();
      }
      if (syncDirty && sync) {
        await app.SaveSyncSettings(sync);
        setOriginalSync(sync);
      }
      if (appearanceDirty && appearance) {
        const saved = { ...appearance, editorFontFamily: appearance.editorFontFamily.trim() };
        await app.SaveAppearanceSettings(saved);
        setOriginalAppearance(saved);
        onAppearanceChange?.(saved);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    setError(null);
    try {
      setSyncStatus(await app.SyncNow());
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSyncing(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-xl p-6">
          <p className="text-gray-500">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold">Settings</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-red-50 text-red-600 rounded text-sm">
              {error}
            </div>
          )}

          {/* Config Path (read-only) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Config File Path
            </label>
            <input
              type="text"
              value={configPath}
              readOnly
              className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500"
            />
            <p className="mt-1 text-xs text-gray-500">
              Set via SNIPGO_CONFIG_PATH environment variable
            </p>
          </div>

          {/* Data Directory */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Snippets Directory
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={dataDirectory}
                onChange={(e) => setDataDirectory(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={handleBrowse}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
              >
                Browse
              </button>
            </div>
            <p className="mt-1 text-xs text-gray-500">
              Directory where snippet files are stored
            </p>
          </div>

          {appearance && <AppearanceSettingsSection value={appearance} onChange={setAppearance} />}

          {sync && (
            <SyncSettingsSection
              value={sync}
              onChange={setSync}
              status={syncStatus}
              onSyncNow={handleSyncNow}
              syncing={syncing}
            />
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !isDirty}
            className={`px-4 py-2 rounded-lg ${
              saving || !isDirty
                ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                : "bg-blue-500 text-white hover:bg-blue-600"
            }`}
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
