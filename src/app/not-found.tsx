import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-28 text-center">
      <h1 className="font-semibold">Not in the library</h1>
      <p className="mt-1 text-fg-2">That interaction or app doesn’t exist, or its ID changed.</p>
      <Link href="/" className="btn mt-5">
        Back to interactions
      </Link>
    </div>
  );
}
