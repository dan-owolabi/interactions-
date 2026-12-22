import { libraryUrl } from "@/lib/catalog";

const TYPES: Record<string, string> = {
  mp4: "video/mp4",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
};

// Streams a library file from GitHub with the right content type. Range requests
// pass through so video seeking works.
export async function GET(req: Request, ctx: RouteContext<"/media/[...path]">) {
  const { path } = await ctx.params;
  const file = path.map(decodeURIComponent).join("/");
  const ext = file.split(".").pop()?.toLowerCase() ?? "";
  if (!TYPES[ext] || file.includes("..")) return new Response("Not found", { status: 404 });

  const headers: HeadersInit = {};
  const range = req.headers.get("range");
  if (range) headers.range = range;
  const upstream = await fetch(libraryUrl(file), { headers, cache: "no-store" });
  if (!upstream.ok && upstream.status !== 206) return new Response("Not found", { status: upstream.status });

  const out = new Headers({
    "content-type": TYPES[ext],
    "cache-control": "public, max-age=86400, immutable",
    "accept-ranges": "bytes",
  });
  for (const h of ["content-length", "content-range", "etag"]) {
    const v = upstream.headers.get(h);
    if (v) out.set(h, v);
  }
  return new Response(upstream.body, { status: upstream.status, headers: out });
}
