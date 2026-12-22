import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EntryGrid } from "@/components/grid";
import { entriesForApp, getApp, mediaPath, repoUrl } from "@/lib/catalog";

type Props = PageProps<"/apps/[slug]">;
const nf = new Intl.NumberFormat("en");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = getApp((await params).slug);
  return { title: a?.name ?? "Not found", description: a?.intro };
}

export default function AppPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="mt-8 h-20 max-w-xl rounded-[var(--radius)] bg-tile" />}>
      <AppView params={params} />
    </Suspense>
  );
}

async function AppView({ params }: { params: Props["params"] }) {
  const a = getApp(decodeURIComponent((await params).slug));
  if (!a) notFound();
  const entries = entriesForApp(a);

  return (
    <div className="pt-8">
      <header className="flex flex-col gap-5 border-b border-line pb-8 min-[840px]:flex-row min-[840px]:items-end min-[840px]:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <span className="size-14 shrink-0 overflow-hidden rounded-[14px] bg-control outline outline-1 -outline-offset-1 outline-black/5">
            {a.logo && !a.logo.startsWith("http") && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={mediaPath(a.logo)} alt="" className="size-full object-cover" />
            )}
          </span>
          <div className="min-w-0">
            <h1 className="text-[28px] leading-[34px] font-semibold tracking-[-0.02em]">{a.name}</h1>
            <p className="mt-0.5 text-[13px] text-fg-3 tabular">
              {[a.category, `${nf.format(entries.length)} ${entries.length === 1 ? "interaction" : "interactions"}`].filter(Boolean).join(" · ")}
            </p>
            {a.intro && <p className="mt-3 max-w-[640px] leading-[22px] text-fg-2">{a.intro}</p>}
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          {a.guide && (
            <a href={repoUrl(a.guide)} target="_blank" rel="noreferrer" className="btn">
              App guide
            </a>
          )}
          {a.appStore && (
            <a href={a.appStore} target="_blank" rel="noreferrer" className="btn">
              App Store
            </a>
          )}
        </div>
      </header>
      <div className="pt-8">
        <EntryGrid entries={entries} />
      </div>
    </div>
  );
}
