# Open UI platform

A web gallery and MCP server for the [21ar/open-ui](https://github.com/21ar/open-ui) interaction library. The recordings, guides and snippets load from that repository.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. Media and guides load from GitHub when you first view them, so you need to be online.

## Connect an agent

The MCP endpoint is `/api/mcp` on wherever the app runs, e.g. `http://localhost:3000/api/mcp` locally (Streamable HTTP). Set `SITE_URL` to force the page links it returns. For Claude Code:

```bash
claude mcp add --transport http open-ui http://localhost:3000/api/mcp
```

The `/mcp` page in the app also has configs for Cursor and for stdio-only clients.

| Tool | What it does |
| --- | --- |
| `search_interactions` | Searches by text, section, app, category or tags |
| `get_interaction` | Returns one entry with its anatomy, media URLs and DESIGN.md guide |
| `get_snippet_source` | Returns the full SwiftUI source for a snippet |
| `list_apps` / `get_app` | Lists the apps, or returns one app's profile, guide and entries |
| `list_tags` | Lists tags with counts, grouped as gestures, patterns, effects and elements |
| `read_agent_manual` | Returns the repository's AI.md |

## Refresh the catalog

`src/data/catalog.json` is built from the repository's index files. To rebuild it after the upstream repo changes:

```bash
npm run data
```

To build from a local checkout instead of GitHub, set `OPENUI_REPO=/path/to/open-ui npm run data`.

## Layout

- `scripts/build-data.mjs` turns the upstream index into a compact catalog
- `src/lib/catalog.ts` handles search, lookups and GitHub file fetching (cached)
- `src/app/api/mcp/route.ts` is the MCP server
- `src/app/media/[...path]/route.ts` is a media proxy that sets content types and supports range requests for video seeking
- `src/app/` also holds the pages: browse, interaction detail, apps, tags and connect
