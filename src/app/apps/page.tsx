import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { allApps, mediaPath } from "@/lib/catalog";

export const metadata: Metadata = { title: "Apps" };
const nf = new Intl.NumberFormat("en");

export default function AppsPage({ searchParams }: PageProps<"/apps">) {
  return (
    <div className="pt-6">
      <Suspense fallback={<div className="h-9" />}>
        <AppList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function letterOf(name: string) {
  const c = name[0]?.toUpperCase() ?? "#";
  return /[A-Z]/.test(c) ? c : "#";
}

async function AppList({ searchParams }: { searchParams: PageProps<"/apps">["searchParams"] }) {
  const sp = await searchParams;
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.trim();
  const list = q ? allApps.filter((a) => a.name.toLowerCase().includes(q.toLowerCase())) : allApps;
  const groups = new Map<string, typeof list>();
  for (const a of list) {
    const l = letterOf(a.name);
    (groups.get(l) ?? groups.set(l, []).get(l)!).push(a);
  }

  return (
    <>
      <div className="flex h-10 items-center justify-between gap-6">
        <p role="status" className="text-[13.5px] text-fg-2 tabular">
          {nf.format(list.length)} {list.length === 1 ? "app" : "apps"}
        </p>
        <form action="/apps" role="search" className="w-full max-w-[240px]">
          <label>
            <span className="sr-only">Filter apps</span>
            <input
              name="q"
              type="search"
              autoComplete="off"
              defaultValue={q}
              placeholder="Filter apps"
              className="h-10 w-full rounded-full bg-control px-4 text-base outline-none placeholder:text-fg-2 focus:bg-[#ececeb] min-[720px]:text-[14px]"
            />
          </label>
        </form>
      </div>

      {list.length === 0 && <p className="mt-10 text-fg-2">No app matches “{q}”.</p>}

      <div className="mt-6 space-y-10">
        {[...groups].map(([letter, apps]) => (
          <section key={letter} aria-labelledby={`l-${letter}`} className="grid gap-4 min-[840px]:grid-cols-[48px_1fr]">
            <h2 id={`l-${letter}`} className="pt-2 text-[14px] text-fg-2">
              {letter}
            </h2>
            <ul className="grid grid-cols-1 gap-x-6 gap-y-1 min-[560px]:grid-cols-2 min-[960px]:grid-cols-3 min-[1280px]:grid-cols-4">
              {apps.map((a) => (
                <li key={a.slug} className="min-w-0">
                  <Link href={`/apps/${a.slug}`} className="-mx-2 flex items-center gap-3 rounded-full py-1.5 pr-4 pl-1.5 transition-colors hover:bg-tile">
                    <span className="size-8 shrink-0 overflow-hidden rounded-[9px] bg-control outline outline-1 -outline-offset-1 outline-black/5">
                      {a.logo && !a.logo.startsWith("http") && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={mediaPath(a.logo)} alt="" loading="lazy" className="size-full object-cover" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{a.name}</span>
                    <span className="shrink-0 text-[13.5px] text-fg-2 tabular">{nf.format(a.entries.length)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
