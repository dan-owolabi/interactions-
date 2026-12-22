"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EntryCard } from "@/components/entry-card";
import { useSaved } from "@/lib/saved";

type Card = { key: string; title: string; subtitle?: string; poster?: string; video?: string; icon?: string; app?: string };

export function SavedList() {
  const keys = useSaved();
  const [cards, setCards] = useState<Card[] | null>(null);
  const joined = keys.join(",");

  useEffect(() => {
    if (!joined) return;
    let live = true;
    fetch(`/api/cards?keys=${encodeURIComponent(joined)}`)
      .then((r) => r.json())
      .then((c: Card[]) => live && setCards(c))
      .catch(() => live && setCards([]));
    return () => {
      live = false;
    };
  }, [joined]);

  if (!joined)
    return (
      <div className="flex flex-col items-start gap-4 py-10">
        <p className="text-fg-2">Nothing saved yet. Use Save on any interaction to keep it here.</p>
        <Link href="/" className="btn">
          Browse Interactions
        </Link>
      </div>
    );
  if (!cards)
    return (
      <ol aria-hidden className="grid-tiles">
        {keys.slice(0, 9).map((k) => (
          <li key={k} className="tile aspect-square animate-pulse" />
        ))}
      </ol>
    );

  // Keep the saved order and drop anything unsaved since the fetch.
  const shown = keys.map((k) => cards.find((c) => c.key === k)).filter((c): c is Card => Boolean(c));
  return (
    <>
      <p className="mb-4 text-[15px] text-fg-2">
        {new Intl.PluralRules("en").select(shown.length) === "one" ? "1 interaction" : `${shown.length} interactions`}
      </p>
      <ol className="grid-tiles">
        {shown.map((c) => (
          <li key={c.key} className="min-w-0">
            <EntryCard href={`/i/${c.key}`} title={c.title} subtitle={c.subtitle} poster={c.poster} video={c.video} icon={c.icon} app={c.app} />
          </li>
        ))}
      </ol>
    </>
  );
}
