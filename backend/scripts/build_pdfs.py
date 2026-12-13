"""Print the submission documents to PDF in the website's theme (needs Google Chrome).

    cd backend && python scripts/build_pdfs.py

Writes to docs/pdf/:
  00_submission_overview.pdf   the brief, what was asked vs what is submitted, and the story
  01_metric_definitions.pdf    from docs/01_metric_definitions.md
  02_datasets.pdf              from docs/02_datasets.md
  03_metabase_self_service.pdf from docs/03_metabase_self_service.md + mock-up screenshots
  04_funder_summary.pdf        from docs/04_funder_summary.html (one page)
  05_handover_checklist.pdf    from docs/05_handover_checklist.md

Numbers in the overview come from outputs/deck_data.json, so they always match the marts.
"""
import json
import os
import re
import shutil
import subprocess
from datetime import date
from decimal import ROUND_HALF_UP, Decimal
from pathlib import Path

from md_render import FONTS, THEME_CSS, brand_html, md_to_html, themed_page

BACKEND = Path(__file__).resolve().parents[1]
ROOT = BACKEND.parent
DOCS = ROOT / "docs"
OUT = DOCS / "pdf"
BUILD = OUT / ".build"
CHROME = os.environ.get("CHROME", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
AUTHOR = os.environ.get("CANDIDATE_NAME", "Gregory")
SITE = "https://case-study-ami.netlify.app"
REPO = "https://github.com/gregory-bot/case-study-ami"
MONTH = date.today().strftime("%B %Y")

DELIVERABLES = [
    # (number, markdown file, title, task label, what it answers, site slug)
    ("01", "01_metric_definitions.md", "Metric definitions", "Task 1",
     "Which dashboard's definitions to adopt, and precise definitions of active participant, completion, "
     "survey response rate and baseline-to-endline change, with grain, filters and edge cases.",
     "metric-definitions"),
    ("02", "02_datasets.md", "Datasets, validation and field documentation", "Task 2",
     "The SQL (dbt) that builds the participant outcomes and cohort summary tables, the validation checks "
     "that run on every build, and a description of every field.", "datasets"),
    ("03", "03_metabase_self_service.md", "Self-service layer (Metabase)", "Task 3",
     "The Metabase layer Learning Solutions Managers and Programme Managers use on their own: models, "
     "metrics, saved questions and filters, with a working mock-up.", "metabase-design"),
    ("05", "05_handover_checklist.md", "Handover checklist", "Task 5",
     "How a Data Analyst maintains these datasets and dashboards day to day, and how their changes are reviewed.",
     "handover"),
]
SLUGS = {f: slug for _, f, _, _, _, slug in DELIVERABLES}

MOCKUP = [
    ("dashboard-overview.png", "Cohort overview: KPI tiles, the attendance funnel per cohort and completion by "
     "cohort. The cohort with no attendance data shows n/a, never 0%."),
    ("dashboard-groups.png", "Women, youth & mode: the funder's question as four comparison charts. Focus group "
     "in teal, comparison group in grey; every chart responds to the filters."),
    ("dashboard-participants.png", "Participant follow-up: who has stopped attending or has no valid endline, "
     "searchable and exportable to CSV for facilitators."),
    ("dashboard-quality.png", "Data quality: every issue type, its severity, row count and how the pipeline "
     "handles it, with record-level detail."),
]


def pct(x: float) -> str:
    return f"{Decimal(str(x * 100)).quantize(Decimal('1'), ROUND_HALF_UP)}%"


def one(x: float) -> str:
    return str(Decimal(str(x)).quantize(Decimal("0.1"), ROUND_HALF_UP))


def github(path: str) -> str:
    return f"{REPO}/blob/main/{path}"


def fix_links(body: str) -> str:
    """Relative repo links -> GitHub; links to other deliverables -> the live site."""
    def repl(m):
        href = m.group(1)
        if href.startswith(("http", "mailto:", "#")):
            return m.group(0)
        name = href.split("/")[-1]
        if name in SLUGS:
            return f'href="{SITE}/docs/{SLUGS[name]}"'
        if href.endswith("Dashboard.tsx"):
            return f'href="{SITE}/dashboard"'
        path = re.sub(r"^(\.\./)+", "", href)
        path = "docs/" + path if path.startswith("images") else path
        return f'href="{github(path)}"'
    return re.sub(r'href="([^"]+)"', repl, body)


def meta_line(extra: str = "") -> str:
    data_as_of = json.loads((ROOT / "frontend/public/data/meta.json").read_text())["as_of"]
    bits = [f"Prepared by {AUTHOR}", MONTH, f"Data as of {data_as_of}", "Synthetic case-study data",
            f"<a style='color:#fff;border-color:rgba(255,255,255,.5)' href='{SITE}'>{SITE.removeprefix('https://')}</a>"]
    return " · ".join(bits + ([extra] if extra else []))


def print_pdf(html: str, name: str) -> Path:
    BUILD.mkdir(parents=True, exist_ok=True)
    src = BUILD / f"{name}.html"
    src.write_text(html)
    dest = OUT / f"{name}.pdf"
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
                    "--virtual-time-budget=15000", "--run-all-compositor-stages-before-draw",
                    f"--print-to-pdf={dest}", src.as_uri()], check=True, capture_output=True)
    return dest


def cropped(img: str) -> Path:
    """Screenshot without the site header and page title, so two fit on an A4 page."""
    from PIL import Image
    BUILD.mkdir(parents=True, exist_ok=True)
    im = Image.open(DOCS / "images" / img)
    out = BUILD / img
    im.crop((120, 318, im.width - 120, min(im.height, 318 + 900))).save(out)
    return out


def deliverable(num, md_file, title, task, lede, slug) -> Path:
    body = fix_links(md_to_html((DOCS / md_file).read_text()))
    if num == "03":
        figs = "".join(
            f"<figure class='figure'><img src='{cropped(img).as_uri()}' alt=''>"
            f"<figcaption>{cap}</figcaption></figure>" for img, cap in MOCKUP)
        body += ("<h2>Mock-up: the dashboard</h2>"
                 f"<p>A working version runs on the real mart data at <a href='{SITE}/dashboard'>"
                 f"{SITE.removeprefix('https://')}/dashboard</a>. Filters (country, cohort, delivery mode, gender, "
                 "age band) are kept in the URL, so any view can be shared as a link.</p>" + figs)
    page = themed_page(
        title=title, eyebrow=f"AMI · Senior Analytics Engineer case study · {task}", lede=lede,
        meta=meta_line(), body_html=body, footer=f"WYE Analytics · {num} {title} · {AUTHOR}")
    return print_pdf(page, f"{num}_{Path(md_file).stem.split('_', 1)[1]}")


def overview() -> Path:
    d = json.loads((BACKEND / "outputs/deck_data.json").read_text())
    seg = d["segments"]
    g = lambda k, m: seg[k][m]  # noqa: E731
    rec = {r["cohort_code"]: r for r in d["reconciliation"]}
    ke2 = rec["KE-WYE-ON-02"]
    youth_on, youth_off = g("Mode x age band|Online / Youth (18-35)", "completion_rate"), g("Mode x age band|Offline / Youth (18-35)", "completion_rate")
    lo, hi = d["offline_or_ci"]
    dq_types = len(d["dq_counts"])
    chart = (BACKEND / "outputs/charts/funder_segments.png").as_uri()

    cover = f"""
<section class="cover">
  {brand_html()}
  <div class="cover__body">
    <p class="eyebrow">AMI · Senior Analytics Engineer case study</p>
    <h1>Who completes,<br>and who benefits?</h1>
    <p class="lede">Metric definitions, tested datasets, a self-service layer and a funder-ready answer for the
    Women &amp; Youth Enterprise Programme in Kenya and Nigeria.</p>
  </div>
  <div class="art">
    <div class="c c-main"><div class="mini"><h4>Completion rate</h4>
      {''.join(f"<div class='row'><span>{lab}</span><i><b style='width:{v*100:.0f}%;background:{col}'></b></i><em>{pct(v)}</em></div>" for lab, v, col in [
        ("Offline", g("Delivery mode|Offline", "completion_rate"), "#00897b"),
        ("Online", g("Delivery mode|Online", "completion_rate"), "#aab3ba"),
        ("Women", g("Gender|Female", "completion_rate"), "#00897b"),
        ("Men", g("Gender|Male", "completion_rate"), "#aab3ba")])}
    </div></div>
    <div class="c c-coral"><b>{pct(g("Delivery mode|Offline", "completion_rate"))}</b><small>of offline participants completed</small></div>
    <div class="c c-amber"><b>+{one(g("Overall|All participants", "avg_knowledge_change"))}</b><small>knowledge points gained</small></div>
  </div>
  <div class="cover__meta">
    <div><span>Prepared by</span>{AUTHOR}</div>
    <div><span>Date</span>{MONTH}</div>
    <div><span>Live website</span><a href="{SITE}">{SITE.removeprefix('https://')}</a></div>
    <div><span>Code repository</span><a href="{REPO}">{REPO.removeprefix('https://')}</a></div>
  </div>
</section>"""

    rows = [
        ("Your SQL (or dbt) files, as a Git repository link or a zip", "Task 2",
         f"dbt project: 11 models, {d['tests']['pass'] + d['tests']['warn']} tests", f"<a href='{REPO}'>GitHub repository</a> · <i>SQL and Code (dbt project).zip</i>"),
        ("Your metric definitions", "Task 1", "Adopt Dashboard B's logic with four fixes", "<i>01 Metric Definitions.pdf</i>"),
        ("Datasets: validation checks and field documentation", "Task 2", "Field dictionary generated from the dbt YAML", "<i>02 Datasets, Validation and Field Documentation.pdf</i>"),
        ("A dashboard link, screenshots or a mock-up", "Task 3", "Metabase design plus a working, filterable mock-up",
         f"<a href='{SITE}/dashboard'>Live dashboard</a> · <i>03 Metabase Self-Service Design.pdf</i> · <i>Dashboard Mock-up/</i>"),
        ("Your funder summary (one page, with data-quality caveats)", "Task 4", "The answer, four comparisons, caveats", "<i>04 Funder Summary.pdf</i>"),
        ("Handover checklist", "Task 5", "Run, monitor, change and review", "<i>05 Handover Checklist.pdf</i>"),
        ("A deck of at most 8 slides", "Presentation", "8 slides with speaker notes, for the 15-minute talk", "<i>Case Study Presentation.pptx / .pdf</i>"),
    ]
    table = "".join(f"<tr><td>{a}</td><td><span class='tag'>{b}</span></td><td>{c}</td><td>{e}</td></tr>" for a, b, c, e in rows)

    steps = [
        ("The problem", "Two Metabase dashboards define <i>active</i> and <i>completed</i> differently, so they disagree. "
         f"KE-WYE-ON-02 shows {pct(ke2['a_completion_rate'])} completion under Dashboard A and {pct(ke2['b_completion_rate'])} under Dashboard B."),
        ("One set of definitions", "Adopt Dashboard B's <i>share of schedule</i> logic, with four fixes: scheduled sessions only, "
         "everyone enrolled as the denominator, <b>unknown is not zero</b>, and an explicit threshold "
         "(<code>ceil(0.75 × scheduled)</code>). Active = attended 1 of the last 2 sessions held."),
        ("Data quality, handled in code", f"{dq_types} issue types found, flagged in staging and logged in <code>dq_issues</code>. "
         "The biggest: one offline cohort (66 people) has no attendance records, and both dashboards showed it as 0%. It is now <b>n/a</b>."),
        ("Tested datasets", f"Workbook → dbt seeds → staging → intermediate → marts on DuckDB. "
         f"{d['tests']['pass'] + d['tests']['warn']} tests run on every build "
         f"({d['tests']['pass']} pass, {d['tests']['warn']} warn on purpose for known source issues). Rules are dbt <code>vars</code>."),
        ("Self-service", "Metabase models built on the marts, metrics that only count dbt's flags, saved questions and five filters. "
         "Mocked up as a working dashboard on the real data."),
        ("The funder's answer", f"Outcomes are similar across groups: +{one(g('Overall|All participants', 'avg_knowledge_change'))} knowledge points, "
         f"a median {pct(g('Overall|All participants', 'median_revenue_change_pct'))} revenue rise, "
         f"{one(g('Overall|All participants', 'avg_satisfaction'))}/5 satisfaction. <b>Completion is not</b>: "
         f"offline {pct(g('Delivery mode|Offline', 'completion_rate'))} vs online {pct(g('Delivery mode|Online', 'completion_rate'))} "
         f"(odds ×{one(d['offline_odds_ratio'])} after adjustment, 95% CI {one(lo)}–{one(hi)}), "
         f"women {pct(g('Gender|Female', 'completion_rate'))} vs men {pct(g('Gender|Male', 'completion_rate'))}, "
         f"and youth online only {pct(youth_on)} against {pct(youth_off)} offline."),
        ("Handover", "A checklist for every run, every week, every new cohort and every rule change, plus how pull requests are reviewed."),
    ]
    story = "".join(f"<li><b>{t}.</b> {txt}</li>" for t, txt in steps)

    body = f"""
{cover}
<section class="prose">
  <h2>The brief</h2>
  <p>AMI runs the Women &amp; Youth Enterprise (WYE) Programme across six cohorts in Kenya and Nigeria, online (Zoom)
  and offline (partner ODK forms), with a baseline and an endline survey. Programme teams still send the data team the
  same questions every week, two dashboards disagree, and the funder has asked: <b>how do completion and outcomes
  (knowledge, revenue, satisfaction) differ for women, for youth, and between online and offline delivery?</b></p>

  <h2>What was asked, and what is submitted</h2>
  <table class="map"><thead><tr><th>Requirement from the brief</th><th>Task</th><th>What it is</th><th>Where</th></tr></thead>
  <tbody>{table}</tbody></table>
  <div class="callout">All data is synthetic. This is an independent case study for AMI's recruitment process; the website
  borrows AMI's public visual style but is <b>not an official AMI website</b>.</div>

  <h2 style="break-before:page">The story in seven steps</h2>
  <ol class="story">{story}</ol>
  <figure class="figure"><img src="{chart}" alt="">
  <figcaption>Completion, knowledge gain, revenue change and satisfaction for women vs men, youth vs adults and
  offline vs online. Outcomes are close; completion is where the groups differ.</figcaption></figure>

  <h2>How to review this in ten minutes</h2>
  <ol>
    <li>Open the <a href="{SITE}">live website</a>: the home page gives the answer, <a href="{SITE}/dashboard">Dashboard</a>
    is the self-service mock-up, <a href="{SITE}/findings">Findings</a> is the funder story, <a href="{SITE}/docs/metric-definitions">Documentation</a> holds tasks 1, 2, 3 and 5.</li>
    <li>Read the one-page <b>funder summary</b>, then <b>01 Metric definitions</b>.</li>
    <li>In the <a href="{REPO}">repository</a>, start at <code>backend/models/marts/</code>. To rebuild everything from the workbook:
    <code>cd backend &amp;&amp; python scripts/run_pipeline.py</code>.</li>
  </ol>
</section>"""

    css = """
.cover{page:cover;width:210mm;height:297mm;margin:0 -16mm;padding:16mm 18mm;color:#fff;position:relative;overflow:hidden;
  display:flex;flex-direction:column;background:linear-gradient(130deg,var(--deep) 0%,var(--sea) 55%,var(--cyan) 100%)}
.cover::after{content:"";position:absolute;inset:0;opacity:.12;
  background:repeating-radial-gradient(circle at 5% 110%,transparent 0 34px,rgba(255,255,255,.7) 35px 36px)}
.cover>*{position:relative;z-index:1}
.cover__body{margin-top:22mm}
.cover h1{color:#fff;font-size:40pt;font-weight:800;line-height:1.02}
.cover .lede{font-size:12.5pt;color:rgba(255,255,255,.93);max-width:140mm;margin-top:6mm}
.art{position:relative;height:100mm;margin:10mm 0 0}
.c{position:absolute;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;
  text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.2)}
.c b{font:800 26pt/1 'Baloo 2',sans-serif;color:#fff}
.c small{font-size:8.5pt;margin-top:2mm;padding:0 9mm;line-height:1.25}
.c-main{width:84mm;height:84mm;left:18mm;top:6mm;background:var(--night);border:5px solid #fff}
.c-coral{width:52mm;height:52mm;left:88mm;top:0;background:var(--coral);border:4px solid #fff}
.c-amber{width:56mm;height:56mm;left:80mm;top:48mm;background:var(--amber);border:4px solid #fff}
.mini{width:58mm;color:#fff}
.mini h4{color:rgba(255,255,255,.88);font:600 9pt 'Fira Sans',sans-serif;margin-bottom:2.5mm}
.mini .row{display:grid;grid-template-columns:13mm 1fr 9mm;gap:2mm;align-items:center;font-size:7.6pt;margin:1.6mm 0;text-align:left}
.mini i{display:block;height:2.4mm;background:rgba(255,255,255,.18);border-radius:2mm;overflow:hidden}
.mini i b{display:block;height:100%;border-radius:2mm}
.mini em{font-style:normal;font-weight:600}
.cover__meta{margin-top:auto;display:grid;grid-template-columns:1fr 1fr;gap:4mm 10mm;font-size:10pt;
  border-top:1px solid rgba(255,255,255,.35);padding-top:6mm}
.cover__meta span{display:block;font-size:7.4pt;letter-spacing:.12em;text-transform:uppercase;color:#ffe3a6;margin-bottom:.8mm}
.cover__meta a{color:#fff;border-color:rgba(255,255,255,.5)}
@page cover{margin:0;@bottom-left{content:none}@bottom-right{content:none}}
.prose h2:first-child{margin-top:0}
table.map td:first-child{font-weight:600;width:34%}
.tag{display:inline-block;background:var(--tint);color:var(--deep);border-radius:99px;padding:.3mm 2.2mm;font-size:7.6pt;font-weight:600;white-space:nowrap}
ol.story{counter-reset:s;list-style:none;padding:0}
ol.story li{counter-increment:s;position:relative;padding:0 0 0 11mm;margin:0 0 3.2mm}
ol.story li::before{content:counter(s);position:absolute;left:0;top:-.3mm;width:7mm;height:7mm;border-radius:50%;
  background:var(--teal);color:#fff;font:700 9pt/7mm 'Baloo 2',sans-serif;text-align:center}
ol.story li:nth-child(6)::before{background:var(--coral)}
"""
    html = ("<!DOCTYPE html><html lang='en'><head><meta charset='utf-8'><title>Submission overview</title>"
            f"{FONTS}<style>{THEME_CSS}@page{{@bottom-left{{content:\"WYE Analytics · 00 Submission overview · {AUTHOR}\"}}}}{css}</style>"
            f"</head><body>{body}</body></html>")
    return print_pdf(html, "00_submission_overview")


def funder_summary() -> Path:
    src = (DOCS / "04_funder_summary.html").read_text()
    src = src.replace('src="../backend/', f'src="{BACKEND.as_uri()}/')
    return print_pdf(src, "04_funder_summary")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    made = [overview()]
    made += [deliverable(*d) for d in DELIVERABLES]
    made.append(funder_summary())
    shutil.rmtree(BUILD, ignore_errors=True)
    for p in sorted(made):
        print(f"{p.relative_to(ROOT)}  ({p.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
