import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Link, NavLink, Navigate, useParams } from "react-router-dom";
import remarkGfm from "remark-gfm";
import { REPO_URL } from "../components/Footer";

export const DOCS = [
  { slug: "metric-definitions", file: "01_metric_definitions.md", title: "Metric definitions" },
  { slug: "datasets", file: "02_datasets.md", title: "Datasets & validation" },
  { slug: "metabase-design", file: "03_metabase_self_service.md", title: "Metabase design" },
  { slug: "handover", file: "05_handover_checklist.md", title: "Handover checklist" },
];

/** Docs are authored in /docs (repo) and published to /content by the backend exporter.
 *  Repo-relative links are rewritten to GitHub or to in-app routes. */
function resolveLink(href = ""): { to: string; internal: boolean } {
  if (/^(https?:|mailto:|#)/.test(href)) return { to: href, internal: false };
  const doc = DOCS.find((d) => href.endsWith(d.file));
  if (doc) return { to: `/docs/${doc.slug}`, internal: true };
  if (href.endsWith("Dashboard.tsx")) return { to: "/dashboard", internal: true };
  const path = href.replace(/^(\.\.\/)+/, "").replace(/^\.\//, "").replace(/^images\b/, "docs/images");
  const repoPath = /^(models|tests|analyses|macros|scripts|seeds|outputs|dbt_project\.yml)/.test(path) ? `backend/${path}` : path;
  return { to: `${REPO_URL}/blob/main/${repoPath}`, internal: false };
}

export default function Docs() {
  const { slug } = useParams();
  const doc = DOCS.find((d) => d.slug === slug);
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!doc) return;
    setText(null); setError(null);
    fetch(`/content/${doc.file}`, { cache: "no-cache" })
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then(setText)
      .catch((e: Error) => setError(e.message));
  }, [doc]);

  if (!slug) return <Navigate to={`/docs/${DOCS[0].slug}`} replace />;
  if (!doc) return <Navigate to="/docs" replace />;

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <h1>Documentation</h1>
          <p>The written deliverables: definitions, datasets, the self-service design and the handover. Authored as Markdown in the repository and rendered here.</p>
        </div>
      </section>
      <div className="container docs">
        <nav className="docs__nav" aria-label="Documents">
          {DOCS.map((d) => <NavLink key={d.slug} to={`/docs/${d.slug}`}>{d.title}</NavLink>)}
        </nav>
        <article className="prose">
          {error && <p role="alert">Could not load this document ({error}).</p>}
          {!text && !error && <div className="state" role="status"><div><div className="spinner" />Loading…</div></div>}
          {text && (
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                a: ({ href, children }) => {
                  const { to, internal } = resolveLink(href);
                  return internal ? <Link to={to}>{children}</Link> : <a href={to} target="_blank" rel="noreferrer">{children}</a>;
                },
                table: ({ children }) => <div className="prose-table"><table>{children}</table></div>,
              }}
            >
              {text}
            </ReactMarkdown>
          )}
        </article>
      </div>
    </>
  );
}
