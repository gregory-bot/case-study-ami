import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import CompareBars, { type CompareRow } from "../components/CompareBars";
import { CHART } from "../data/colors";
import { useData } from "../data/DataContext";
import { dec2, pct, signedPct, signedPts } from "../data/format";
import { applyFilters, FILTERS, metrics, type FilterKey, type Filters, type Metrics } from "../data/metrics";
import type { DqIssue, Participant } from "../data/types";

const TABS = [
  { id: "overview", label: "Cohort overview" },
  { id: "groups", label: "Women, youth & mode" },
  { id: "participants", label: "Participant follow-up" },
  { id: "quality", label: "Data quality" },
] as const;
type TabId = (typeof TABS)[number]["id"];

/* ------------------------------------------------------------------ filters */
function FilterBar({ rows, filters, setFilter, reset }: {
  rows: Participant[]; filters: Filters; setFilter: (k: FilterKey, v: string) => void; reset: () => void;
}) {
  const [open, setOpen] = useState(false);
  const active = Object.values(filters).filter(Boolean).length;
  return (
    <div className="filters">
      <button className="filters__toggle" aria-expanded={open} aria-controls="filter-body" onClick={() => setOpen(!open)}>
        <span>Filters{active ? ` (${active})` : ""}</span><span aria-hidden="true">{open ? "▲" : "▼"}</span>
      </button>
      <div className="filters__body" id="filter-body" hidden={!open}>
        {FILTERS.map(({ key, label }) => {
          const values = [...new Set(rows.map((r) => String(r[key])))].sort();
          return (
            <label key={key}>{label}
              <select value={filters[key] ?? ""} onChange={(e) => setFilter(key, e.target.value)}>
                <option value="">All</option>
                {values.map((v) => <option key={v}>{v}</option>)}
              </select>
            </label>
          );
        })}
        <button className="reset" onClick={reset} disabled={!active}>Reset</button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ overview */
function Tiles({ m }: { m: Metrics }) {
  const t: [string, string, string][] = [
    ["Enrolled", String(m.enrolled), `${m.attendanceBase} with attendance data`],
    ["Started", pct(m.started), "attended ≥1 session"],
    ["Active", pct(m.active), "attended 1 of last 2"],
    ["Completed", pct(m.completed), "≥75% of scheduled"],
    ["Endline response", pct(m.endlineRate), `baseline ${pct(m.baselineRate)}`],
    ["Knowledge gain", `${signedPts(m.knowledgeGain)} pts`, `n = ${m.knowledgeN} paired`],
    ["Revenue change", signedPct(m.revenueChange), `median · n = ${m.revenueN}`],
    ["Satisfaction", dec2(m.satisfaction), `${pct(m.satisfied)} rate 4–5`],
  ];
  return (
    <div className="tiles">
      {t.map(([l, v, f]) => <div className="tile" key={l}><div className="label">{l}</div><div className="value">{v}</div><div className="foot">{f}</div></div>)}
    </div>
  );
}

function byCohort(rows: Participant[]) {
  const g = new Map<string, Participant[]>();
  rows.forEach((r) => g.set(r.cohort_code, [...(g.get(r.cohort_code) ?? []), r]));
  return [...g.entries()].sort(([a], [b]) => a.localeCompare(b));
}

function Overview({ rows }: { rows: Participant[] }) {
  const cohorts = byCohort(rows).map(([code, r]) => ({ code, mode: r[0].delivery_mode, sessions: r[0].sessions_scheduled, m: metrics(r) }));
  const na = (s: string) => (s === "n/a" ? "na" : undefined);
  const chart = cohorts.map((c) => ({ name: c.code, value: c.m.completed, plot: c.m.completed ?? 0, label: pct(c.m.completed), offline: c.mode === "Offline" }));
  return (
    <>
      <Tiles m={metrics(rows)} />
      <div className="panels-2">
        <div className="panel">
          <h2>Attendance funnel by cohort</h2>
          <p className="sub">Share of enrolled. <b>n/a</b> = no attendance data received (unknown, not 0%).</p>
          <div className="table-wrap"><table>
            <thead><tr><th>Cohort</th><th>Mode</th><th>Enrolled</th><th>Started</th><th>Active</th><th>Completed</th><th>Endline</th></tr></thead>
            <tbody>{cohorts.map((c) => (
              <tr key={c.code}><td>{c.code}</td><td>{c.mode}</td><td>{c.m.enrolled}</td>
                {[pct(c.m.started), pct(c.m.active), pct(c.m.completed), pct(c.m.endlineRate)].map((v, i) => <td key={i} className={na(v)}>{v}</td>)}
              </tr>))}</tbody>
          </table></div>
        </div>
        <div className="panel">
          <h2>Completion by cohort</h2>
          <p className="sub">Teal = offline, grey = online. Cohorts with no attendance data are shown as n/a.</p>
          <div className="chart-box" style={{ height: 250 }}>
            <ResponsiveContainer>
              <BarChart data={chart} layout="vertical" margin={{ top: 0, right: 48, left: 4, bottom: 0 }}>
                <XAxis type="number" hide domain={[0, 1]} />
                <YAxis type="category" dataKey="name" width={112} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: CHART.muted }} />
                <Tooltip formatter={(_v, _n, i) => [pct(i.payload.value), "Completion"]} contentStyle={{ borderRadius: 10, fontSize: 13 }} />
                <Bar dataKey="plot" radius={[0, 6, 6, 0]} isAnimationActive={false}>
                  {chart.map((d) => <Cell key={d.name} fill={d.offline ? CHART.focus : CHART.base} />)}
                  <LabelList dataKey="label" position="right" style={{ fontSize: 12, fontWeight: 600, fill: CHART.ink }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      <div className="panel">
        <h2>Outcomes by cohort</h2>
        <p className="sub">Paired respondents only (valid baseline and endline). Revenue change is each person's own % change, in local currency.</p>
        <div className="table-wrap"><table>
          <thead><tr><th>Cohort</th><th>Knowledge gain</th><th>Revenue change</th><th>Satisfaction</th><th>Paired n</th></tr></thead>
          <tbody>{cohorts.map((c) => (
            <tr key={c.code}><td>{c.code}</td><td>{signedPts(c.m.knowledgeGain)}</td><td>{signedPct(c.m.revenueChange)}</td><td>{dec2(c.m.satisfaction)}</td><td>{c.m.knowledgeN}</td></tr>
          ))}</tbody>
        </table></div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ groups */
function Groups({ rows }: { rows: Participant[] }) {
  const pairs: [string, (p: Participant) => boolean, string][] = [
    ["Women", (p) => p.gender === "Female", "Men"],
    ["Youth 18-35", (p) => p.is_youth, "Adults 36+"],
    ["Offline", (p) => p.delivery_mode === "Offline", "Online"],
  ];
  const panels: { key: keyof Metrics; title: string; fmt: (v: number | null) => string; n: keyof Metrics; max?: number }[] = [
    { key: "completed", title: "Completion rate", fmt: pct, n: "attendanceBase", max: 0.9 },
    { key: "knowledgeGain", title: "Knowledge gain (points)", fmt: signedPts, n: "knowledgeN" },
    { key: "revenueChange", title: "Median revenue change", fmt: signedPct, n: "revenueN" },
    { key: "satisfaction", title: "Satisfaction (1–5)", fmt: dec2, n: "satisfactionN", max: 5.5 },
  ];
  return (
    <>
      <div className="legend"><span><i style={{ background: CHART.focus }} />Focus group</span><span><i style={{ background: CHART.base }} />Comparison group</span></div>
      <div className="panels-2">
        {panels.map((pn) => {
          const data: CompareRow[] = pairs.flatMap(([a, fn, b]) => {
            const ma = metrics(rows.filter(fn)), mb = metrics(rows.filter((p) => !fn(p)));
            return [
              { name: a, value: ma[pn.key] as number | null, n: ma[pn.n] as number, focus: true },
              { name: b, value: mb[pn.key] as number | null, n: mb[pn.n] as number, focus: false },
            ];
          });
          return (
            <div className="panel" key={pn.key}>
              <h2>{pn.title}</h2>
              <p className="sub">Responds to the filters. Hover or tap a bar for its base n.</p>
              <CompareBars rows={data} format={pn.fmt} max={pn.max} />
            </div>
          );
        })}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ participants */
const PAGE = 25;
function toCsv(rows: Participant[]) {
  const cols: (keyof Participant)[] = ["participant_id", "cohort_code", "country", "delivery_mode", "gender", "age", "sessions_attended", "sessions_scheduled", "is_active", "is_completed", "has_valid_endline", "dq_flags"];
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
}

function Participants({ rows }: { rows: Participant[] }) {
  const [q, setQ] = useState("");
  const [onlyRisk, setOnlyRisk] = useState(false);
  const [page, setPage] = useState(0);
  const list = useMemo(() => rows
    .filter((p) => !q || p.participant_id.toLowerCase().includes(q.toLowerCase()))
    .filter((p) => !onlyRisk || p.is_active === false || !p.has_valid_endline)
    .sort((a, b) => Number(a.is_active ?? 2) - Number(b.is_active ?? 2) || a.participant_id.localeCompare(b.participant_id)), [rows, q, onlyRisk]);
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const shown = list.slice(page * PAGE, page * PAGE + PAGE);
  const yn = (v: boolean | null) => (v == null ? <span className="na">n/a</span> : v ? "Yes" : "No");
  const download = () => {
    const url = URL.createObjectURL(new Blob([toCsv(list)], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: "wye_participants.csv" }).click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="panel">
      <h2>Participant follow-up list</h2>
      <p className="sub">For LSMs: who has stopped attending, and who has no valid endline. Sorted with not-active first.</p>
      <div className="toolbar">
        <input type="search" placeholder="Search participant ID…" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} aria-label="Search participant ID" />
        <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 14 }}>
          <input type="checkbox" checked={onlyRisk} onChange={(e) => { setOnlyRisk(e.target.checked); setPage(0); }} /> Needs follow-up only
        </label>
        <button className="btn-ghost" onClick={download}>Export CSV ({list.length})</button>
      </div>
      <div className="table-wrap"><table>
        <thead><tr><th>Participant</th><th>Cohort</th><th>Gender</th><th>Age</th><th>Sessions</th><th>Active</th><th>Completed</th><th>Endline</th><th className="left">Data flags</th></tr></thead>
        <tbody>{shown.map((p) => (
          <tr key={p.participant_id}>
            <td>{p.participant_id}</td><td>{p.cohort_code}</td><td>{p.gender}</td><td>{p.age}</td>
            <td className={p.sessions_attended == null ? "na" : undefined}>{p.sessions_attended == null ? "n/a" : `${p.sessions_attended} / ${p.sessions_scheduled}`}</td>
            <td>{yn(p.is_active)}</td><td>{yn(p.is_completed)}</td><td>{p.has_valid_endline ? "Yes" : "No"}</td>
            <td className="left" style={{ color: "var(--muted)" }}>{p.dq_flags.replaceAll("_", " ")}</td>
          </tr>))}</tbody>
      </table></div>
      <div className="pager">
        <span>{list.length ? `${page * PAGE + 1}–${Math.min(list.length, (page + 1) * PAGE)} of ${list.length}` : "No matches"}</span>
        <button className="btn-ghost" disabled={page === 0} onClick={() => setPage(page - 1)}>Prev</button>
        <button className="btn-ghost" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ data quality */
function Quality({ rows, dq }: { rows: Participant[]; dq: DqIssue[] }) {
  const ids = new Set(rows.map((r) => r.participant_id));
  const cohorts = new Set(rows.map((r) => r.cohort_code));
  const issues = dq.filter((d) => (d.participant_id ? ids.has(d.participant_id) : !d.cohort_code || cohorts.has(d.cohort_code)));
  const groups = [...issues.reduce((m, d) => m.set(d.issue_code, [...(m.get(d.issue_code) ?? []), d]), new Map<string, DqIssue[]>())]
    .sort((a, b) => ["high", "medium", "low"].indexOf(a[1][0].severity) - ["high", "medium", "low"].indexOf(b[1][0].severity) || b[1].length - a[1].length);
  return (
    <>
      <div className="panel">
        <h2>Data-quality issues</h2>
        <p className="sub">Every issue is handled in code and logged in <code>marts.dq_issues</code>. Nothing is silently dropped or fixed by hand.</p>
        <div className="table-wrap"><table>
          <thead><tr><th>Issue</th><th className="left">Severity</th><th>Rows</th><th className="left">How it is handled</th></tr></thead>
          <tbody>{groups.map(([code, list]) => (
            <tr key={code}><td>{code.replaceAll("_", " ")}</td><td className="left"><span className={`sev sev--${list[0].severity}`}>{list[0].severity}</span></td><td>{list.length}</td><td className="left wrap">{list[0].handling}</td></tr>
          ))}</tbody>
        </table></div>
      </div>
      <div className="panel">
        <h2>Issue detail</h2>
        <p className="sub">{issues.length} records, filtered to the current selection.</p>
        <div className="table-wrap" style={{ maxHeight: 420 }}><table>
          <thead><tr><th>Issue</th><th className="left">Record</th><th className="left">Participant</th><th className="left">Detail</th></tr></thead>
          <tbody>{issues.map((d, i) => (
            <tr key={i}><td>{d.issue_code.replaceAll("_", " ")}</td><td className="left">{d.record_id}</td><td className="left">{d.participant_id}</td><td className="left wrap">{d.detail}</td></tr>
          ))}</tbody>
        </table></div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ page */
export default function Dashboard() {
  const { participants, dq, meta } = useData();
  const [params, setParams] = useSearchParams();
  const tab = (TABS.some((t) => t.id === params.get("tab")) ? params.get("tab") : "overview") as TabId;
  const filters: Filters = Object.fromEntries(FILTERS.map(({ key }) => [key, params.get(key) ?? ""]).filter(([, v]) => v));
  const rows = useMemo(() => applyFilters(participants, filters), [participants, params]); // eslint-disable-line react-hooks/exhaustive-deps

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };

  const tabsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // On narrow screens the tab strip scrolls: keep the active tab visible.
    const strip = tabsRef.current;
    const active = strip?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (strip && active) strip.scrollLeft = active.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2;
  }, [tab]);
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <h1>Programme dashboard</h1>
          <p>Self-service view for Learning Solutions Managers and Programme Managers: a mock-up of the Metabase layer, built on the same dbt marts. The definitions live in dbt; this page only counts.</p>
          <p className="meta">Data as of {meta.as_of} · {meta.participants} participants · synthetic data · filters are kept in the URL, so views can be shared</p>
        </div>
      </section>
      <div className="container dash">
        <div className="tabs" role="tablist" aria-label="Dashboard views" ref={tabsRef}>
          {TABS.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => update({ tab: t.id === "overview" ? null : t.id })}>{t.label}</button>
          ))}
        </div>
        <FilterBar rows={participants} filters={filters} setFilter={(k, v) => update({ [k]: v || null })} reset={() => update(Object.fromEntries(FILTERS.map(({ key }) => [key, null])))} />
        {Object.keys(filters).length > 0 && (
          <div className="chips" aria-label="Active filters">{Object.entries(filters).map(([k, v]) => <span className="chip" key={k}>{v}</span>)}<span className="chip" style={{ background: "var(--coral)" }}>{rows.length} participants</span></div>
        )}
        <div role="tabpanel">
          {rows.length === 0 ? <div className="panel"><p>No participants match these filters.</p></div>
            : tab === "overview" ? <Overview rows={rows} />
            : tab === "groups" ? <Groups rows={rows} />
            : tab === "participants" ? <Participants rows={rows} />
            : <Quality rows={rows} dq={dq} />}
        </div>
      </div>
    </>
  );
}
