// Builds src/data/catalog.json from the Open UI repository's index files.
// Reads from a local checkout when OPENUI_REPO points at one, otherwise from GitHub.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const REPO = process.env.OPENUI_GITHUB ?? "21ar/open-ui";
const REF = process.env.OPENUI_REF ?? "HEAD";
const LOCAL = process.env.OPENUI_REPO;
const OUT = path.join(import.meta.dirname, "..", "src", "data", "catalog.json");

const SECTIONS = ["shots", "snippets", "storyboards", "motion", "appsites"];

async function load(rel) {
  if (LOCAL) return JSON.parse(await readFile(path.join(LOCAL, rel), "utf8"));
  const url = `https://raw.githubusercontent.com/${REPO}/${REF}/${rel}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} for ${url}`);
  return res.json();
}

const clean = (s) => (typeof s === "string" ? s.trim() : "") || undefined;
const unquote = (s) => clean(s)?.replace(/^"|"$/g, "");
const slugify = (s) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function parseImage(raw) {
  try {
    return JSON.parse(raw)?.src;
  } catch {
    return undefined;
  }
}

function media(record) {
  const list = (record.media ?? []).filter((m) => m.file);
  const files = list.map((m) => m.file);
  const video = files.find((f) => f.endsWith(".mp4"));
  // Storyboard frames are named S1..S5 and stay out of the poster choice.
  const frames = files.filter((f) => /\/S\d+\.\w+$/.test(f));
  // Records mix the real still with app icons, studio logos and favicons (64-256px).
  // Take the largest still by its recorded size, and none at all if every still is icon-sized:
  // the card then shows a frame of the video instead.
  const size = (m) => {
    const hit = /(\d+)x(\d+)/.exec(m.quality ?? "");
    return hit ? Number(hit[1]) * Number(hit[2]) : 0;
  };
  const stills = list
    .filter((m) => /\.(png|jpe?g|webp|gif)$/i.test(m.file) && !frames.includes(m.file))
    .filter((m) => size(m) >= 400 * 400)
    .sort((a, b) => size(b) - size(a));
  const poster = stills[0]?.file;
  return { poster, video, frames };
}

console.log(`Reading Open UI from ${LOCAL ?? `github.com/${REPO}@${REF}`}`);
const [guides, appsRaw, ...sectionData] = await Promise.all([
  load("guides/index.json"),
  load("library/index/apps.json"),
  ...SECTIONS.map((s) => load(`library/index/${s}.json`)),
]);

const entries = [];
SECTIONS.forEach((section, i) => {
  for (const r of sectionData[i]) {
    const f = r.fields ?? {};
    const key = `${section}/${r.id}`;
    const groups = Object.fromEntries(
      Object.entries(r.interaction_groups ?? {}).filter(([, v]) => v?.length),
    );
    const tags = [...new Set([...(r.Interaction ?? []), ...(r.motion_tags ?? [])])];
    const m = media(r);
    entries.push({
      key,
      section,
      id: String(r.id),
      title: clean(r.title) ?? key,
      app: clean(r.app),
      appSlug: r.app ? slugify(r.app) : undefined,
      category: clean(r.Category),
      tags,
      groups,
      summary: clean(f["Short Description"]),
      description: clean(f["Long Description"]),
      psychology: clean(r.Psychology),
      impacts: clean(r.Impacts),
      studio: clean(f.Studio),
      website: unquote(f["Website link"]),
      builtWith: clean(f["Built With"]),
      requires: clean(f.Requires),
      poster: m.poster,
      video: m.video,
      frames: m.frames.length ? m.frames : undefined,
      code: clean(r.code_file),
      guide: guides.entries?.[key],
      date: clean(f["Upload Date"]),
    });
  }
});

const byApp = new Map();
for (const e of entries) if (e.app) (byApp.get(e.app) ?? byApp.set(e.app, []).get(e.app)).push(e.key);

const apps = appsRaw
  .filter((a) => a.app && byApp.has(a.app))
  .map((a) => {
    const f = a.fields ?? {};
    const logoFile = (a.media ?? [])[0]?.file;
    return {
      name: a.app,
      slug: slugify(a.app),
      category: clean(a.Category) ?? clean(f.Category),
      intro: clean(f.Intro),
      logo: logoFile ?? parseImage(f["App Logo"]),
      appStore: unquote(f["App Store Link"]),
      guide: guides.apps?.[a.app],
      entries: byApp.get(a.app),
    };
  });

// Apps that only appear on entries (no app record) still get a page.
const known = new Set(apps.map((a) => a.name));
for (const [name, keys] of byApp) {
  if (known.has(name)) continue;
  apps.push({ name, slug: slugify(name), guide: guides.apps?.[name], entries: keys });
}
apps.sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));

// Deduplicate slugs.
const seen = new Map();
for (const a of apps) {
  const n = seen.get(a.slug) ?? 0;
  seen.set(a.slug, n + 1);
  if (n) a.slug = `${a.slug}-${n + 1}`;
}
const slugOf = new Map(apps.map((a) => [a.name, a.slug]));
for (const e of entries) if (e.app) e.appSlug = slugOf.get(e.app);

const tagCounts = {};
for (const e of entries) for (const t of e.tags) tagCounts[t] = (tagCounts[t] ?? 0) + 1;
const groupOf = {};
for (const e of entries)
  for (const [g, list] of Object.entries(e.groups)) for (const t of list) groupOf[t] ??= g;
const tags = Object.entries(tagCounts)
  .map(([name, count]) => ({ name, count, group: groupOf[name] ?? "Other" }))
  .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

const catalog = {
  source: { repo: REPO, ref: REF, builtAt: new Date().toISOString() },
  counts: Object.fromEntries(SECTIONS.map((s, i) => [s, sectionData[i].length])),
  entries,
  apps,
  tags,
};

await mkdir(path.dirname(OUT), { recursive: true });
await writeFile(OUT, JSON.stringify(catalog));
console.log(
  `Wrote ${entries.length} entries, ${apps.length} apps, ${tags.length} tags to ${path.relative(process.cwd(), OUT)}`,
);
