import type { Metadata } from "next";
import { SavedList } from "./saved-list";

export const metadata: Metadata = { title: "Saved" };

export default function SavedPage() {
  return (
    <div className="pt-8">
      <h1 className="text-[28px] leading-[34px] font-semibold tracking-[-0.02em]">Saved</h1>
      <p className="mt-2 text-fg-2">Interactions you save are kept in this browser.</p>
      <div className="mt-8">
        <SavedList />
      </div>
    </div>
  );
}
