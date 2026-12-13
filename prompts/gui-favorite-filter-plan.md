# GUI Favorite Filter & Sort Implementation Plan

## Project Goal
- Let GUI users show only favorite snippets and keep favorites at the top of the list.

## Requirements
1. A "Favorites only" toggle in the snippet list toolbar hides non-favorite snippets.
2. A "Favorites first" toggle puts favorites above the rest. Within each group the selected sort field and order still apply.
3. Both toggles combine with the tag filter and search.
4. Both preferences survive a restart, like the existing sort preference.
5. When the favorites filter hides every snippet, the toolbar stays visible so the filter can be turned off.

## Design Decisions
- Frontend only. `is_favorite` is already part of every snippet returned by the backend, so no Go or binding changes are needed.
- Preferences are stored in `localStorage` next to the existing `snippetSort` key, because list view state is per-machine UI state, not snippet data or app config.
- Toggles are buttons with `aria-pressed` so tests and screen readers can read their state.
- Favorites first is a stable partition applied after the normal sort, so the existing sort logic is unchanged.

## Implementation Steps
### Step 1: Tests in `SnippetList.test.tsx` for filter, favorites-first ordering, persistence, and the empty filtered state
### Step 2: Implement toggles and filtering/sorting in `SnippetList.tsx`
### Step 3: Update `docs/FEATURES.md` and `README.md`

## Critical Files
- `frontend/src/components/SnippetList.tsx`
- `frontend/src/components/SnippetList.test.tsx`
- `docs/FEATURES.md`, `README.md`

## Backward Compatibility
- Both toggles are off by default, so the list looks and sorts exactly as before until the user turns them on.
- The existing `snippetSort` localStorage key keeps its format.
