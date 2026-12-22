import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const SKIP = new Set(["behavior", "interaction anatomy"]);

/** Keeps the guide's own sections, minus the header and anything the page already shows. */
function trim(md: string) {
  const start = md.indexOf("\n## ");
  const body = start === -1 ? md : md.slice(start + 1);
  return body
    .split(/\n(?=## )/)
    .filter((part) => !SKIP.has(part.slice(3).split("\n")[0].trim().toLowerCase()))
    .join("\n")
    .replace(/<[^>]+>/g, "");
}

export function Guide({ markdown }: { markdown: string }) {
  return (
    <div className="prose-guide">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          table: (props) => (
            <div className="table-wrap">
              <table {...props} />
            </div>
          ),
          a: ({ href, children }) => (
            <a href={href} target={href?.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {trim(markdown)}
      </ReactMarkdown>
    </div>
  );
}
