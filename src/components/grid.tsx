import { SECTIONS, mediaPath, type Entry } from "@/lib/catalog";
import { EntryCard } from "./entry-card";

const label = Object.fromEntries(SECTIONS.map((s) => [s.id, s.single]));

export function EntryGrid({ entries, showSection = true }: { entries: Entry[]; showSection?: boolean }) {
  return (
    <ol className="grid-tiles">
      {entries.map((e) => (
        <li key={e.key} className="min-w-0">
          <EntryCard
            href={`/i/${e.key}`}
            title={e.title}
            subtitle={[showSection && e.section !== "shots" ? label[e.section] : undefined, e.app].filter(Boolean).join(" · ") || undefined}
            poster={e.poster && mediaPath(e.poster)}
            video={e.video && mediaPath(e.video)}
          />
        </li>
      ))}
    </ol>
  );
}

export function GridSkeleton({ count = 9 }: { count?: number }) {
  return (
    <ol aria-hidden className="grid-tiles">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="flex flex-col gap-2.5">
          <div className="tile aspect-square animate-pulse" />
          <div className="space-y-1.5 px-0.5">
            <div className="h-4 w-3/4 rounded-full bg-control" />
            <div className="h-3.5 w-1/3 rounded-full bg-control" />
          </div>
        </li>
      ))}
    </ol>
  );
}
