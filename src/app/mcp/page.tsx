import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";
import { CopyButton } from "@/components/copy-button";

export const metadata: Metadata = { title: "MCP" };

const TOOLS = [
  ["search_interactions", "Find entries by text, section, app, category or tags."],
  ["get_interaction", "One entry in full: behavior, anatomy, media and its design guide."],
  ["get_snippet_source", "Complete SwiftUI source for a snippet."],
  ["list_apps", "Apps in the library, by name or category."],
  ["get_app", "An app's profile, guide and every entry."],
  ["list_tags", "Every tag with counts, grouped by gesture, pattern, effect and element."],
  ["read_agent_manual", "How to turn a reference into working UI."],
];

export default function ConnectPage() {
  return (
    <div className="max-w-[720px] pt-10">
      <h1 className="text-[28px] leading-[34px] font-semibold tracking-[-0.02em]">MCP Server</h1>
      <p className="mt-2 leading-[22px] text-fg-2">
        Open UI runs an MCP server, so Claude Code, Cursor or any MCP client can search the library and read the guides while
        it builds your UI.
      </p>
      <Suspense fallback={<div className="mt-10 h-72 rounded-[var(--radius)] bg-tile" />}>
        <Setup />
      </Suspense>
      <section className="mt-12">
        <h2 className="mb-2 font-semibold">Tools</h2>
        <dl className="divide-y divide-line border-y border-line">
          {TOOLS.map(([name, text]) => (
            <div key={name} className="grid gap-1 py-3 sm:grid-cols-[200px_1fr] sm:gap-4">
              <dt className="font-mono text-[12.5px] tracking-normal">{name}</dt>
              <dd className="text-fg-2">{text}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="mt-12">
        <h2 className="mb-2 font-semibold">Try asking</h2>
        <ul className="space-y-1.5 text-fg-2">
          <li>Find two swipe-to-delete interactions in Open UI and build one for my inbox list.</li>
          <li>Use Open UI to show how finance apps animate a balance changing, then apply it here.</li>
          <li>Get the SwiftUI source for an Open UI snippet with a spring card stack and adapt it.</li>
        </ul>
      </section>
    </div>
  );
}

async function Setup() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  // Configs use the address this page was opened on, so they work wherever it's hosted.
  const url = `${proto}://${host}/api/mcp`;
  const blocks = [
    { title: "Endpoint", note: "Streamable HTTP, no sign-in.", text: url },
    { title: "Claude Code", text: `claude mcp add --scope user --transport http open-ui ${url}` },
    { title: "Cursor and other HTTP clients", text: JSON.stringify({ mcpServers: { "open-ui": { url } } }, null, 2) },
    {
      title: "Clients that only speak stdio",
      note: "Uses mcp-remote as a bridge.",
      text: JSON.stringify({ mcpServers: { "open-ui": { command: "npx", args: ["-y", "mcp-remote", url] } } }, null, 2),
    },
  ];

  return (
    <div className="mt-10 space-y-8">
      {blocks.map((b) => (
        <section key={b.title}>
          <div className="mb-2 flex items-center justify-between gap-3">
            <h2 className="font-semibold">
              {b.title}
              {b.note && <span className="ml-2 font-normal text-fg-3">{b.note}</span>}
            </h2>
            <CopyButton text={b.text} className="btn btn-ghost" />
          </div>
          <pre className="code-block">
            <code>{b.text}</code>
          </pre>
        </section>
      ))}
    </div>
  );
}

