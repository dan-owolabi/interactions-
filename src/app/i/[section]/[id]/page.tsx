import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CopyButton } from "@/components/copy-button";
import { EntryGrid } from "@/components/grid";
import { Guide } from "@/components/guide";
import { EntryActions } from "@/components/entry-actions";
import { SECTIONS, appIcon, getApp, getEntry, guideMarkdown, libraryUrl, mediaPath, repoText, repoUrl, search, type Entry } from "@/lib/catalog";

type Props = PageProps<"/i/[section]/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { section, id } = await params;
  const e = getEntry(`${section}/${id}`);
  return e ? { title: e.title, description: e.summary } : { title: "Not found" };
}

export default function EntryPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<div className="mt-8 aspect-square max-w-[480px] rounded-[var(--radius)] bg-tile" />}>
      <EntryView params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const sectionLabel = Object.fromEntries(SECTIONS.map((s) => [s.id, s.label]));

function agentPrompt(e: Entry) {
  return `Use the open-ui MCP server. Call get_interaction with key "${e.key}"${e.code ? ` and get_snippet_source with "${e.key}"` : ""}. Study how it responds to input: the trigger, what stays anchored and how it settles. Then build the same behaviour with my project's own components and design tokens. Don't copy the app's assets or branding. Test touch, keyboard and reduced motion.`;
}

/** Previous and next entry within the same app, falling back to the same section. */
function neighbours(e: Entry) {
  const app = e.appSlug ? getApp(e.appSlug) : undefined;
  const keys = app?.entries ?? [];
  const i = keys.indexOf(e.key);
  return {
    prev: i > 0 ? keys[i - 1] : undefined,
    next: i >= 0 && i < keys.length - 1 ? keys[i + 1] : undefined,
  };
}

type Tab = "overview" | "guide" | "code" | "frames";

async function EntryView({ params, searchParams }: { params: Props["params"]; searchParams: Props["searchParams"] }) {
  const { section, id } = await params;
  const e = getEntry(`${decodeURIComponent(section)}/${decodeURIComponent(id)}`);
  if (!e) notFound();

  const sp = await searchParams;
  const tabs: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview" },
    ...(e.guide ? [{ id: "guide" as const, label: "Design Guide" }] : []),
    ...(e.code ? [{ id: "code" as const, label: "SwiftUI" }] : []),
    ...(e.frames?.length ? [{ id: "frames" as const, label: "Frames" }] : []),
  ];
  const asked = typeof sp.tab === "string" ? sp.tab : undefined;
  const tab: Tab = tabs.find((t) => t.id === asked)?.id ?? "overview";

  const { prev, next } = neighbours(e);
  const related = search({ tags: e.tags.slice(0, 2), limit: 7 }).items.filter((x) => x.key !== e.key).slice(0, 6);
  const icon = appIcon(e.appSlug);
  const details = [
    ["Studio", e.studio],
    ["Built with", e.builtWith],
    ["Requires", e.requires],
    ["Type", sectionLabel[e.section]],
  ].filter(([, v]) => Boolean(v)) as [string, React.ReactNode][];
  const groups = Object.keys(e.groups).length ? Object.entries(e.groups) : e.tags.length ? [["Tags", e.tags] as [string, string[]]] : [];

  return (
    <article className="pt-6">
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-[14px] text-fg-2">
        <Link href={`/?section=${e.section}`} className="hover:text-fg">
          {sectionLabel[e.section]}
        </Link>
        {e.app && e.appSlug && (
          <>
            <span aria-hidden>/</span>
            <Link href={`/apps/${e.appSlug}`} className="truncate hover:text-fg">
              {e.app}
            </Link>
          </>
        )}
        <span className="ml-auto flex shrink-0 items-center gap-1">
          <StepLink to={prev} label="Previous from this app" glyph="←" />
          <StepLink to={next} label="Next from this app" glyph="→" />
        </span>
      </nav>

      <div className="mt-4 grid gap-10 min-[1024px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] min-[1280px]:gap-14">
        <div className="min-[1024px]:sticky min-[1024px]:top-[calc(var(--header-h)+24px)] min-[1024px]:self-start">
          <div className="tile aspect-square">
            {e.video ? (
              <video
                key={e.key}
                src={mediaPath(e.video)}
                poster={e.poster && mediaPath(e.poster)}
                muted
                loop
                playsInline
                autoPlay
                disablePictureInPicture
                disableRemotePlayback
                aria-label={e.title}
                className="poster absolute inset-0 size-full object-contain"
              />
            ) : (
              e.poster && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={mediaPath(e.poster)} alt={e.title} className="poster absolute inset-0 size-full object-contain" />
              )
            )}
          </div>
        </div>

        <div className="min-w-0 max-w-[640px]">
          <header>
            {e.app && (
              <Link href={e.appSlug ? `/apps/${e.appSlug}` : "#"} className="inline-flex items-center gap-2.5 text-[15px] text-fg-2 hover:text-fg">
                {icon ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={icon} alt="" width={28} height={28} className="size-7 shrink-0 rounded-[8px] outline outline-1 -outline-offset-1 outline-black/10" />
                ) : (
                  <span aria-hidden className="size-7 shrink-0 rounded-[8px] bg-tile" />
                )}
                <span className="font-medium text-fg">{e.app}</span>
                {e.category && <span>· {e.category}</span>}
              </Link>
            )}
            <h1 className="mt-4 text-[30px] leading-[36px] font-semibold tracking-[-0.02em] text-balance">{e.title}</h1>
            {e.summary && <p className="mt-3 text-[17px] leading-[26px] text-fg-2">{e.summary}</p>}
          </header>

          <div className="mt-6">
            <EntryActions
              entryKey={e.key}
              title={e.title}
              prompt={agentPrompt(e)}
              guideUrl={e.guide ? repoUrl(e.guide) : undefined}
              codeUrl={e.code ? repoUrl(`library/${e.code}`) : undefined}
              videoUrl={e.video ? libraryUrl(e.video) : undefined}
            />
          </div>

          {tabs.length > 1 && (
            <nav aria-label="Entry sections" className="segmented mt-10 w-fit max-w-full">
              {tabs.map((t) => (
                <Link key={t.id} href={t.id === "overview" ? `/i/${e.key}` : `/i/${e.key}?tab=${t.id}`} scroll={false} aria-current={tab === t.id} className="navlink">
                  {t.label}
                </Link>
              ))}
            </nav>
          )}

          <div className={tabs.length > 1 ? "mt-8" : "mt-10"}>
            {tab === "overview" && (
              <div className="space-y-10">
                {e.description && (
                  <section>
                    <h2 className="text-[13px] font-medium tracking-[0.02em] text-fg-2 uppercase">Behavior</h2>
                    <p className="mt-3 text-[16px] leading-[26px] text-pretty">{e.description}</p>
                  </section>
                )}

                {(e.psychology || e.impacts) && (
                  <section className="grid gap-6 sm:grid-cols-2">
                    {e.psychology && (
                      <div>
                        <h2 className="text-[13px] font-medium tracking-[0.02em] text-fg-2 uppercase">Psychology</h2>
                        <p className="mt-3 leading-[24px]">{e.psychology}</p>
                      </div>
                    )}
                    {e.impacts && (
                      <div>
                        <h2 className="text-[13px] font-medium tracking-[0.02em] text-fg-2 uppercase">Impact</h2>
                        <p className="mt-3 leading-[24px]">{e.impacts}</p>
                      </div>
                    )}
                  </section>
                )}

                {details.length > 0 && (
                  <section>
                    <h2 className="text-[13px] font-medium tracking-[0.02em] text-fg-2 uppercase">Details</h2>
                    <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
                      {details.map(([k, v]) => (
                        <div key={k} className="min-w-0">
                          <dt className="text-[14px] text-fg-2">{k}</dt>
                          <dd className="mt-1 break-words">{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                )}

                {groups.length > 0 && (
                  <section>
                    <h2 className="text-[13px] font-medium tracking-[0.02em] text-fg-2 uppercase">Tags</h2>
                    <div className="mt-3 space-y-3">
                      {groups.map(([group, tags]) => (
                        <div key={group} className="flex items-start gap-4">
                          <span className="w-20 shrink-0 pt-[5px] text-[14px] text-fg-2">{group}</span>
                          <span className="flex min-w-0 flex-wrap gap-1.5">
                            {tags.map((t) => (
                              <Link key={t} href={`/?tag=${encodeURIComponent(t)}`} className="tag h-[30px]! px-3! text-[14px]!">
                                {t}
                              </Link>
                            ))}
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}

            {tab === "guide" && e.guide && (
              <Suspense fallback={<div className="h-48 rounded-[var(--radius)] bg-tile" />}>
                <GuideBlock rel={e.guide} />
              </Suspense>
            )}

            {tab === "code" && e.code && (
              <Suspense fallback={<div className="h-64 rounded-[var(--radius)] bg-tile" />}>
                <Source file={e.code} />
              </Suspense>
            )}

            {tab === "frames" && e.frames && (
              <ol className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {e.frames.map((f, i) => (
                  <li key={f}>
                    <a href={mediaPath(f)} target="_blank" rel="noreferrer" className="tile block">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={mediaPath(f)} alt={`Frame ${i + 1}`} loading="lazy" className="poster w-full" />
                    </a>
                    <p className="mt-2 text-[14px] text-fg-2 tabular">Frame {i + 1}</p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-24 border-t border-line pt-10">
          <h2 className="mb-6 text-[20px] font-semibold tracking-[-0.01em]">More Like This</h2>
          <EntryGrid entries={related} />
        </section>
      )}
    </article>
  );
}

function StepLink({ to, label, glyph }: { to?: string; label: string; glyph: string }) {
  return to ? (
    <Link href={`/i/${to}`} className="btn btn-ghost w-[42px] px-0" aria-label={label}>
      {glyph}
    </Link>
  ) : (
    <span className="btn btn-ghost w-[42px] px-0" aria-disabled="true" aria-hidden>
      {glyph}
    </span>
  );
}

async function Source({ file }: { file: string }) {
  const code = await repoText(`library/${file}`);
  if (!code) return <p className="text-fg-2">The SwiftUI source could not be loaded. Refresh to try again.</p>;
  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-[14px] text-fg-2">{file.split("/").pop()}</p>
        <CopyButton text={code} label="Copy Code" className="btn" />
      </div>
      <pre className="code-block max-h-[640px] overflow-y-auto">
        <code>{code}</code>
      </pre>
    </section>
  );
}

async function GuideBlock({ rel }: { rel: string }) {
  const md = await guideMarkdown(rel);
  if (!md) return <p className="text-fg-2">The guide could not be loaded. Refresh to try again.</p>;
  return <Guide markdown={md} />;
}
