"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { toggleSaved, useSaved } from "@/lib/saved";

type Props = {
  entryKey: string;
  title: string;
  prompt: string;
  guideUrl?: string;
  videoUrl?: string;
  codeUrl?: string;
};

const icon = {
  prompt: <path d="M4 17l6-5-6-5M12 19h8" />,
  agent: (
    <>
      <rect x="4" y="7" width="16" height="12" rx="3" />
      <path d="M12 3v4M9 12h.01M15 12h.01M9.5 15.5h5" />
    </>
  ),
  link: (
    <>
      <path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1" />
    </>
  ),
  save: <path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1Z" />,
  more: (
    <>
      <circle cx="5" cy="12" r="1.2" fill="currentColor" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" />
      <circle cx="19" cy="12" r="1.2" fill="currentColor" />
    </>
  ),
  check: <path d="M5 12.5 10 17.5 19 7" />,
};

function Icon({ d, filled }: { d: ReactNode; filled?: boolean }) {
  return (
    <svg
      aria-hidden
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      {d}
    </svg>
  );
}

/** Copies text, then swaps the label to "Copied" for a moment with a blurred crossfade. */
function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(id);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(null), 1600);
  };
  return { copied, copy };
}

function Swap({ on, a, b }: { on: boolean; a: ReactNode; b: ReactNode }) {
  const cls = "col-start-1 row-start-1 flex items-center gap-2 transition-[opacity,filter,transform] duration-200 ease-(--ease-out)";
  return (
    <span className="grid">
      <span className={`${cls} ${on ? "scale-95 opacity-0 blur-[2px]" : ""}`}>{a}</span>
      <span aria-hidden className={`${cls} ${on ? "" : "scale-95 opacity-0 blur-[2px]"}`}>
        {b}
      </span>
    </span>
  );
}

export function EntryActions({ entryKey, title, prompt, guideUrl, videoUrl, codeUrl }: Props) {
  const saved = useSaved().includes(entryKey);
  const { copied, copy } = useCopy();
  const [status, setStatus] = useState("");

  const pageUrl = () => `${location.origin}/i/${entryKey}`;
  const agentRef = () =>
    [
      `Open UI interaction: ${title}`,
      `Key: ${entryKey}`,
      `Read it with the open-ui MCP server (${location.origin}/api/mcp): get_interaction { "key": "${entryKey}" }`,
      `Page: ${pageUrl()}`,
    ].join("\n");

  const run = async (id: string, text: string, said: string) => {
    await copy(id, text);
    setStatus(said);
  };

  const done = (id: string) => copied === id;
  const copiedLabel = (
    <>
      <Icon d={icon.check} />
      Copied
    </>
  );

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className="btn btn-dark gap-2" onClick={() => run("prompt", prompt, "Agent prompt copied")}>
        <Swap
          on={done("prompt")}
          a={
            <>
              <Icon d={icon.prompt} />
              Copy Prompt
            </>
          }
          b={copiedLabel}
        />
      </button>
      <button type="button" className="btn gap-2" onClick={() => run("agent", agentRef(), "Agent link copied")}>
        <Swap
          on={done("agent")}
          a={
            <>
              <Icon d={icon.agent} />
              Copy for Agent
            </>
          }
          b={copiedLabel}
        />
      </button>
      <button type="button" className="btn gap-2" onClick={() => run("link", pageUrl(), "Link copied")}>
        <Swap
          on={done("link")}
          a={
            <>
              <Icon d={icon.link} />
              Copy Link
            </>
          }
          b={copiedLabel}
        />
      </button>
      <button
        type="button"
        aria-pressed={saved}
        className="btn gap-2 aria-pressed:bg-fg aria-pressed:text-white"
        onClick={() => setStatus(toggleSaved(entryKey) ? "Saved" : "Removed from saved")}
      >
        <Icon d={icon.save} filled={saved} />
        {saved ? "Saved" : "Save"}
      </button>
      <More guideUrl={guideUrl} videoUrl={videoUrl} codeUrl={codeUrl} onCopyKey={() => run("key", entryKey, "Key copied")} />
      <span role="status" className="sr-only">
        {status}
      </span>
    </div>
  );
}

function More({ guideUrl, videoUrl, codeUrl, onCopyKey }: { guideUrl?: string; videoUrl?: string; codeUrl?: string; onCopyKey: () => void }) {
  const ref = useRef<HTMLDetailsElement>(null);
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
  const close = () => ref.current && (ref.current.open = false);
  const row = "press flex h-10 w-full items-center rounded-full px-3 text-left transition-[background-color,transform] duration-150 ease-(--ease-out) hover:bg-white/10";

  return (
    <details ref={ref} className="relative">
      <summary className="btn w-[42px] cursor-pointer px-0" aria-label="More actions">
        <Icon d={icon.more} />
      </summary>
      <div className="popover" style={{ width: 240 }}>
        <ul className="-mx-2 -my-1">
          {guideUrl && (
            <li>
              <a href={guideUrl} target="_blank" rel="noreferrer" className={row} onClick={close}>
                Open Guide on GitHub
              </a>
            </li>
          )}
          {codeUrl && (
            <li>
              <a href={codeUrl} target="_blank" rel="noreferrer" className={row} onClick={close}>
                Open SwiftUI on GitHub
              </a>
            </li>
          )}
          {videoUrl && (
            <li>
              <a href={videoUrl} target="_blank" rel="noreferrer" className={row} onClick={close}>
                Open Video
              </a>
            </li>
          )}
          <li>
            <button
              type="button"
              className={row}
              onClick={() => {
                onCopyKey();
                close();
              }}
            >
              Copy Key
            </button>
          </li>
        </ul>
      </div>
    </details>
  );
}
