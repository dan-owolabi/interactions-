import type { Metadata } from "next";
import Link from "next/link";
import { allCategories, allTags } from "@/lib/catalog";

export const metadata: Metadata = { title: "Tags" };
const nf = new Intl.NumberFormat("en");
const ORDER = ["Gestures", "Patterns", "Effects", "Elements", "Product", "Other"];

export default function TagsPage() {
  const groups = new Map<string, typeof allTags>();
  for (const t of allTags) (groups.get(t.group) ?? groups.set(t.group, []).get(t.group)!).push(t);
  const sorted = [...groups].sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0]));

  return (
    <div className="space-y-12 pt-8">
      {sorted.map(([group, tags]) => (
        <section key={group} aria-labelledby={`g-${group}`} className="grid gap-4 min-[840px]:grid-cols-[160px_1fr]">
          <h2 id={`g-${group}`} className="font-semibold">
            {group}
          </h2>
          <ul className="grid grid-cols-2 gap-x-6 min-[560px]:grid-cols-3 min-[1100px]:grid-cols-5">
            {tags.map((t) => (
              <li key={t.name} className="min-w-0">
                <Link href={`/?tag=${encodeURIComponent(t.name)}`} className="flex items-baseline justify-between gap-3 py-1.5 text-fg transition-colors hover:text-fg-2">
                  <span className="truncate">{t.name}</span>
                  <span className="shrink-0 text-[13px] text-fg-2 tabular">{nf.format(t.count)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section aria-labelledby="g-cat" className="grid gap-4 min-[840px]:grid-cols-[160px_1fr]">
        <h2 id="g-cat" className="font-semibold">
          Categories
        </h2>
        <ul className="grid grid-cols-2 gap-x-6 min-[560px]:grid-cols-3 min-[1100px]:grid-cols-5">
          {allCategories.map((c) => (
            <li key={c} className="min-w-0">
              <Link href={`/?category=${encodeURIComponent(c)}`} className="block truncate py-1.5 text-fg transition-colors hover:text-fg-2">
                {c}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
