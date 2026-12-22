"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

const NAV = [
  { href: "/", label: "Interactions", match: (p: string) => p === "/" || p.startsWith("/i/") },
  { href: "/apps", label: "Apps", match: (p: string) => p.startsWith("/apps") },
  { href: "/saved", label: "Saved", match: (p: string) => p.startsWith("/saved") },
  { href: "/mcp", label: "MCP", match: (p: string) => p.startsWith("/mcp") },
];

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg" style={{ paddingTop: "env(safe-area-inset-top)" }}>
      <div className="flex h-(--header-h) items-center gap-8 px-(--gutter)">
        <Link href="/" className="flex shrink-0 items-center gap-2 text-[18px] font-semibold select-none">
          <Mark />
          Open UI
        </Link>
        <nav aria-label="Main" className="scroll-x flex min-w-0 shrink items-center gap-0.5 min-[720px]:shrink-0">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={n.match(pathname) ? "page" : undefined} className="navlink">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto hidden max-w-[420px] min-w-[180px] flex-1 min-[720px]:block">
          <HeaderSearch />
        </div>
      </div>
      <div className="px-(--gutter) pb-3 min-[720px]:hidden">
        <HeaderSearch />
      </div>
    </header>
  );
}

function Mark() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden className="shrink-0">
      <rect x="2" y="2" width="11" height="24" rx="5.5" fill="currentColor" />
      <rect x="15" y="2" width="11" height="11" rx="5.5" fill="currentColor" />
      <rect x="15" y="15" width="11" height="11" rx="3" fill="currentColor" opacity="0.35" />
    </svg>
  );
}

function HeaderSearch() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const ref = useRef<HTMLInputElement>(null);
  const q = pathname === "/" ? (params.get("q") ?? "") : "";

  // "/" focuses search, except while typing in another field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== "/" || t.closest("input, textarea, select, [contenteditable]")) return;
      if (ref.current?.offsetParent === null) return;
      e.preventDefault();
      ref.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <form
      role="search"
      action="/"
      className="relative"
      onSubmit={(e) => {
        e.preventDefault();
        const value = ref.current?.value.trim() ?? "";
        const next = new URLSearchParams(pathname === "/" ? params : undefined);
        if (value) next.set("q", value);
        else next.delete("q");
        next.delete("page");
        next.delete("sort");
        const s = next.toString();
        router.push(s ? `/?${s}` : "/");
      }}
    >
      <label>
        <span className="sr-only">Search interactions</span>
        <input
          ref={ref}
          key={q}
          name="q"
          type="search"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          defaultValue={q}
          placeholder="Search"
          className="peer h-11 w-full rounded-full bg-control pr-10 pl-11 text-base text-fg outline-none transition-colors duration-150 placeholder:text-fg-2 focus:bg-[#ececeb] min-[720px]:text-[16px]"
        />
      </label>
      <svg
        aria-hidden
        width="17"
        height="17"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-fg-2"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-full border border-line px-1.5 font-sans text-[12px] text-fg-2 min-[720px]:block">
        /
      </kbd>
    </form>
  );
}
