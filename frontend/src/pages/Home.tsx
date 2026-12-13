import { useState } from "react";
import { Link } from "react-router-dom";
import Pill from "../components/Pill";
import { CHART } from "../data/colors";
import { useData } from "../data/DataContext";
import { dec1, pct, signedPct, signedPts } from "../data/format";
import type { SegmentOutcome } from "../data/types";

const seg = (rows: SegmentOutcome[], key: string) => {
  const r = rows.find((s) => `${s.dimension}|${s.segment}` === key);
  if (!r) throw new Error(`segment ${key} missing`);
  return r;
};

function HeroArt({ segments }: { segments: SegmentOutcome[] }) {
  // Optional photo: drop a licensed image at public/images/hero.jpg. Otherwise the circle shows live data.
  const [photo, setPhoto] = useState(true);
  const bars = [
    { label: "Offline", v: seg(segments, "Delivery mode|Offline").completion_rate, c: CHART.focus },
    { label: "Online", v: seg(segments, "Delivery mode|Online").completion_rate, c: "#b9c4c4" },
    { label: "Women", v: seg(segments, "Gender|Female").completion_rate, c: CHART.focus },
    { label: "Men", v: seg(segments, "Gender|Male").completion_rate, c: "#b9c4c4" },
  ];
  return (
    <div className="hero-art" aria-hidden="true">
      <div className="circle c-main">
        {photo ? (
          <img src="/images/hero.jpg" alt="" onError={() => setPhoto(false)} />
        ) : (
          <div className="mini-chart">
            <h4>Completion rate</h4>
            {bars.map((b) => (
              <div className="mini-bar" key={b.label}>
                <span>{b.label}</span>
                <span className="track"><span className="fill" style={{ display: "block", width: `${(b.v ?? 0) * 100 / 0.7}%`, background: b.c }} /></span>
                <b>{pct(b.v)}</b>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="circle c-coral stat">
        <div><b>{pct(seg(segments, "Delivery mode|Offline").completion_rate)}</b><small>of offline participants completed</small></div>
      </div>
      <div className="circle c-amber stat">
        <div><b>{signedPts(seg(segments, "Overall|All participants").avg_knowledge_change)}</b><small>knowledge points gained</small></div>
      </div>
      <div className="circle c-dot" />
    </div>
  );
}

export default function Home() {
  const { segments, meta, dq } = useData();
  const all = seg(segments, "Overall|All participants");
  const off = seg(segments, "Delivery mode|Offline"), on = seg(segments, "Delivery mode|Online");
  const f = seg(segments, "Gender|Female"), m = seg(segments, "Gender|Male");
  const yon = seg(segments, "Mode x age band|Online / Youth (18-35)");
  const yoff = seg(segments, "Mode x age band|Offline / Youth (18-35)");
  const tests = meta.tests ? Object.values(meta.tests).reduce((a, b) => a + b, 0) : 0;
  const issueTypes = new Set(dq.map((d) => d.issue_code)).size;

  return (
    <>
      <section className="hero">
        <div className="container hero__inner">
          <div>
            <p className="eyebrow" style={{ color: "#ffd9a8" }}>AMI · Senior Analytics Engineer case study</p>
            <h1>Who completes, and who benefits?</h1>
            <p className="hero__lead">
              One trusted set of metrics for the Women &amp; Youth Enterprise Programme in Kenya and Nigeria, from raw
              attendance and survey data to a self-service dashboard and a funder-ready answer.
            </p>
            <p className="hero__want">I want to…</p>
            <div className="hero__actions">
              <Pill to="/dashboard" variant="light">Explore the programme dashboard</Pill>
              <Pill to="/findings" variant="light">Read the findings for the funder</Pill>
              <Pill to="/docs" variant="light">See how the data was built</Pill>
            </div>
            <p className="hero__note">Synthetic data · data as of {meta.as_of}</p>
          </div>
          <HeroArt segments={segments} />
        </div>
      </section>

      <div className="container">
        <div className="stats">
          <div className="stat-card"><b>{meta.participants}</b><span>participants in 6 cohorts</span></div>
          <div className="stat-card"><b>{pct(all.completion_rate)}</b><span>completed ≥75% of sessions</span></div>
          <div className="stat-card"><b>{signedPts(all.avg_knowledge_change)}</b><span>knowledge points gained</span></div>
          <div className="stat-card"><b>{signedPct(all.median_revenue_change_pct)}</b><span>median revenue change</span></div>
          <div className="stat-card"><b>{dec1(all.avg_satisfaction)}/5</b><span>participant satisfaction</span></div>
        </div>
      </div>

      <section className="section">
        <div className="container">
          <p className="eyebrow">Key findings</p>
          <h2>Outcomes are similar across groups. Completion is not.</h2>
          <p className="lead">The funder asked how completion, knowledge, revenue and satisfaction differ for women, for youth, and between online and offline delivery.</p>
          <div className="grid grid--2">
            <div className="card finding">
              <span className="icon-dot icon-dot--coral">1</span>
              <div><h3>Offline completes about 3× more</h3>
                <p>{pct(off.completion_rate)} offline vs {pct(on.completion_rate)} online. The gap holds after adjusting for country, gender, age and cohort length.</p></div>
            </div>
            <div className="card finding">
              <span className="icon-dot icon-dot--amber">2</span>
              <div><h3>Women complete and learn more</h3>
                <p>{pct(f.completion_rate)} vs {pct(m.completion_rate)} completion, and {signedPts(f.avg_knowledge_change)} vs {signedPts(m.avg_knowledge_change)} knowledge points. Revenue growth and satisfaction are the same.</p></div>
            </div>
            <div className="card finding">
              <span className="icon-dot icon-dot--teal">3</span>
              <div><h3>Youth online are most at risk</h3>
                <p>Youth match adults overall, but young people online complete {pct(yon.completion_rate)}, against {pct(yoff.completion_rate)} offline.</p></div>
            </div>
            <div className="card finding">
              <span className="icon-dot icon-dot--cyan">4</span>
              <div><h3>The old dashboards disagreed</h3>
                <p>A fixed "6 sessions" rule is a different bar for 6-, 8- and 10-session cohorts. One proportional definition fixes it.</p></div>
            </div>
          </div>
          <div style={{ marginTop: 28 }}><Pill to="/findings" variant="coral">See the full findings</Pill></div>
        </div>
      </section>

      <section className="section section--tint">
        <div className="container">
          <div className="callout">
            <div className="big">0% → n/a</div>
            <div>
              <h3>Unknown is not zero</h3>
              <p style={{ marginTop: 8 }}>
                One offline cohort (66 people) has no attendance records, yet 50 of them sent an endline survey. Both
                old dashboards reported it as 0% completion. The pipeline reports it as unknown, and logs it with {issueTypes - 1} other
                types of data issue.
              </p>
            </div>
            <Pill to="/dashboard?tab=quality" variant="coral" small>Data quality</Pill>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <p className="eyebrow">How it works</p>
          <h2>From spreadsheet to self-service, tested at every step</h2>
          <div className="steps">
            <div className="step"><h3>Raw data</h3><p>Four workbook tabs exported 1:1 as text. Nothing is cleaned at load.</p></div>
            <div className="step"><h3>Staging</h3><p>dbt types, de-duplicates and flags bad values without deleting them.</p></div>
            <div className="step"><h3>Business rules</h3><p>Sessions held, the 75% rule, and the valid baseline and endline for each person.</p></div>
            <div className="step"><h3>Marts + {tests} tests</h3><p>One row per participant and per cohort, checked on every run.</p></div>
            <div className="step"><h3>This site</h3><p>The marts are exported as JSON, and the dashboard reads them in your browser.</p></div>
          </div>
        </div>
      </section>

      <section className="section section--sand">
        <div className="container">
          <p className="eyebrow">Deliverables</p>
          <h2>Everything in the brief, in one place</h2>
          <div className="grid grid--3">
            <Link className="card card--link" to="/dashboard"><h3>Self-service dashboard</h3><p>Filter by country, cohort, delivery mode, gender and age band. Mock-up of the Metabase layer.</p><span className="go">Open →</span></Link>
            <Link className="card card--link" to="/findings"><h3>Funder findings</h3><p>Completion and outcomes by group, with caveats on data quality.</p><span className="go">Read →</span></Link>
            <Link className="card card--link" to="/docs/metric-definitions"><h3>Metric definitions</h3><p>Active, completion, response rate and change: grain, filters and edge cases.</p><span className="go">Read →</span></Link>
            <Link className="card card--link" to="/docs/datasets"><h3>Datasets and validation</h3><p>The dbt layers, {tests} tests, every data issue, and field documentation.</p><span className="go">Read →</span></Link>
            <Link className="card card--link" to="/docs/metabase-design"><h3>Metabase design</h3><p>Models, metrics, filters, saved questions and permissions for LSMs and PMs.</p><span className="go">Read →</span></Link>
            <Link className="card card--link" to="/docs/handover"><h3>Handover checklist</h3><p>How an analyst runs and maintains this, and how changes are reviewed.</p><span className="go">Read →</span></Link>
          </div>
        </div>
      </section>
    </>
  );
}
