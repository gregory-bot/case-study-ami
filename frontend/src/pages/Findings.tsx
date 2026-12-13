import { Bar, BarChart, LabelList, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import CompareBars, { type CompareRow } from "../components/CompareBars";
import Pill from "../components/Pill";
import { CHART } from "../data/colors";
import { useData } from "../data/DataContext";
import { dec1, dec2, pct, signedPct, signedPts } from "../data/format";
import type { SegmentOutcome } from "../data/types";

type Metric = "completion_rate" | "avg_knowledge_change" | "median_revenue_change_pct" | "avg_satisfaction";
type NKey = "completion_base_n" | "paired_knowledge_n" | "paired_revenue_n" | "satisfaction_n";

export default function Findings() {
  const { segments, reconciliation, cohorts, meta } = useData();
  const s = (k: string) => segments.find((x) => `${x.dimension}|${x.segment}` === k) as SegmentOutcome;
  const pairs: [string, string, string, string][] = [
    ["Women", "Gender|Female", "Men", "Gender|Male"],
    ["Youth 18-35", "Age band|Youth (18-35)", "Adults 36+", "Age band|Adult (36+)"],
    ["Offline", "Delivery mode|Offline", "Online", "Delivery mode|Online"],
  ];
  const rowsFor = (metric: Metric, n: NKey, extra?: CompareRow): CompareRow[] => [
    ...pairs.flatMap(([a, ka, b, kb]) => [
      { name: a, value: s(ka)[metric], n: s(ka)[n], focus: true },
      { name: b, value: s(kb)[metric], n: s(kb)[n], focus: false },
    ]),
    ...(extra ? [extra] : []),
  ];
  const all = s("Overall|All participants");
  const yon = s("Mode x age band|Online / Youth (18-35)");
  const recon = reconciliation.map((r) => ({
    name: `${r.cohort_code.replace("-WYE", "")} (${r.sessions_scheduled})`,
    A: r.a_completion_rate, B: r.b_completion_rate, Proposed: r.proposed_completion_rate ?? 0,
    missing: r.proposed_completion_rate == null,
  }));
  const bias = cohorts.filter((c) => c.endline_response_rate_completers != null).map((c) => ({
    name: c.cohort_code.replace("-WYE", ""), Completers: c.endline_response_rate_completers, "Non-completers": c.endline_response_rate_non_completers,
  }));
  const axis = { tickLine: false, axisLine: false, tick: { fontSize: 11, fill: CHART.muted } } as const;

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <h1>Findings for the funder</h1>
          <p>How do completion and outcomes (knowledge gain, business revenue and satisfaction) differ for women and for youth, and between online and offline delivery?</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 20 }}>
            <Pill to="/files/funder_summary.pdf" variant="coral" small download>Download one-page summary (PDF)</Pill>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 40 }}>
        <div className="container">
          <h2>In short</h2>
          <p className="lead">Participants who answered both surveys gained knowledge, grew revenue and were satisfied, and these outcomes are similar across groups. The big difference is <b>who completes</b>.</p>
          <div className="kpi-row">
            <div className="tile"><div className="label">Completed</div><div className="value">{pct(all.completion_rate)}</div><div className="foot">n = {all.completion_base_n}</div></div>
            <div className="tile"><div className="label">Knowledge gain</div><div className="value">{signedPts(all.avg_knowledge_change)}</div><div className="foot">points · n = {all.paired_knowledge_n}</div></div>
            <div className="tile"><div className="label">Revenue change</div><div className="value">{signedPct(all.median_revenue_change_pct)}</div><div className="foot">median · n = {all.paired_revenue_n}</div></div>
            <div className="tile"><div className="label">Satisfaction</div><div className="value">{dec1(all.avg_satisfaction)}/5</div><div className="foot">n = {all.satisfaction_n}</div></div>
          </div>

          <div className="legend" style={{ marginTop: 32 }}>
            <span><i style={{ background: CHART.focus }} />Women / youth / offline</span>
            <span><i style={{ background: CHART.base }} />Comparison group</span>
            <span><i style={{ background: CHART.highlight }} />Youth online</span>
          </div>
          <div className="panels-2">
            <div className="panel"><h2>Completion rate</h2><p className="sub">Attended ≥75% of scheduled sessions. Excludes the cohort with no attendance data.</p>
              <CompareBars rows={rowsFor("completion_rate", "completion_base_n", { name: "Youth online", value: yon.completion_rate, n: yon.completion_base_n, focus: false, highlight: true })} format={pct} max={0.9} /></div>
            <div className="panel"><h2>Knowledge gain (points)</h2><p className="sub">Endline minus baseline score, people with both.</p>
              <CompareBars rows={rowsFor("avg_knowledge_change", "paired_knowledge_n")} format={signedPts} /></div>
            <div className="panel"><h2>Median revenue change</h2><p className="sub">Each person's own % change, in local currency (KES or NGN).</p>
              <CompareBars rows={rowsFor("median_revenue_change_pct", "paired_revenue_n")} format={signedPct} /></div>
            <div className="panel"><h2>Satisfaction (1–5)</h2><p className="sub">Endline survey.</p>
              <CompareBars rows={rowsFor("avg_satisfaction", "satisfaction_n")} format={dec2} max={5.5} /></div>
          </div>

          <div className="grid grid--3">
            <div className="card"><h3>Delivery mode matters most</h3><p style={{ marginTop: 8 }}>Offline participants complete about three times as often. The gap survives adjusting for country, gender, age and cohort length (odds ×8.5). They also gain a little more knowledge and revenue.</p></div>
            <div className="card"><h3>Women complete and learn more</h3><p style={{ marginTop: 8 }}>Women complete more often and gain more knowledge. Revenue growth and satisfaction are no different from men's.</p></div>
            <div className="card"><h3>Youth: watch online delivery</h3><p style={{ marginTop: 8 }}>Youth match adults on every measure overall, but young people online have the lowest completion of any group.</p></div>
          </div>
        </div>
      </section>

      <section className="section section--tint">
        <div className="container">
          <h2>Why the two old dashboards disagreed</h2>
          <p className="lead">Dashboard A's fixed "≥6 sessions" is 100% of a 6-session cohort but 60% of a 10-session one. Both A and B report the cohort without attendance data as 0%. The proposed definition is ≥75% of <i>scheduled</i> sessions, with unknown reported as unknown.</p>
          <div className="panel">
            <div className="chart-box" style={{ height: 320 }}>
              <ResponsiveContainer>
                <BarChart data={recon} margin={{ top: 20, right: 8, left: 8, bottom: 0 }} barCategoryGap="18%">
                  <XAxis dataKey="name" {...axis} interval={0} height={40} />
                  <YAxis hide domain={[0, 0.85]} />
                  <Tooltip formatter={(v: number, k: string, i) => [k === "Proposed" && i.payload.missing ? "unknown" : pct(v), k]} contentStyle={{ borderRadius: 10, fontSize: 13 }} />
                  <Legend wrapperStyle={{ fontSize: 13 }} />
                  <Bar dataKey="A" name="Dashboard A (≥6 sessions)" fill={CHART.amber} radius={[4, 4, 0, 0]} isAnimationActive={false}><LabelList dataKey="A" position="top" formatter={pct} style={{ fontSize: 10, fill: CHART.ink }} /></Bar>
                  <Bar dataKey="B" name="Dashboard B (≥75%, raw)" fill={CHART.base} radius={[4, 4, 0, 0]} isAnimationActive={false}><LabelList dataKey="B" position="top" formatter={pct} style={{ fontSize: 10, fill: CHART.ink }} /></Bar>
                  <Bar dataKey="Proposed" name="Proposed" fill={CHART.focus} radius={[4, 4, 0, 0]} isAnimationActive={false}>
                    <LabelList dataKey="Proposed" position="top" content={({ x, y, width, index }) => (
                      <text x={Number(x) + Number(width) / 2} y={Number(y) - 4} textAnchor="middle" fontSize={10} fill={CHART.ink}>{recon[index as number].missing ? "n/a" : pct(recon[index as number].Proposed)}</text>
                    )} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="panels-2">
            <div className="panel">
              <h2>How far to trust these numbers</h2>
              <ul className="caveats">
                <li><b>One offline cohort has no attendance records</b> (Nigeria, 66 people). Offline completion rests on two cohorts.</li>
                <li><b>Attendance is recorded differently:</b> automatically by Zoom online, and on partner forms offline. Part of the gap may be measurement.</li>
                <li><b>Only six cohorts.</b> Mode is mixed up with facilitator, partner and timing.</li>
                <li><b>Two in three answered the endline,</b> and completers answered far more often (chart), so average gains are probably an upper bound.</li>
                <li><b>Revenue is self-reported and not inflation-adjusted,</b> with no comparison group: these are changes, not proven impact.</li>
              </ul>
            </div>
            <div className="panel">
              <h2>Endline response: completers vs non-completers</h2>
              <p className="sub">Completers answer far more often, so outcomes lean towards the most engaged.</p>
              <div className="chart-box" style={{ height: 250 }}>
                <ResponsiveContainer>
                  <BarChart data={bias} margin={{ top: 18, right: 4, left: 4, bottom: 0 }}>
                    <XAxis dataKey="name" {...axis} interval={0} />
                    <YAxis hide domain={[0, 1]} />
                    <Tooltip formatter={(v: number) => pct(v)} contentStyle={{ borderRadius: 10, fontSize: 13 }} />
                    <Legend wrapperStyle={{ fontSize: 13 }} />
                    <Bar dataKey="Completers" fill={CHART.focus} radius={[4, 4, 0, 0]} isAnimationActive={false}><LabelList dataKey="Completers" position="top" formatter={pct} style={{ fontSize: 10, fill: CHART.ink }} /></Bar>
                    <Bar dataKey="Non-completers" fill={CHART.base} radius={[4, 4, 0, 0]} isAnimationActive={false}><LabelList dataKey="Non-completers" position="top" formatter={pct} style={{ fontSize: 10, fill: CHART.ink }} /></Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
          <div className="panel">
            <h2>What we recommend</h2>
            <ol className="caveats">
              <li>Recover the missing attendance forms and spot-check offline attendance against facilitator records.</li>
              <li>Pilot offline or blended delivery for youth cohorts.</li>
              <li>Keep online cohorts to 6–8 sessions, with catch-up sessions.</li>
              <li>Have LSMs act weekly on the "not active in the last two sessions" list.</li>
              <li>Add a comparison group or follow-up survey to measure impact.</li>
            </ol>
          </div>
          <p className="sub" style={{ marginTop: 16, color: "var(--muted)", fontSize: 13 }}>Data as of {meta.as_of}. Synthetic case-study data.</p>
        </div>
      </section>
    </>
  );
}
