// Import Wails generated bindings
import * as WailsApp from '../wailsjs/go/app/App';
import { EventsOn } from '../wailsjs/runtime/runtime';
import { config, core } from '../wailsjs/go/models';
import { AppearanceSettings, Snippet, SyncSettings, SyncStatus, Variable } from './types';

// Convert Wails core.Snippet to our Snippet type
function convertSnippet(wailsSnippet: core.Snippet): Snippet {
  return {
    id: wailsSnippet.id,
    title: wailsSnippet.title,
    description: wailsSnippet.description || '',
    tags: wailsSnippet.tags,
    language: wailsSnippet.language,
    is_favorite: wailsSnippet.is_favorite,
    created_at: typeof wailsSnippet.created_at === 'string'
      ? wailsSnippet.created_at
      : new Date(wailsSnippet.created_at).toISOString(),
    updated_at: typeof wailsSnippet.updated_at === 'string'
      ? wailsSnippet.updated_at
      : new Date(wailsSnippet.updated_at).toISOString(),
    body: wailsSnippet.body,
  };
}

// Convert our Snippet to Wails core.Snippet
function convertToWailsSnippet(snippet: Snippet): core.Snippet {
  return core.Snippet.createFrom({
    id: snippet.id,
    title: snippet.title,
    description: snippet.description,
    tags: snippet.tags,
    language: snippet.language,
    is_favorite: snippet.is_favorite,
    created_at: snippet.created_at,
    updated_at: snippet.updated_at,
    body: snippet.body,
  });
}

// Re-export with our Snippet type
export interface App {
  GetAllSnippets(): Promise<Snippet[]>;
  GetSnippet(id: string): Promise<Snippet>;
  SaveSnippet(snippet: Snippet): Promise<void>;
  DeleteSnippet(id: string): Promise<void>;
  SearchSnippets(query: string): Promise<Snippet[]>;
  CopyToClipboard(text: string): Promise<void>;
  SaveImage(dataUrl: string, title: string): Promise<string>;
  CopyImageToClipboard(dataUrl: string): Promise<void>;
  ReloadSnippets(): Promise<void>;
  GetAllTags(): Promise<string[]>;
  CreateSnippet(title: string): Promise<Snippet>;
  ConfirmDialog(title: string, message: string): Promise<boolean>;
  AlertDialog(title: string, message: string): Promise<void>;
  // Settings
  GetConfigPath(): Promise<string>;
  GetDataDirectory(): Promise<string>;
  SetDataDirectory(path: string): Promise<void>;
  BrowseForDirectory(): Promise<string>;
  // Template/Variable operations
  ExtractVariables(snippetID: string): Promise<Variable[]>;
  ExpandSnippet(snippetID: string, values: Record<string, string>): Promise<string>;
  GetVariableHistory(varName: string): Promise<string[]>;
  SaveVariableHistory(values: Record<string, string>): Promise<void>;
  // Sync
  SyncNow(): Promise<SyncStatus>;
  GetSyncStatus(): Promise<SyncStatus>;
  GetSyncSettings(): Promise<SyncSettings>;
  SaveSyncSettings(settings: SyncSettings): Promise<void>;
  // Appearance
  GetAppearanceSettings(): Promise<AppearanceSettings>;
  SaveAppearanceSettings(settings: AppearanceSettings): Promise<void>;
}

// Use Wails generated bindings with type conversion
export const app: App = {
  GetAllSnippets: async () => {
    const result = await WailsApp.GetAllSnippets();
    return result.map(convertSnippet);
  },
  GetSnippet: async (id: string) => {
    const result = await WailsApp.GetSnippet(id);
    return convertSnippet(result);
  },
  SaveSnippet: async (snippet: Snippet) => {
    await WailsApp.SaveSnippet(convertToWailsSnippet(snippet));
  },
  DeleteSnippet: WailsApp.DeleteSnippet,
  SearchSnippets: async (query: string) => {
    const result = await WailsApp.SearchSnippets(query);
    return result.map(convertSnippet);
  },
  CopyToClipboard: WailsApp.CopyToClipboard,
  SaveImage: WailsApp.SaveImage,
  CopyImageToClipboard: WailsApp.CopyImageToClipboard,
  ReloadSnippets: WailsApp.ReloadSnippets,
  GetAllTags: WailsApp.GetAllTags,
  CreateSnippet: async (title: string) => {
    const result = await WailsApp.CreateSnippet(title);
    return convertSnippet(result);
  },
  ConfirmDialog: WailsApp.ConfirmDialog,
  AlertDialog: WailsApp.AlertDialog,
  // Settings
  GetConfigPath: WailsApp.GetConfigPath,
  GetDataDirectory: WailsApp.GetDataDirectory,
  SetDataDirectory: WailsApp.SetDataDirectory,
  BrowseForDirectory: WailsApp.BrowseForDirectory,
  // Template/Variable operations
  ExtractVariables: async (snippetID: string) => {
    const result = await WailsApp.ExtractVariables(snippetID);
    return result as Variable[];
  },
  ExpandSnippet: WailsApp.ExpandSnippet,
  GetVariableHistory: WailsApp.GetVariableHistory,
  SaveVariableHistory: WailsApp.SaveVariableHistory,
  // Sync
  SyncNow: async () => (await WailsApp.SyncNow()) as SyncStatus,
  GetSyncStatus: async () => (await WailsApp.GetSyncStatus()) as SyncStatus,
  GetSyncSettings: async () => (await WailsApp.GetSyncSettings()) as SyncSettings,
  SaveSyncSettings: (settings: SyncSettings) =>
    WailsApp.SaveSyncSettings(config.SyncConfig.createFrom(settings)),
  // Appearance
  GetAppearanceSettings: async () => (await WailsApp.GetAppearanceSettings()) as AppearanceSettings,
  SaveAppearanceSettings: (settings: AppearanceSettings) =>
    WailsApp.SaveAppearanceSettings(config.AppearanceConfig.createFrom(settings)),
};

const SNIPPETS_CHANGED_EVENT = 'snippets:changed';

// Subscribes to snippet file changes made outside the app. Returns an unsubscribe function.
export function onSnippetsChanged(callback: () => void): () => void {
  return EventsOn(SNIPPETS_CHANGED_EVENT, callback);
}

const SYNC_STATUS_EVENT = 'sync:status';

export function onSyncStatus(callback: (status: SyncStatus) => void): () => void {
  return EventsOn(SYNC_STATUS_EVENT, callback);
}
