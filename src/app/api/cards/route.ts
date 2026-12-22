import { SECTIONS, appIcon, getEntry, mediaPath } from "@/lib/catalog";

const label = Object.fromEntries(SECTIONS.map((s) => [s.id, s.single]));

/** Card data for a list of keys, in the order given. Used by the Saved page, whose keys live in the browser. */
export async function GET(request: Request) {
  const keys = (new URL(request.url).searchParams.get("keys") ?? "").split(",").filter(Boolean).slice(0, 500);
  const cards = keys.flatMap((k) => {
    const e = getEntry(k);
    if (!e) return [];
    return [
      {
        key: e.key,
        title: e.title,
        subtitle: [e.section !== "shots" ? label[e.section] : undefined, e.app].filter(Boolean).join(" · ") || undefined,
        poster: e.poster && mediaPath(e.poster),
        video: e.video && mediaPath(e.video),
        icon: appIcon(e.appSlug) || undefined,
        app: e.app,
      },
    ];
  });
  return Response.json(cards);
}
