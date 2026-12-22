"use client";

import { useState } from "react";

export function CopyButton({ text, label = "Copy", className = "btn" }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <>
      <button
        type="button"
        className={className}
        onClick={async () => {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1600);
        }}
      >
        <span className="grid">
          <span className={`col-start-1 row-start-1 transition-[opacity,filter,transform] duration-200 ease-(--ease-out) ${done ? "scale-95 opacity-0 blur-[2px]" : ""}`}>{label}</span>
          <span aria-hidden className={`col-start-1 row-start-1 text-center transition-[opacity,filter,transform] duration-200 ease-(--ease-out) ${done ? "" : "scale-95 opacity-0 blur-[2px]"}`}>
            Copied
          </span>
        </span>
      </button>
      <span role="status" className="sr-only">
        {done ? "Copied" : ""}
      </span>
    </>
  );
}
