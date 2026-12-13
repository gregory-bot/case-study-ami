// Builds deck/AMI_WYE_Case_Study.pptx (8 slides). Figures come from backend/outputs/deck_data.json,
// which scripts/export_deck_data.py writes from the dbt marts. Run: npm run build
const path = require("path");
const fs = require("fs");
const pptxgen = require("pptxgenjs");

const ROOT = path.resolve(__dirname, "..");
const D = JSON.parse(fs.readFileSync(path.join(ROOT, "backend/outputs/deck_data.json"), "utf8"));
const OUT = path.join(__dirname, "AMI_WYE_Case_Study.pptx");
const PRESENTER = process.env.PRESENTER || "Gregory";

const THEME = {
  name: "AMI WYE",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1B1F23", lt1: "FFFFFF", dk2: "0B4F4A", lt2: "EEF4F3",
    accent1: "00897B", accent2: "E07A2F", accent3: "9AA5AE",
    accent4: "2B6CB0", accent5: "B42318", accent6: "5F6B76",
    hlink: "00897B", folHlink: "5F6B76",
  },
};
const HEX = THEME.colors;

// height that preserves a PNG's aspect ratio at width w (reads the IHDR header)
const pngH = (file, w) => { const b = fs.readFileSync(file); return w * b.readUInt32BE(20) / b.readUInt32BE(16); };
const CHART = f => path.join(ROOT, "backend/outputs/charts", f);

const pct = v => (v == null ? "n/a" : Math.round(v * 100) + "%");
const seg = k => D.segments[k];

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5
pres.title = "AMI WYE Programme: Senior Analytics Engineer case study";
pres.author = PRESENTER;
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;

// ---------- layouts ----------
pres.defineSlideMaster({
  title: "TITLE_DARK",
  background: { color: HEX.dk2 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.7, y: 1.5, w: 11.9, h: 1.7, fontSize: 40, bold: true, color: C.background1, valign: "bottom", align: "left", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.7, y: 3.35, w: 11.9, h: 0.9, fontSize: 18, color: C.background2, valign: "top", margin: 0 }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: HEX.lt1 },
  margin: [0.5, 0.6, 0.6, 0.6],
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.35, w: 12.1, h: 0.95, fontSize: 28, bold: true, color: C.text2, valign: "middle", align: "left", margin: 0 }, text: "" } },
    { text: { text: "AMI · WYE Programme case study · synthetic data", options: { x: 0.6, y: 7.05, w: 8, h: 0.3, fontSize: 10, color: C.accent6, margin: 0 } } },
  ],
  slideNumber: { x: 12.2, y: 7.05, w: 0.5, h: 0.3, fontSize: 10, color: HEX.accent6, align: "right" },
});

const addCard = (slide, { x, y, w, h, fill = C.background2, name }) =>
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: fill }, line: { type: "none" }, rectRadius: 0.08, objectName: name });

const numberBadge = (slide, n, x, y, fill = C.accent1) => {
  slide.addShape(pres.shapes.OVAL, { x, y, w: 0.42, h: 0.42, fill: { color: fill }, line: { type: "none" }, objectName: `badge ${n}` });
  slide.addText(String(n), { x, y, w: 0.42, h: 0.42, fontSize: 14, bold: true, color: C.background1, align: "center", valign: "middle", margin: 0, isTextBox: true });
};

// ---------- 1. Title ----------
pres.addSection({ title: "Opening" });
let s = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: "Opening" });
s.addText("One version of the truth for the WYE Programme", { placeholder: "title" });
s.addText("Metric definitions, tested datasets, Metabase self-service and the funder answer\n" + `${PRESENTER} · Senior Analytics Engineer case study · December 2026`, { placeholder: "body" });
const stats = [
  [String(D.participants), "participants across 6 cohorts"],
  ["9", "data-quality issues found and handled in code"],
  [String(D.tests.pass + D.tests.warn), "automated tests, 0 failing"],
  ["1", "set of definitions for every dashboard"],
];
stats.forEach(([big, small], i) => {
  const x = 0.7 + i * 3.0;
  s.addText(big, { x, y: 4.9, w: 2.8, h: 0.9, fontSize: 44, bold: true, color: C.background1, fontFace: THEME.headFontFace, margin: 0, isTextBox: true });
  s.addText(small, { x, y: 5.8, w: 2.6, h: 0.7, fontSize: 14, color: C.background2, margin: 0, valign: "top", isTextBox: true });
});
s.addNotes(
  "I'll walk through the five tasks in the order the work actually happens: agree the definitions, find out what the data really says, build tested datasets, put a self-service layer on top, and only then answer the funder. " +
  "Everything you'll see is reproducible with one command: python scripts/run_pipeline.py rebuilds the data, the 67 tests, the charts, the dashboard mock-up and the numbers in this deck."
);

// ---------- 2. Definitions ----------
pres.addSection({ title: "Definitions" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Definitions" });
s.addText("The dashboards disagree because 'completion' means different things", { placeholder: "title" });
const R = D.reconciliation;
s.addImage({ path: CHART("dashboard_reconciliation.png"), x: 0.6, y: 1.9, w: 7.4, h: pngH(CHART("dashboard_reconciliation.png"), 7.4), altText: "Completion rate by cohort under Dashboard A, Dashboard B and the proposed definition" });
s.addText("NG-WYE-OFF-02: A and B show 0%. The true value is unknown (no attendance data).", { x: 0.6, y: 5.75, w: 7.4, h: 0.4, fontSize: 12, italic: true, color: C.accent6, margin: 0, isTextBox: true });
const defs = [
  ["Started", "Attended ≥1 scheduled session. This is Dashboard A's \"active\", renamed: it measures reach."],
  ["Active", "Attended ≥1 of the last 2 sessions held. It can fall, so LSMs see drop-off while a cohort is still running."],
  ["Completed", "Attended ≥75% of scheduled sessions (5 of 6, 6 of 8, 8 of 10). Scheduled sessions only; denominator = enrolled; n/a when there is no data."],
];
defs.forEach(([h, b], i) => {
  const y = 1.55 + i * 1.75;
  addCard(s, { x: 8.35, y, w: 4.4, h: 1.55, name: `definition ${h}` });
  s.addText(h, { x: 8.6, y: y + 0.12, w: 4.0, h: 0.4, fontSize: 18, bold: true, color: C.text2, fontFace: THEME.headFontFace, margin: 0, isTextBox: true });
  s.addText(b, { x: 8.6, y: y + 0.52, w: 4.0, h: 0.95, fontSize: 13, color: C.text1, margin: 0, valign: "top", isTextBox: true });
});
s.addNotes(
  "Dashboard A's 'six sessions' is a different bar for each cohort: 100% attendance in a 6-session cohort, 60% in a 10-session one. That's why KE-WYE-ON-02 shows 43% on A and 4% on B, and NG-WYE-ON-01 shows 6% vs 26%. " +
  "I adopt B's concepts because a share of the schedule is the only measure comparable across cohort lengths and delivery modes, but fix three things: count only scheduled sessions (B counted make-up sessions 9 and 10, inflating NG-OFF-01 from 57 to 61%), " +
  "show unknown instead of 0% when a cohort has no attendance data, and define 'last two sessions' as the last two held, so it works mid-cohort. A's 'active' survives as 'Started'. Every threshold is a dbt variable, so changing a rule is a one-line PR."
);

// ---------- 3. Data quality ----------
pres.addSection({ title: "Data" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Data" });
s.addText("Data issues are handled in code and logged, never by hand", { placeholder: "title" });
const q = D.dq_counts;
const rows = [
  ["Issue", "Volume", "Handling"],
  ["Cohort with no attendance rows (NG-WYE-OFF-02)", "66 people", "Attendance = unknown; excluded from completion"],
  ["Sessions 9–10 after end date in 8-session cohorts", `${q.session_beyond_schedule} rows`, "Kept for audit; not counted"],
  ["Knowledge score outside 0–100", `${q.knowledge_out_of_range} rows`, "Nulled; still counts as a response"],
  ["Satisfaction outside 1–5", `${q.satisfaction_out_of_range} rows`, "Nulled; still counts as a response"],
  ["Endline >30 days after end date", `${q.endline_outside_window} rows`, "Not a valid endline (business rule)"],
  ["Endline with no baseline", `${q.endline_without_baseline} people`, "Excluded from change measures only"],
  ["Baseline dated before enrolment", `${q.baseline_before_enrolment} rows`, "Kept; flagged to programme team"],
  ["Revenue in KES and NGN", "all rows", "% change per person; never pooled"],
];
s.addTable(rows.map((r, i) => r.map((c, j) => ({
  text: c,
  options: {
    bold: i === 0, color: i === 0 ? C.background1 : C.text1, fill: { color: i === 0 ? C.text2 : (i % 2 ? C.background1 : C.background2) },
    fontSize: 12, align: j === 1 ? "right" : "left", valign: "middle",
  },
}))), { x: 0.6, y: 1.5, w: 8.3, colW: [3.9, 1.2, 3.2], rowH: 0.5, border: { type: "none" }, margin: [0, 0.1, 0, 0.1] });
addCard(s, { x: 9.3, y: 1.5, w: 3.45, h: 2.45, fill: C.text2, name: "callout missing attendance" });
s.addText("0% → unknown", { x: 9.5, y: 1.7, w: 3.1, h: 0.6, fontSize: 26, bold: true, color: C.background1, fontFace: THEME.headFontFace, margin: 0, isTextBox: true });
s.addText("Both dashboards reported NG-WYE-OFF-02 as 0% completion. 50 of its 66 people sent an endline, so they clearly attended: the ODK forms are missing.", { x: 9.5, y: 2.35, w: 3.1, h: 1.5, fontSize: 13, color: C.background1, margin: 0, valign: "top", isTextBox: true });
addCard(s, { x: 9.3, y: 4.15, w: 3.45, h: 2.35, name: "checked clean" });
s.addText("Checked and clean, kept as tests", { x: 9.5, y: 4.3, w: 3.1, h: 0.4, fontSize: 14, bold: true, color: C.text2, margin: 0, isTextBox: true });
s.addText([
  { text: "Duplicate or orphan IDs", options: { bullet: true, breakLine: true } },
  { text: "Attendance in the wrong cohort", options: { bullet: true, breakLine: true } },
  { text: "Currency vs country mismatch", options: { bullet: true, breakLine: true } },
  { text: "Duplicate survey submissions", options: { bullet: true } },
], { x: 9.5, y: 4.75, w: 3.1, h: 1.6, fontSize: 13, color: C.text1, margin: 0, valign: "top", paraSpaceAfter: 4, isTextBox: true });
s.addNotes(
  "I profiled every table before writing a single metric. The biggest issue is the missing ODK attendance for NG-WYE-OFF-02: both dashboards turn missing data into 0%, which drags down every offline average. " +
  "The rule I applied throughout: never silently drop or overwrite. Raw values are kept in *_raw columns, bad values are nulled in clean columns, and every instance lands in a dq_issues table that feeds a Data Quality tab. " +
  "Invalid scores still count as a survey response, because the person did respond; only the invalid field is excluded. I also kept tests for things that are clean today, so a regression in next month's load is caught automatically."
);

// ---------- 4. Datasets ----------
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Data" });
s.addText("A tested dbt pipeline with business rules in one place", { placeholder: "title" });
const layers = [
  ["Seeds", "4 raw tabs, loaded as text so nothing is lost"],
  ["Staging", "Types, dedupe, range checks, flags"],
  ["Intermediate", "Sessions held, 75% rule, valid baseline/endline"],
  ["Marts", "cohort_summary · participant_outcomes · segment_outcomes · dq_issues"],
];
layers.forEach(([h, b], i) => {
  const x = 0.6 + i * 3.1;
  addCard(s, { x, y: 1.5, w: 2.75, h: 1.75, fill: i === 3 ? C.text2 : C.background2, name: `layer ${h}` });
  s.addText(h, { x: x + 0.2, y: 1.62, w: 2.4, h: 0.45, fontSize: 18, bold: true, fontFace: THEME.headFontFace, color: i === 3 ? C.background1 : C.text2, margin: 0, isTextBox: true });
  s.addText(b, { x: x + 0.2, y: 2.1, w: 2.4, h: 1.05, fontSize: 13, color: i === 3 ? C.background1 : C.text1, margin: 0, valign: "top", isTextBox: true });
  if (i < 3) s.addShape(pres.shapes.CHEVRON, { x: x + 2.85, y: 2.22, w: 0.18, h: 0.3, fill: { color: C.accent3 }, line: { type: "none" }, objectName: `arrow ${i}` });
});
const marts = [
  ["participant_outcomes", "1 row per enrolled participant", "Segments (gender, age band, mode), attendance flags, the chosen baseline and endline, knowledge/revenue change, satisfaction, DQ flags. The main Metabase model."],
  ["cohort_summary", "1 row per cohort", "Funnel (started → active → completed), response rates (including completers vs non-completers), paired outcomes with n. Reconciles to participant totals by test."],
];
marts.forEach(([h, g, b], i) => {
  const x = 0.6 + i * 4.3;
  s.addText(h, { x, y: 3.6, w: 4.0, h: 0.4, fontSize: 17, bold: true, color: C.text2, fontFace: "Courier New", margin: 0, isTextBox: true });
  s.addText(g, { x, y: 4.0, w: 4.0, h: 0.35, fontSize: 13, italic: true, color: C.accent1, margin: 0, isTextBox: true });
  s.addText(b, { x, y: 4.4, w: 4.0, h: 1.6, fontSize: 13, color: C.text1, margin: 0, valign: "top", isTextBox: true });
});
addCard(s, { x: 9.3, y: 3.6, w: 3.45, h: 3.2, name: "tests card" });
s.addText(`${D.tests.pass + D.tests.warn} tests`, { x: 9.5, y: 3.75, w: 3.1, h: 0.6, fontSize: 30, bold: true, color: C.text2, fontFace: THEME.headFontFace, margin: 0, isTextBox: true });
s.addText([
  { text: `${D.tests.pass} pass · ${D.tests.warn} warn · ${D.tests.error} fail`, options: { bold: true, breakLine: true } },
  { text: "Keys, foreign keys, accepted values, ranges", options: { bullet: true, breakLine: true } },
  { text: "Totals reconcile; funnel is monotonic", options: { bullet: true, breakLine: true } },
  { text: "Survey windows respected", options: { bullet: true, breakLine: true } },
  { text: "Warnings = known source issues, visible every run", options: { bullet: true } },
], { x: 9.5, y: 4.4, w: 3.1, h: 2.3, fontSize: 13, color: C.text1, margin: 0, valign: "top", paraSpaceAfter: 4, isTextBox: true });
s.addText("Thresholds (75%, 30-day window, youth 18–35, score ranges) are dbt vars in dbt_project.yml", { x: 0.6, y: 6.3, w: 8.4, h: 0.4, fontSize: 12, italic: true, color: C.accent6, margin: 0, isTextBox: true });
s.addNotes(
  "dbt on DuckDB, so it runs on a laptop; the same SQL moves to Postgres or Snowflake by changing the profile. Staging only types and flags; business rules live in the intermediate layer; marts are what Metabase reads. " +
  "The grain is explicit and tested: one row per participant, one row per cohort, and a test proves the cohort totals add back to the participant count. " +
  "Warnings are deliberate: they show known source issues on every run without blocking the build, so the analyst sees them instead of discovering them in a funder meeting. Field documentation lives in the YAML and is generated into docs/02_datasets.md."
);

// ---------- 5. Self-service ----------
pres.addSection({ title: "Self-service" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Self-service" });
s.addText("Self-service in Metabase: logic stays in dbt, users filter and count", { placeholder: "title" });
s.addImage({ path: path.join(ROOT, "backend/outputs/dashboard_screenshots/overview.png"), x: 0.6, y: 1.45, w: 7.6, h: 5.18, altText: "Mock-up of the WYE cohort overview dashboard with filters for country, cohort, delivery mode, gender and age band", sizing: { type: "crop", w: 7.6, h: 5.18 } });
const ss = [
  ["4 models", "Participants, Cohorts, Segments, Data Quality, built on the dbt marts. Raw tables hidden."],
  ["Metrics defined once", "Completion = average of is_completed. Nobody re-derives a flag in a question."],
  ["5 filters on every card", "Country → Cohort (linked), Delivery mode, Gender, Age band."],
  ["Saved questions for LSMs", "\"Not active in last 2 sessions\" and \"No endline, window still open\": Monday email."],
];
ss.forEach(([h, b], i) => {
  const y = 1.45 + i * 1.32;
  numberBadge(s, i + 1, 8.55, y + 0.05);
  s.addText(h, { x: 9.15, y, w: 3.6, h: 0.4, fontSize: 16, bold: true, color: C.text2, margin: 0, isTextBox: true });
  s.addText(b, { x: 9.15, y: y + 0.4, w: 3.6, h: 0.85, fontSize: 13, color: C.text1, margin: 0, valign: "top", isTextBox: true });
});
s.addNotes(
  "The mock-up (the Dashboard page of the website) is a working, filterable page on the real mart data, so you can try the filters live. The design principle: Metabase never computes a definition, it only counts flags that dbt has already computed, so two dashboards cannot drift apart again. " +
  "Four tabs: cohort overview, the funder view (women, youth, mode), a participant follow-up list for LSMs, and data quality. Every number shows its n, and unknown shows as n/a. " +
  "The saved questions target the weekly repeat questions: who has stopped attending, and who still owes an endline while the 30-day window is open."
);

// ---------- 6. Funder findings ----------
pres.addSection({ title: "Funder answer" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Funder answer" });
s.addText("Outcomes are similar across groups; completion is not", { placeholder: "title" });
const pairs = [["Gender|Female", "Gender|Male"], ["Age band|Youth (18-35)", "Age band|Adult (36+)"], ["Delivery mode|Offline", "Delivery mode|Online"]];
s.addImage({ path: CHART("completion_by_group.png"), x: 0.6, y: 1.5, w: 6.4, h: pngH(CHART("completion_by_group.png"), 6.4), altText: "Completion rate: women 45% vs men 28%, youth 36% vs adults 41%, offline 63% vs online 22%, youth online 13%" });
const all = seg("Overall|All participants");
s.addText(`Everyone who answered both surveys: +${all.avg_knowledge_change.toFixed(1)} knowledge points · +${Math.round(all.median_revenue_change_pct * 100)}% median revenue · ${all.avg_satisfaction.toFixed(1)}/5 satisfaction`, { x: 0.6, y: 6.2, w: 6.4, h: 0.6, fontSize: 12, italic: true, color: C.accent6, margin: 0, isTextBox: true });
const ys = seg("Mode x age band|Online / Youth (18-35)"), yo = seg("Mode x age band|Offline / Youth (18-35)");
const finds = [
  ["Offline completes ~3× more", `${pct(seg("Delivery mode|Offline").completion_rate)} vs ${pct(seg("Delivery mode|Online").completion_rate)}. Odds ×${D.offline_odds_ratio.toFixed(1)} after adjusting for country, gender, age and cohort length. Knowledge +${seg("Delivery mode|Offline").avg_knowledge_change.toFixed(1)} vs +${seg("Delivery mode|Online").avg_knowledge_change.toFixed(1)}; revenue +${Math.round(seg("Delivery mode|Offline").median_revenue_change_pct * 100)}% vs +${Math.round(seg("Delivery mode|Online").median_revenue_change_pct * 100)}%.`],
  ["Women complete and learn more", `${pct(seg("Gender|Female").completion_rate)} vs ${pct(seg("Gender|Male").completion_rate)} completion; +${seg("Gender|Female").avg_knowledge_change.toFixed(1)} vs +${seg("Gender|Male").avg_knowledge_change.toFixed(1)} knowledge. Revenue and satisfaction: no difference.`],
  ["Youth: no gap overall, a big one online", `No clear difference from adults on any measure. But youth online complete ${pct(ys.completion_rate)}, against ${pct(yo.completion_rate)} offline: the group most at risk.`],
];
finds.forEach(([h, b], i) => {
  const y = 1.5 + i * 1.75;
  addCard(s, { x: 7.4, y, w: 5.35, h: 1.55, name: `finding ${i + 1}` });
  s.addText(h, { x: 7.6, y: y + 0.12, w: 5.0, h: 0.4, fontSize: 16, bold: true, color: C.text2, margin: 0, isTextBox: true });
  s.addText(b, { x: 7.6, y: y + 0.52, w: 5.0, h: 0.95, fontSize: 13, color: C.text1, margin: 0, valign: "top", isTextBox: true });
});
s.addNotes(
  "This is the one-page funder summary in docs/pdf/04_funder_summary.pdf. The headline: what people gain is broadly similar across groups; who stays to the end is not. " +
  "The offline gap is large and survives a logistic regression controlling for country, gender, youth and cohort length. Each extra scheduled session roughly halves the odds of completing, so cohort length matters too. " +
  "Women complete and gain more knowledge; differences in revenue and satisfaction are within noise. Youth overall look like adults, but young people online are the weakest group of all: that's where I'd target the next design change. " +
  "Confidence intervals are in backend/outputs/funder_comparisons.csv."
);

// ---------- 7. Caveats & recommendations ----------
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Funder answer" });
s.addText("How far to trust it, and what to do next", { placeholder: "title" });
s.addImage({ path: CHART("response_bias.png"), x: 0.6, y: 1.45, w: 4.6, h: pngH(CHART("response_bias.png"), 4.6), altText: "Endline response rate is much higher among completers than non-completers in most cohorts" });
s.addText("Completers answer the endline far more often, so average gains lean towards the most engaged participants.", { x: 0.6, y: 4.15, w: 4.6, h: 0.8, fontSize: 12, italic: true, color: C.accent6, margin: 0, valign: "top", isTextBox: true });
const cav = [
  "Offline completion rests on 2 cohorts: NG-WYE-OFF-02 has no attendance data",
  "Zoom logs online attendance automatically; partners record offline attendance by hand, so part of the gap may be measurement",
  "Only 6 cohorts: mode is mixed up with facilitator, partner and timing",
  "Revenue is self-reported and nominal, with no comparison group: change, not proven impact",
];
s.addText("Caveats", { x: 5.6, y: 1.45, w: 3.4, h: 0.45, fontSize: 18, bold: true, color: C.text2, fontFace: THEME.headFontFace, margin: 0, isTextBox: true });
s.addText(cav.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < cav.length - 1 } })), { x: 5.6, y: 1.95, w: 3.4, h: 4.6, fontSize: 13, color: C.text1, margin: 0, valign: "top", paraSpaceAfter: 8, isTextBox: true });
addCard(s, { x: 9.3, y: 1.45, w: 3.45, h: 5.2, name: "recommendations" });
s.addText("Recommendations", { x: 9.5, y: 1.6, w: 3.1, h: 0.45, fontSize: 18, bold: true, color: C.text2, fontFace: THEME.headFontFace, margin: 0, isTextBox: true });
const rec = [
  "Get NG-WYE-OFF-02's ODK forms; audit a sample of offline attendance",
  "Pilot offline or blended delivery for youth cohorts",
  "Keep online cohorts to 6–8 sessions, with catch-up sessions",
  "LSMs act weekly on the \"not active\" list",
  "Add a comparison group or follow-up survey to measure impact",
];
s.addText(rec.map((t, i) => ({ text: t, options: { bullet: { type: "number" }, breakLine: i < rec.length - 1 } })), { x: 9.5, y: 2.1, w: 3.1, h: 4.4, fontSize: 13, color: C.text1, margin: 0, valign: "top", paraSpaceAfter: 8, isTextBox: true });
s.addNotes(
  "I'd present the findings to the funder with these caveats up front, not as a footnote. The two that matter most: offline and online attendance are measured differently, so some of the completion gap could be measurement, and endline respondents are skewed towards completers. " +
  "That's why the first recommendation is a data one: recover the missing ODK forms and spot-check offline attendance against facilitator records. The programme recommendations follow from the youth-online and cohort-length findings."
);

// ---------- 8. Handover ----------
pres.addSection({ title: "Handover" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Handover" });
s.addText("Handover: an analyst can run, check and change this safely", { placeholder: "title" });
const cols = [
  ["Every run", ["python scripts/run_pipeline.py: 0 errors", "Read new warnings, not just failures", "High-severity dq_issues: chase the source", "Check \"data as of\" on dashboards"]],
  ["When rules change", ["Edit dbt vars or SQL, never a Metabase question", "Update definitions doc and YAML in the same PR", "Attach a before/after reconciliation", "Explain any headline that moves >2 pts"]],
  ["How I review a PR", ["Grain: is it still one row per key?", "Denominator = enrolled; unknown stays NULL", "New column = description + test", "Pair on the first PRs; grow the checklist"]],
];
cols.forEach(([h, items], i) => {
  const x = 0.6 + i * 4.1;
  addCard(s, { x, y: 1.5, w: 3.85, h: 4.0, fill: i === 2 ? C.text2 : C.background2, name: `handover ${h}` });
  numberBadge(s, i + 1, x + 0.25, 1.7, i === 2 ? C.accent2 : C.accent1);
  s.addText(h, { x: x + 0.8, y: 1.7, w: 2.9, h: 0.42, fontSize: 18, bold: true, color: i === 2 ? C.background1 : C.text2, fontFace: THEME.headFontFace, margin: 0, valign: "middle", isTextBox: true });
  s.addText(items.map((t, j) => ({ text: t, options: { bullet: true, breakLine: j < items.length - 1 } })), { x: x + 0.25, y: 2.4, w: 3.4, h: 3.5, fontSize: 14, color: i === 2 ? C.background1 : C.text1, margin: 0, valign: "top", paraSpaceAfter: 10, isTextBox: true });
});
s.addText("Full checklist: docs/05_handover_checklist.md · Definitions: docs/01 · Field docs: docs/02 (generated from dbt YAML)", { x: 0.6, y: 5.85, w: 12.1, h: 0.4, fontSize: 12, italic: true, color: C.accent6, margin: 0, isTextBox: true });
s.addNotes(
  "The work only lasts if a junior analyst can own it. Three habits: run and read the output every time, change rules in one place with evidence, and review for grain and denominators, because those are where silent errors hide. " +
  "For the first few PRs I'd review live with them rather than leave written comments, and anything we agree goes into the checklist, so it grows with the team. Happy to take questions."
);

(async () => {
  await pres.writeFile({ fileName: OUT });
  const { applyTheme } = require(process.env.PPTX_SKILL_DIR
    ? path.join(process.env.PPTX_SKILL_DIR, "scripts/apply_theme.js")
    : "./apply_theme.js");
  await applyTheme(OUT, THEME);
  console.log("wrote", path.relative(ROOT, OUT));
})();
