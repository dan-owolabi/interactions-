"use client";

import { useSyncExternalStore } from "react";

/** Saved interactions live in this browser only: the app has no accounts. */
const KEY = "openui:saved";
const EVENT = "openui:saved";
const EMPTY: string[] = [];
let cache: { raw: string | null; keys: string[] } = { raw: null, keys: EMPTY };

function read(): string[] {
  const raw = localStorage.getItem(KEY);
  if (raw === cache.raw) return cache.keys;
  let keys: string[] = EMPTY;
  try {
    const parsed = JSON.parse(raw ?? "[]");
    if (Array.isArray(parsed)) keys = parsed.filter((k) => typeof k === "string");
  } catch {}
  cache = { raw, keys };
  return keys;
}

function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useSaved() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function toggleSaved(key: string) {
  const keys = read();
  const next = keys.includes(key) ? keys.filter((k) => k !== key) : [key, ...keys];
  localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(EVENT));
  return next.includes(key);
}
