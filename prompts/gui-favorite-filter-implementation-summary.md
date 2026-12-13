# GUI Favorite Filter & Sort Implementation Summary

## What Was Built
- The snippet list toolbar has two toggles next to the sort selector.
  - `★ only` (aria-label "Favorites only") shows only favorite snippets.
  - `★ first` (aria-label "Favorites first") moves favorites above the other snippets.
- Both combine with the tag filter and search.

## Frontend
- `SnippetList.tsx`
  - Favorites filtering is applied together with the tag filter.
  - Favorites first is a stable partition of the already sorted list, so the selected sort field and order still apply inside each group.
  - Preferences are saved to `localStorage` under `snippetFavorites` (`{ onlyFavorites, favoritesFirst }`), next to the existing `snippetSort` key. Invalid stored values fall back to off.
  - The toolbar now stays visible when filters hide every snippet, with "No snippets found." shown in the list area. The early return without toolbar only happens when there are no snippets at all.

## Tests
- `SnippetList.test.tsx` adds favorites-only filtering, favorites-first ordering against the default updated-desc sort, turning the filter off from an empty filtered list, and persistence across remounts.

## Known Limitations
- Preferences are per machine (localStorage), not part of `config.yaml`, matching the existing sort preference.
- No backend or CLI change. The CLI `list` and `search` commands do not get a favorites filter.
