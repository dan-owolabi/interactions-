import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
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

const PROMPTS = [
  "Find two swipe-to-delete interactions in Open UI and build one for my inbox list.",
  "Use Open UI to show how finance apps animate a balance changing, then apply it here.",
  "Get the SwiftUI source for an Open UI snippet with a spring card stack and adapt it.",
];

export default function McpPage({ searchParams }: PageProps<"/mcp">) {
  return (
    <div className="max-w-[760px] pt-10 pb-8">
      <h1 className="text-[30px] leading-[36px] font-semibold tracking-[-0.02em] text-balance">MCP Server</h1>
      <p className="mt-2 max-w-[620px] text-[16px] leading-[24px] text-pretty text-fg-2">
        Give your coding agent the whole library. It can search interactions, read their design guides and pull SwiftUI source
        while it builds your UI.
      </p>

      <Suspense fallback={<div className="mt-10 h-[420px] rounded-[var(--radius)] bg-tile" />}>
        <Setup searchParams={searchParams} />
      </Suspense>

      <section className="mt-16">
        <h2 className="text-[13px] font-medium tracking-[0.02em] text-fg-2 uppercase">Tools</h2>
        <dl className="mt-3 divide-y divide-line">
          {TOOLS.map(([name, text]) => (
            <div key={name} className="grid gap-1 py-3 sm:grid-cols-[210px_1fr] sm:gap-4">
              <dt className="font-mono text-[13px] tracking-normal">{name}</dt>
              <dd className="text-fg-2">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-14">
        <h2 className="text-[13px] font-medium tracking-[0.02em] text-fg-2 uppercase">Try Asking</h2>
        <ul className="mt-3 space-y-2">
          {PROMPTS.map((p) => (
            <li key={p} className="rounded-[var(--radius)] bg-tile px-4 py-3 leading-[22px]">
              {p}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

type Step = { text: string; file?: string; code?: string };
type Agent = { id: string; label: string; steps: Step[] };

function agents(url: string): Agent[] {
  const json = (v: unknown) => JSON.stringify(v, null, 2);
  return [
    {
      id: "claude-code",
      label: "Claude Code",
      steps: [
        { text: "Run this once in your terminal. It adds Open UI to every project.", code: `claude mcp add --scope user --transport http open-ui ${url}` },
        { text: "Type /mcp in Claude Code to check it's connected." },
      ],
    },
    {
      id: "codex",
      label: "Codex",
      steps: [
        { text: "Run this once in your terminal.", code: `codex mcp add open-ui --url ${url}` },
        { text: "Or add it to your config file yourself.", file: "~/.codex/config.toml", code: `[mcp_servers.open-ui]\nurl = "${url}"` },
      ],
    },
    {
      id: "claude",
      label: "Claude",
      steps: [
        { text: "In Claude on the web or the desktop app, open Settings, then Connectors, and choose Add Custom Connector." },
        { text: "Name it Open UI and paste this URL. No sign-in is needed.", code: url },
        { text: "Turn it on for a chat from the tools menu under the message box." },
      ],
    },
    {
      id: "cursor",
      label: "Cursor",
      steps: [
        { text: "Open Settings, then MCP, then Add New Server, or edit your config file.", file: "~/.cursor/mcp.json", code: json({ mcpServers: { "open-ui": { url } } }) },
      ],
    },
    {
      id: "vscode",
      label: "VS Code",
      steps: [
        { text: "For Copilot agent mode, run MCP: Add Server from the command palette, or add this to your workspace.", file: ".vscode/mcp.json", code: json({ servers: { "open-ui": { type: "http", url } } }) },
      ],
    },
    {
      id: "gemini",
      label: "Gemini CLI",
      steps: [{ text: "Run this once in your terminal.", code: `gemini mcp add --scope user --transport http open-ui ${url}` }],
    },
    {
      id: "windsurf",
      label: "Windsurf",
      steps: [
        { text: "Add this to your config file, then refresh the MCP list in Cascade.", file: "~/.codeium/windsurf/mcp_config.json", code: json({ mcpServers: { "open-ui": { serverUrl: url } } }) },
      ],
    },
    {
      id: "other",
      label: "Other",
      steps: [
        { text: "Any client that speaks Streamable HTTP takes this config. No sign-in or headers.", code: json({ mcpServers: { "open-ui": { url } } }) },
        { text: "Clients that only run local commands can bridge with mcp-remote.", code: json({ mcpServers: { "open-ui": { command: "npx", args: ["-y", "mcp-remote", url] } } }) },
      ],
    },
  ];
}

async function Setup({ searchParams }: { searchParams: PageProps<"/mcp">["searchParams"] }) {
  const [h, sp] = await Promise.all([headers(), searchParams]);
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  // Configs use the address this page was opened on, so they work wherever it's hosted.
  const url = `${proto}://${host}/api/mcp`;
  const list = agents(url);
  const current = list.find((a) => a.id === sp.agent) ?? list[0];

  return (
    <>
      <div className="mt-8 flex items-center gap-3 rounded-full bg-tile py-1.5 pr-1.5 pl-5">
        <span className="shrink-0 text-[13px] font-medium tracking-[0.02em] text-fg-2 uppercase">URL</span>
        <code className="min-w-0 flex-1 truncate font-mono text-[13.5px] tracking-normal" title={url}>
          {url}
        </code>
        <CopyButton text={url} className="btn btn-dark shrink-0" />
      </div>

      <section className="mt-14">
        <h2 className="text-[13px] font-medium tracking-[0.02em] text-fg-2 uppercase">Set Up Your Agent</h2>
        <nav aria-label="Agents" className="mt-3 flex flex-wrap gap-2">
          {list.map((a) => (
            <Link
              key={a.id}
              href={a.id === list[0].id ? "/mcp" : `/mcp?agent=${a.id}`}
              scroll={false}
              aria-current={a.id === current.id}
              className="press inline-flex h-11 items-center gap-2.5 rounded-full bg-tile pr-4.5 pl-3 text-[15.5px] text-fg-2 transition-colors duration-150 ease-(--ease-out) select-none aria-[current=true]:bg-fg aria-[current=true]:text-white [@media(hover:hover)_and_(pointer:fine)]:hover:text-fg [@media(hover:hover)_and_(pointer:fine)]:aria-[current=true]:hover:text-white"
            >
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/agents/${a.id}.svg`} alt="" width={15} height={15} className="size-[15px]" />
              </span>
              {a.label}
            </Link>
          ))}
        </nav>

        <ol className="mt-8 space-y-7">
          {current.steps.map((step, i) => (
            <li key={i} className="grid grid-cols-[28px_1fr] gap-x-3">
              <span className="mt-px grid size-6 place-items-center rounded-full bg-control text-[12.5px] font-medium text-fg-2 tabular-nums">{i + 1}</span>
              <div className="min-w-0">
                <p className="leading-[24px] text-fg">
                  {step.text}
                  {step.file && <code className="ml-1.5 font-mono text-[0.9em] tracking-normal text-fg-2">{step.file}</code>}
                </p>
                {step.code && (
                  <div className="relative mt-3">
                    <pre className="code-block pr-24">
                      <code>{step.code}</code>
                    </pre>
                    <CopyButton text={step.code} className="btn btn-ghost absolute top-2 right-2" />
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
