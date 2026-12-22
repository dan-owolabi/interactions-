"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Props = {
  href: string;
  title: string;
  subtitle?: string;
  poster?: string;
  video?: string;
  /** The app's icon; without one, the card shows the app's first letter. */
  icon?: string;
  app?: string;
};

/** A square tile with the recording, then a one-line title and a quiet subtitle. */
export function EntryCard({ href, title, subtitle, poster, video, icon, app }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);
  // A cached image can finish before hydration, so check once on mount too.
  useEffect(() => {
    if (img.current?.complete) setLoaded(true);
  }, []);

  const play = () => {
    const v = ref.current;
    if (!v) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    v.currentTime = 0;
    v.play().catch(() => {});
  };
  const stop = () => ref.current?.pause();

  return (
    <Link
      href={href}
      className="cell group flex min-w-0 flex-col gap-3.5 rounded-[var(--radius)]"
      onPointerEnter={play}
      onPointerLeave={stop}
      onFocus={play}
      onBlur={stop}
    >
      <span className="tile aspect-square">
        {poster && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={img}
            src={poster}
            alt=""
            loading="lazy"
            decoding="async"
            data-loaded={loaded}
            onLoad={() => setLoaded(true)}
            className="poster absolute inset-0 size-full object-cover"
          />
        )}
        {video && (
          <video
            ref={ref}
            src={poster ? video : `${video}#t=0.5`}
            muted
            loop
            playsInline
            preload={poster ? "none" : "metadata"}
            aria-hidden
            className={`poster absolute inset-0 size-full object-cover ${poster ? "opacity-0 transition-opacity duration-200 ease-(--ease-out) group-hover:opacity-100" : ""}`}
          />
        )}
      </span>
      <span className="flex min-w-0 items-center gap-3 px-0.5">
        {icon ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={icon}
            alt=""
            width={40}
            height={40}
            loading="lazy"
            decoding="async"
            className="size-10 shrink-0 rounded-[10px] bg-tile outline outline-1 -outline-offset-1 outline-black/10"
          />
        ) : (
          app && (
            <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-tile text-[16px] font-medium text-fg-2">
              {app.trim().charAt(0).toUpperCase()}
            </span>
          )
        )}
        <span className="block min-w-0 flex-1">
          <span className="block truncate text-[16.5px] leading-6 font-medium" title={title}>
            {title}
          </span>
          {subtitle && <span className="block truncate text-[15px] text-fg-2">{subtitle}</span>}
        </span>
      </span>
    </Link>
  );
}
