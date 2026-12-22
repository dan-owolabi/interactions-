"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

/** A pill trigger with a popover. Closes on Escape, outside click and navigation. */
export function Menu({
  label,
  badge,
  width = 320,
  children,
}: {
  label: ReactNode;
  badge?: number;
  width?: number;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  const pathname = usePathname();
  const params = useSearchParams();

  useEffect(() => {
    if (ref.current) ref.current.open = false;
  }, [pathname, params]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && el.open) {
        el.open = false;
        el.querySelector("summary")?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (el.open && !el.contains(e.target as Node)) el.open = false;
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return (
    <details ref={ref} className="group/menu relative">
      <summary className="btn btn-ghost cursor-pointer group-open/menu:bg-control">
        {label}
        {badge ? (
          <span className="grid h-5 min-w-5 place-items-center rounded-full bg-fg px-1.5 text-[12px] font-medium text-white tabular">
            {badge}
          </span>
        ) : (
          <svg
            aria-hidden
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-fg-2 transition-transform duration-200 ease-(--ease-out) group-open/menu:rotate-180"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        )}
      </summary>
      <div className="popover" style={{ width: `min(${width}px, calc(100vw - 2 * var(--gutter)))` }}>
        {children}
      </div>
    </details>
  );
}

const Check = () => (
  <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
    <path d="M5 12.5 10 17.5 19 7" />
  </svg>
);

const row =
  "press flex h-10 items-center gap-2 rounded-full px-3 transition-[background-color,transform] duration-150 ease-(--ease-out) hover:bg-white/10 aria-[current=true]:font-medium";

export type FacetGroup = { group: string; tags: { name: string; count: number; href: string; on: boolean }[] };

/** One group at a time: pick Gestures, Patterns, Effects or Elements, then a tag from a short list. */
export function TagFilter({ groups, selected, clearHref }: { groups: FacetGroup[]; selected: number; clearHref?: string }) {
  const [active, setActive] = useState(groups[0]?.group);
  const current = groups.find((g) => g.group === active) ?? groups[0];
  const nf = new Intl.NumberFormat("en");

  return (
    <Menu label="Filter" badge={selected} width={440}>
      <div role="tablist" aria-label="Tag groups" className="scroll-x flex gap-0.5">
        {groups.map((g) => (
          <button
            key={g.group}
            type="button"
            role="tab"
            aria-selected={g.group === current?.group}
            onClick={() => setActive(g.group)}
            className="press inline-flex h-9 shrink-0 items-center rounded-full px-3.5 text-[15px] text-white/60 transition-[color,background-color,transform] duration-150 ease-(--ease-out) select-none hover:text-white aria-selected:bg-white/12 aria-selected:font-medium aria-selected:text-white"
          >
            {g.group}
          </button>
        ))}
      </div>
      <ul role="tabpanel" aria-label={current?.group} className="-mx-2 mt-3 grid grid-cols-2 gap-x-1 border-t border-white/10 pt-2">
        {current?.tags.map((t) => (
          <li key={t.name} className="min-w-0">
            <Link href={t.href} aria-current={t.on ? "true" : undefined} className={row}>
              <span className="min-w-0 flex-1 truncate">{t.name}</span>
              {t.on ? <Check /> : <span className="shrink-0 text-[13px] text-white/50 tabular">{nf.format(t.count)}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-3">
        <Link href="/tags" className="text-[14px] text-white/60 hover:text-white">
          Browse all tags
        </Link>
        {clearHref && (
          <Link href={clearHref} className="text-[14px] text-white/60 hover:text-white">
            Clear tags
          </Link>
        )}
      </div>
    </Menu>
  );
}

/** A plain single-choice list, used for Category. */
export function CategoryMenu({ current, options }: { current?: string; options: { label: string; href: string }[] }) {
  return (
    <Menu label={current ?? "Category"} width={280}>
      <ul className="-mx-2 max-h-[min(60vh,440px)] overflow-y-auto overscroll-contain">
        {options.map((o, i) => {
          const on = i === 0 ? !current : o.label === current;
          return (
            <li key={o.label}>
              <Link href={o.href} aria-current={on ? "true" : undefined} className={row}>
                <span className="min-w-0 flex-1 truncate">{o.label}</span>
                {on && <Check />}
              </Link>
            </li>
          );
        })}
      </ul>
    </Menu>
  );
}
