import { AsyncLocalStorage } from "node:async_hooks";
import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import {
  SECTIONS,
  allApps,
  allCategories,
  allTags,
  counts,
  entriesForApp,
  getApp,
  getEntry,
  guideMarkdown,
  libraryUrl,
  repoText,
  search,
  type Entry,
} from "@/lib/catalog";

// Page links use the address the client reached this server on, so a phone on the
// network gets links it can open. SITE_URL overrides it.
const origin = new AsyncLocalStorage<string>();
const site = () => (process.env.SITE_URL ?? origin.getStore() ?? "http://localhost:3000").replace(/\/$/, "");
const sectionIds = SECTIONS.map((s) => s.id) as [string, ...string[]];

const json = (value: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }],
});
const fail = (message: string) => ({
  content: [{ type: "text" as const, text: message }],
  isError: true,
});

/** Compact view used in search results. */
function brief(e: Entry) {
  return {
    key: e.key,
    title: e.title,
    app: e.app,
    category: e.category,
    summary: e.summary,
    tags: e.tags,
    poster: e.poster && libraryUrl(e.poster),
    video: e.video && libraryUrl(e.video),
    page: `${site()}/i/${e.key}`,
  };
}

/** Everything known about one entry, minus the long guide text. */
function full(e: Entry) {
  return {
    ...brief(e),
    section: e.section,
    id: e.id,
    description: e.description,
    anatomy: e.groups,
    psychology: e.psychology,
    impacts: e.impacts,
    studio: e.studio,
    website: e.website,
    builtWith: e.builtWith,
    requires: e.requires,
    storyboardFrames: e.frames?.map(libraryUrl),
    hasSwiftSource: Boolean(e.code),
  };
}

const INSTRUCTIONS = `Open UI is a reference library of ${Object.values(counts).reduce((a, b) => a + b, 0)} recorded UI interactions from real apps, each with a DESIGN.md guide (behavior, measured video timing, interaction anatomy and implementation checks).

Workflow: 1) search_interactions for the gesture, component or effect you are building; 2) pick one close match and one that handles a different constraint; 3) get_interaction on each to read its guide, and watch the video URL if you can; 4) for SwiftUI work, get_snippet_source on snippet entries; 5) adapt the pattern to the user's own components and design tokens. Never copy app assets or branding. Test touch, keyboard and reduced motion.`;

const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      "search_interactions",
      {
        title: "Search interactions",
        description:
          "Search Open UI's recorded interactions by free text (e.g. 'swipe to delete', 'onboarding carousel'), section, app, category or tags. All filters combine. Returns compact results with poster and video URLs; use get_interaction for the full guide.",
        inputSchema: z.object({
          query: z.string().optional().describe("Free text. Every word must match title, tags, app or description."),
          section: z
            .enum(sectionIds)
            .optional()
            .describe("shots = app recordings, snippets = SwiftUI source, storyboards = frame breakdowns, motion = brand reels, appsites = marketing sites"),
          app: z.string().optional().describe("App name, e.g. 'Airbnb'"),
          category: z.string().optional().describe(`App Store category, e.g. ${allCategories.slice(0, 4).join(", ")}`),
          tags: z.array(z.string()).optional().describe("All must match, e.g. ['Swipe', 'Card']. See list_tags."),
          limit: z.number().int().min(1).max(50).default(10),
          offset: z.number().int().min(0).default(0),
        }),
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      async (args) => {
        const r = search({ ...args, section: args.section as Entry["section"] | undefined });
        return json({
          total: r.total,
          offset: r.offset,
          returned: r.items.length,
          nextOffset: r.offset + r.items.length < r.total ? r.offset + r.items.length : undefined,
          results: r.items.map(brief),
        });
      },
    );

    server.registerTool(
      "get_interaction",
      {
        title: "Get interaction",
        description:
          "Full detail for one entry by key (e.g. 'shots/2202'): behavior, anatomy, media URLs and, by default, its DESIGN.md guide with measured timing and implementation checks.",
        inputSchema: z.object({
          key: z.string().describe("Entry key from search results, '<section>/<id>'. Keep leading zeros."),
          include_guide: z.boolean().default(true),
        }),
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      async ({ key, include_guide }) => {
        const e = getEntry(key);
        if (!e) return fail(`No entry "${key}". Keys look like shots/2202 or storyboards/067; use search_interactions.`);
        const guide = include_guide && e.guide ? await guideMarkdown(e.guide) : undefined;
        return json({ ...full(e), guide: guide ?? (include_guide ? "Guide unavailable right now." : undefined) });
      },
    );

    server.registerTool(
      "get_snippet_source",
      {
        title: "Get SwiftUI snippet source",
        description: "The complete SwiftUI source for a snippets entry, ready to adapt. Pass the snippet key or id.",
        inputSchema: z.object({ key: z.string().describe("e.g. 'snippets/169' or '169'") }),
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      async ({ key }) => {
        const e = getEntry(key.includes("/") ? key : `snippets/${key}`);
        if (!e?.code) return fail(`No snippet source for "${key}". Search with section 'snippets'.`);
        const code = await repoText(`library/${e.code}`);
        if (!code) return fail("Could not fetch the source from GitHub. Try again.");
        return { content: [{ type: "text" as const, text: `// ${e.title} (${e.key})\n${code}` }] };
      },
    );

    server.registerTool(
      "list_apps",
      {
        title: "List apps",
        description: "Apps in the library with entry counts. Filter by name text or category.",
        inputSchema: z.object({
          query: z.string().optional(),
          category: z.string().optional(),
          limit: z.number().int().min(1).max(200).default(50),
          offset: z.number().int().min(0).default(0),
        }),
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      async ({ query, category, limit, offset }) => {
        const q = query?.toLowerCase();
        const list = allApps.filter(
          (a) =>
            (!q || a.name.toLowerCase().includes(q)) &&
            (!category || a.category?.toLowerCase() === category.toLowerCase()),
        );
        return json({
          total: list.length,
          apps: list.slice(offset, offset + limit).map((a) => ({
            name: a.name,
            category: a.category,
            entries: a.entries.length,
            intro: a.intro,
          })),
        });
      },
    );

    server.registerTool(
      "get_app",
      {
        title: "Get app",
        description: "One app's profile, its design guide (recurring patterns and priorities) and all its entries.",
        inputSchema: z.object({
          app: z.string().describe("App name or slug"),
          include_guide: z.boolean().default(true),
        }),
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      async ({ app, include_guide }) => {
        const a = getApp(app);
        if (!a) return fail(`No app "${app}". Use list_apps to find the exact name.`);
        const guide = include_guide && a.guide ? await guideMarkdown(a.guide) : undefined;
        return json({
          name: a.name,
          category: a.category,
          intro: a.intro,
          appStore: a.appStore,
          page: `${site()}/apps/${a.slug}`,
          entries: entriesForApp(a).map(brief),
          guide,
        });
      },
    );

    server.registerTool(
      "list_tags",
      {
        title: "List tags",
        description: "Interaction tags with how many entries use each, grouped as Gestures, Patterns, Effects, Elements and more.",
        inputSchema: z.object({
          group: z.string().optional().describe("e.g. 'Gestures' or 'Effects'"),
          query: z.string().optional(),
        }),
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      async ({ group, query }) => {
        const q = query?.toLowerCase();
        const list = allTags.filter(
          (t) => (!group || t.group.toLowerCase() === group.toLowerCase()) && (!q || t.name.toLowerCase().includes(q)),
        );
        return json({ total: list.length, categories: allCategories, tags: list });
      },
    );

    server.registerTool(
      "read_agent_manual",
      {
        title: "Read the agent manual",
        description: "Open UI's AI.md: how to turn a reference into working UI, and how the video measurements were taken.",
        inputSchema: z.object({}),
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      async () => {
        const md = await guideMarkdown("AI.md");
        return md ? { content: [{ type: "text" as const, text: md }] } : fail("Could not fetch AI.md right now.");
      },
    );
  },
  {
    serverInfo: { name: "open-ui", version: "0.1.0" },
    instructions: INSTRUCTIONS,
  },
);

function withOrigin(request: Request) {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? new URL(request.url).host;
  const proto = request.headers.get("x-forwarded-proto") ?? "http";
  return origin.run(`${proto}://${host}`, () => handler(request));
}

export { withOrigin as GET, withOrigin as POST, withOrigin as DELETE };
