import "server-only";
import data from "@/data/catalog.json";

export type Section = "shots" | "snippets" | "storyboards" | "motion" | "appsites";

export type Entry = {
  key: string;
  section: Section;
  id: string;
  title: string;
  app?: string;
  appSlug?: string;
  category?: string;
  tags: string[];
  groups: Record<string, string[]>;
  summary?: string;
  description?: string;
  psychology?: string;
  impacts?: string;
  studio?: string;
  website?: string;
  builtWith?: string;
  requires?: string;
  poster?: string;
  video?: string;
  frames?: string[];
  code?: string;
  guide?: string;
  date?: string;
};

export type App = {
  name: string;
  slug: string;
  category?: string;
  intro?: string;
  logo?: string;
  appStore?: string;
  guide?: string;
  entries: string[];
};

export type Tag = { name: string; count: number; group: string };

type Catalog = {
  source: { repo: string; ref: string; builtAt: string };
  counts: Record<Section, number>;
  entries: Entry[];
  apps: App[];
  tags: Tag[];
};

const catalog = data as unknown as Catalog;

export const SECTIONS: { id: Section; label: string; single: string; blurb: string }[] = [
  { id: "shots", label: "Shots", single: "Shot", blurb: "Recorded app interactions" },
  { id: "snippets", label: "Snippets", single: "Snippet", blurb: "SwiftUI source with a recording" },
  { id: "storyboards", label: "Storyboards", single: "Storyboard", blurb: "Frame-by-frame breakdowns" },
  { id: "motion", label: "Motion", single: "Motion", blurb: "Brand and motion design reels" },
  { id: "appsites", label: "Sites", single: "Site", blurb: "Interactive marketing sites" },
];

export const source = catalog.source;
export const counts = catalog.counts;
export const allTags = catalog.tags;
export const allApps = catalog.apps;
export const totalEntries = catalog.entries.length;

const byKey = new Map(catalog.entries.map((e) => [e.key, e]));
const appBySlug = new Map(catalog.apps.map((a) => [a.slug, a]));
const appByName = new Map(catalog.apps.map((a) => [a.name.toLowerCase(), a]));
const categories = [...new Set(catalog.entries.map((e) => e.category).filter(Boolean))].sort() as string[];
export const allCategories = categories;

export function isSection(s: unknown): s is Section {
  return SECTIONS.some((x) => x.id === s);
}

export function getEntry(key: string): Entry | undefined {
  return byKey.get(key) ?? byKey.get(normalizeKey(key));
}

/** Accepts "shots/2202", "shots 2202" or "shots/02202" style keys. */
function normalizeKey(key: string) {
  const [section, id] = key.trim().split(/[\s/:#]+/);
  if (!section || !id) return key;
  const exact = `${section}/${id}`;
  if (byKey.has(exact)) return exact;
  const match = catalog.entries.find((e) => e.section === section && Number(e.id) === Number(id));
  return match?.key ?? exact;
}

export function getApp(slugOrName: string): App | undefined {
  return appBySlug.get(slugOrName) ?? appByName.get(slugOrName.toLowerCase());
}

/** The app's logo through the media proxy, or "" when the app has none. */
export function appIcon(appSlug?: string): string {
  const logo = appSlug ? appBySlug.get(appSlug)?.logo : undefined;
  if (!logo) return "";
  return logo.startsWith("http") ? "" : mediaPath(logo);
}

export function entriesForApp(app: App): Entry[] {
  return app.entries.map((k) => byKey.get(k)).filter((e): e is Entry => Boolean(e));
}

export type SearchParams = {
  query?: string;
  section?: Section;
  app?: string;
  tags?: string[];
  category?: string;
  sort?: "best" | "latest" | "az";
  limit?: number;
  offset?: number;
};

const tokenize = (s: string) =>
  s
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 1);

const searchText = new Map(
  catalog.entries.map((e) => [
    e.key,
    {
      title: e.title.toLowerCase(),
      app: (e.app ?? "").toLowerCase(),
      tags: e.tags.map((t) => t.toLowerCase()),
      body: [e.summary, e.description, e.category, e.studio].filter(Boolean).join(" ").toLowerCase(),
    },
  ]),
);

function score(e: Entry, terms: string[], phrase: string) {
  const t = searchText.get(e.key)!;
  let s = 0;
  if (phrase && t.title.includes(phrase)) s += 12;
  for (const term of terms) {
    let hit = false;
    const add = (n: number) => {
      s += n;
      hit = true;
    };
    if (t.tags.some((tag) => tag === term || tag.split(" ").includes(term))) add(6);
    if (t.title.includes(term)) add(4);
    if (t.app.includes(term)) add(3);
    if (t.body.includes(term)) add(1);
    if (!hit) return 0; // every term must match somewhere
  }
  return s;
}

export function search(p: SearchParams) {
  const limit = Math.min(Math.max(p.limit ?? 24, 1), 5000);
  const offset = Math.max(p.offset ?? 0, 0);
  const wantTags = (p.tags ?? []).map((t) => t.toLowerCase());
  const app = p.app ? getApp(p.app) : undefined;
  const terms = p.query ? tokenize(p.query) : [];
  const phrase = p.query?.trim().toLowerCase() ?? "";

  let results: { e: Entry; s: number }[] = [];
  for (const e of catalog.entries) {
    if (p.section && e.section !== p.section) continue;
    if (p.app && (!app || e.app !== app.name)) continue;
    if (p.category && e.category?.toLowerCase() !== p.category.toLowerCase()) continue;
    if (wantTags.length) {
      const have = searchText.get(e.key)!.tags;
      if (!wantTags.every((t) => have.includes(t))) continue;
    }
    const s = terms.length ? score(e, terms, phrase) : 1;
    if (s > 0) results.push({ e, s });
  }
  const sort = p.sort ?? (terms.length ? "best" : "latest");
  if (sort === "az") results.sort((a, b) => a.e.title.localeCompare(b.e.title, "en"));
  else if (sort === "best" && terms.length) results.sort((a, b) => b.s - a.s);
  else results.sort((a, b) => (b.e.date ?? "").localeCompare(a.e.date ?? ""));
  const total = results.length;
  results = results.slice(offset, offset + limit);
  return { total, offset, limit, items: results.map((r) => r.e) };
}

/** Tags that co-occur with the current result set, for faceting. */
export function facetTags(p: SearchParams, max = 24) {
  const { items } = search({ ...p, limit: 200, offset: 0 });
  const counts = new Map<string, number>();
  for (const e of items) for (const t of e.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  const chosen = new Set((p.tags ?? []).map((t) => t.toLowerCase()));
  return [...counts.entries()]
    .filter(([t]) => !chosen.has(t.toLowerCase()))
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([name, count]) => ({ name, count }));
}

/** Most-used tags in each group, for quick links. */
export function topTags(group: string, n = 5) {
  return catalog.tags.filter((t) => t.group === group).slice(0, n);
}

/** Facets for the filter panel, grouped, limited to the current results. */
export function groupedFacets(p: SearchParams, perGroup = 14) {
  const { items } = search({ ...p, limit: 5000, offset: 0 });
  const counts = new Map<string, number>();
  for (const e of items) for (const t of e.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  const groups = new Map<string, { name: string; count: number }[]>();
  for (const t of catalog.tags) {
    const c = counts.get(t.name);
    if (!c) continue;
    const list = groups.get(t.group) ?? groups.set(t.group, []).get(t.group)!;
    list.push({ name: t.name, count: c });
  }
  const order = ["Gestures", "Patterns", "Effects", "Elements", "Product", "Other"];
  return [...groups]
    .map(([group, tags]) => ({ group, tags: tags.sort((a, b) => b.count - a.count).slice(0, perGroup) }))
    .sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));
}

// ---- Files from the repository -------------------------------------------------

export const RAW_BASE = `https://raw.githubusercontent.com/${catalog.source.repo}/${catalog.source.ref}`;

/** Public URL of a file under library/, usable by any agent or browser. */
export function libraryUrl(file: string) {
  return `${RAW_BASE}/library/${file.split("/").map(encodeURIComponent).join("/")}`;
}

/** Where the browser loads a library file: images straight from GitHub's CDN,
 *  videos through this app's proxy, which sets a video content type and passes ranges. */
export function mediaPath(file: string) {
  if (!file.endsWith(".mp4")) return libraryUrl(file);
  return `/media/${file.split("/").map(encodeURIComponent).join("/")}`;
}

export function repoUrl(rel: string) {
  return `https://github.com/${catalog.source.repo}/blob/${catalog.source.ref}/${rel
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}

const textCache = new Map<string, Promise<string | undefined>>();

/** Fetches a text file from the repository, cached for the life of the server. */
export function repoText(rel: string): Promise<string | undefined> {
  const hit = textCache.get(rel);
  if (hit) return hit;
  const p = fetch(`${RAW_BASE}/${rel.split("/").map(encodeURIComponent).join("/")}`, {
    next: { revalidate: 86400 },
  })
    .then((r) => (r.ok ? r.text() : undefined))
    .catch(() => undefined);
  textCache.set(rel, p);
  p.then((v) => v === undefined && textCache.delete(rel));
  return p;
}

/** A DESIGN.md with its repository-relative links made absolute. */
export async function guideMarkdown(rel: string) {
  const md = await repoText(rel);
  if (!md) return undefined;
  const dir = rel.split("/").slice(0, -1).join("/");
  return md.replace(/\]\((?!https?:|#|mailto:)([^)\s]+)\)/g, (_, link: string) => {
    const [p, hash] = link.split("#");
    const parts = [...dir.split("/")];
    for (const seg of p.split("/")) {
      if (seg === "..") parts.pop();
      else if (seg && seg !== ".") parts.push(seg);
    }
    const abs = parts.join("/");
    const isMedia = /\.(png|jpe?g|gif|webp|mp4)$/i.test(abs);
    const url = isMedia
      ? `${RAW_BASE}/${abs.split("/").map((s) => encodeURIComponent(decodeURIComponent(s))).join("/")}`
      : repoUrl(decodeURIComponent(abs));
    return `](${url}${hash ? `#${hash}` : ""})`;
  });
}
