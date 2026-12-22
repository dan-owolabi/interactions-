import Link from "next/link";
import { Suspense } from "react";
import { CategoryMenu, TagFilter } from "@/components/filter-panel";
import { EntryGrid, GridSkeleton } from "@/components/grid";
import { SECTIONS, allCategories, groupedFacets, isSection, search, type SearchParams } from "@/lib/catalog";

const PAGE_SIZE = 36;
const nf = new Intl.NumberFormat("en");
type Sort = "best" | "latest";

type Query = { q?: string; section?: string; tags: string[]; category?: string; page: number };

function readQuery(sp: Record<string, string | string[] | undefined>): Query {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
  const many = (v: string | string[] | undefined) => (v === undefined ? [] : Array.isArray(v) ? v : [v]).filter(Boolean);
  return {
    q: one(sp.q),
    section: one(sp.section),
    tags: many(sp.tag),
    category: one(sp.category),
    page: Math.max(1, Number(one(sp.page)) || 1),
  };
}

function href(q: Query, change: Partial<Query>) {
  const next = { ...q, page: 1, ...change };
  const p = new URLSearchParams();
  if (next.q) p.set("q", next.q);
  if (next.section) p.set("section", next.section);
  for (const t of next.tags) p.append("tag", t);
  if (next.category) p.set("category", next.category);
  if (next.page > 1) p.set("page", String(next.page));
  const s = p.toString();
  return s ? `/?${s}` : "/";
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <Suspense
      fallback={
        <div className="pt-6">
          <div className="mb-6 h-9" />
          <GridSkeleton />
        </div>
      }
    >
      <Browse searchParams={searchParams} />
    </Suspense>
  );
}

async function Browse({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const q = readQuery(await searchParams);
  const params: SearchParams = {
    query: q.q,
    section: isSection(q.section) ? q.section : undefined,
    tags: q.tags,
    category: q.category,
  };
  const sort: Sort = q.q ? "best" : "latest";
  const result = search({ ...params, sort, limit: PAGE_SIZE, offset: (q.page - 1) * PAGE_SIZE });
  const pages = Math.ceil(result.total / PAGE_SIZE);
  const facets = groupedFacets(params, 12).filter((g) => ["Gestures", "Patterns", "Effects", "Elements"].includes(g.group));
  const filtered = Boolean(q.q || q.tags.length || q.category);

  return (
    <div className="pt-8">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <nav aria-label="Sections" className="segmented max-w-full">
          <Link href={href(q, { section: undefined })} aria-current={!q.section} className="navlink">
            All
          </Link>
          {SECTIONS.map((s) => (
            <Link key={s.id} href={href(q, { section: s.id })} aria-current={q.section === s.id} className="navlink">
              {s.label}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-1">
          <CategoryMenu
            current={q.category}
            options={[
              { label: "All categories", href: href(q, { category: undefined }) },
              ...allCategories.map((c) => ({ label: c, href: href(q, { category: c }) })),
            ]}
          />
          <TagFilter
            selected={q.tags.length}
            clearHref={q.tags.length ? href(q, { tags: [] }) : undefined}
            groups={facets.map((g) => ({
              group: g.group,
              tags: g.tags.map((t) => {
                const on = q.tags.includes(t.name);
                return { ...t, on, href: href(q, { tags: on ? q.tags.filter((x) => x !== t.name) : [...q.tags, t.name] }) };
              }),
            }))}
          />
        </div>
      </div>

      <div className="flex min-h-6 flex-wrap items-center gap-1.5 pt-5 pb-8">
        <p role="status" className="mr-2 text-[15px] text-fg-2 tabular">
          {nf.format(result.total)} {result.total === 1 ? "interaction" : "interactions"}
        </p>
        {q.q && (
          <Link href={href(q, { q: undefined })} className="tag" aria-label={`Remove search ${q.q}`}>
            “{q.q}” <span aria-hidden className="text-fg-3">✕</span>
          </Link>
        )}
        {q.category && (
          <Link href={href(q, { category: undefined })} className="tag" aria-label={`Remove category ${q.category}`}>
            {q.category} <span aria-hidden className="text-fg-3">✕</span>
          </Link>
        )}
        {q.tags.map((t) => (
          <Link key={t} href={href(q, { tags: q.tags.filter((x) => x !== t) })} className="tag" aria-label={`Remove tag ${t}`}>
            {t} <span aria-hidden className="text-fg-3">✕</span>
          </Link>
        ))}
        {filtered && (
          <Link href={q.section ? `/?section=${q.section}` : "/"} className="ml-1 text-[15px] text-fg-2 hover:text-fg">
            Clear
          </Link>
        )}
      </div>

      {result.total > 0 ? (
        <EntryGrid entries={result.items} showSection={!q.section} />
      ) : (
        <div className="flex flex-col items-center rounded-[var(--radius)] bg-tile px-6 py-20 text-center">
          <p className="font-medium">Nothing matches every filter</p>
          <p className="mt-1 text-fg-2">Remove a tag or try fewer words.</p>
          <Link href="/" className="btn btn-dark mt-5">
            Clear filters
          </Link>
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-center gap-2 pt-14">
          <Link href={href(q, { page: q.page - 1 })} className="btn" rel="prev" aria-disabled={q.page <= 1} tabIndex={q.page <= 1 ? -1 : undefined}>
            Previous
          </Link>
          <span className="px-3 text-[15px] text-fg-2 tabular">
            {nf.format(q.page)} / {nf.format(pages)}
          </span>
          <Link href={href(q, { page: q.page + 1 })} className="btn" rel="next" aria-disabled={q.page >= pages} tabIndex={q.page >= pages ? -1 : undefined}>
            Next
          </Link>
        </nav>
      )}
    </div>
  );
}
