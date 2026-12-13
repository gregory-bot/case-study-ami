"""Build the static website in site/ (what Netlify publishes).

  site/index.html            landing page: headline results + links to every deliverable
  site/dashboard/            interactive dashboard (written by build_dashboard_mockup.py)
  site/data/*.json           mart data the dashboard fetches (written by build_dashboard_mockup.py)
  site/docs/*.html           the written deliverables, rendered from docs/*.md
  site/charts/*.png          charts;  site/files/  funder summary PDF, deck PDF/PPTX

Run after the pipeline (run_pipeline.py calls it). Everything here is static: no server needed.
"""
import json
import shutil
from decimal import ROUND_HALF_UP, Decimal
from html import escape
from pathlib import Path

from md_render import md_page

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "site"
REPO_URL = "https://github.com/gregory-bot/case-study-ami"

DOCS = [
    ("01_metric_definitions.md", "metric-definitions.html", "Metric definitions",
     "Active, completion, response rate and change: grain, filters, edge cases, and why not Dashboard A."),
    ("02_datasets.md", "datasets.html", "Datasets and validation",
     "dbt layers, the 67 tests, every data-quality issue and how it is handled, and field documentation."),
    ("03_metabase_self_service.md", "metabase-design.html", "Metabase self-service design",
     "Models, metrics, filters, saved questions and permissions for LSMs and PMs."),
    ("05_handover_checklist.md", "handover-checklist.html", "Handover checklist",
     "How an analyst runs, maintains and changes this safely, and how changes get reviewed."),
]
# links inside the markdown docs that should point at site pages instead of repo paths
LINK_MAP = {
    "05_handover_checklist.md": "handover-checklist.html",
    "../dashboard/index.html": "../dashboard/",
    "../outputs/dashboard_screenshots": f"{REPO_URL}/tree/main/outputs/dashboard_screenshots",
    "../models/marts/participant_outcomes.sql": f"{REPO_URL}/blob/main/models/marts/participant_outcomes.sql",
    "../models/marts/dq_issues.sql": f"{REPO_URL}/blob/main/models/marts/dq_issues.sql",
    "../dbt_project.yml": f"{REPO_URL}/blob/main/dbt_project.yml",
    "../models": f"{REPO_URL}/tree/main/models",
}
CHARTS = [
    ("funder_segments.png", "Completion and outcomes by group"),
    ("dashboard_reconciliation.png", "Why Dashboard A and B disagree"),
    ("completion_by_group.png", "Completion: focus vs comparison groups"),
    ("cohort_completion.png", "Completion by cohort"),
    ("response_bias.png", "Endline response: completers vs non-completers"),
]


def r1(v):
    """One decimal, rounding half up (18.25 -> 18.3), matching the deck, dashboard and summary."""
    return str(Decimal(str(v)).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP))


def load(name):
    return json.loads((SITE / "data" / name).read_text())


def card(href, title, text, cta):
    return (f'<a class="card" href="{href}"><h3>{escape(title)}</h3><p>{escape(text)}</p>'
            f'<span class="cta">{cta} →</span></a>')


def landing(meta, seg):
    s = {f"{r['dimension']}|{r['segment']}": r for r in seg}
    allp = s["Overall|All participants"]
    pc = lambda v: f"{int(v * 100 + 0.5)}%"
    tests = meta.get("tests") or {}
    n_tests = sum(tests.values())
    stats = [
        (str(meta["participants"]), "participants, 6 cohorts"),
        (pc(allp["completion_rate"]), "completed (≥75% of sessions)"),
        (f"+{r1(allp['avg_knowledge_change'])}", "knowledge points gained"),
        (f"+{pc(allp['median_revenue_change_pct'])}", "median revenue change"),
        (f"{allp['avg_satisfaction']:.1f}/5", "satisfaction"),
    ]
    findings = [
        f"<b>Offline completes about three times as often:</b> {pc(s['Delivery mode|Offline']['completion_rate'])} vs "
        f"{pc(s['Delivery mode|Online']['completion_rate'])} online, and the gap holds after adjusting for country, gender, age and cohort length.",
        f"<b>Women complete and learn more:</b> {pc(s['Gender|Female']['completion_rate'])} vs {pc(s['Gender|Male']['completion_rate'])} completion; "
        f"+{r1(s['Gender|Female']['avg_knowledge_change'])} vs +{r1(s['Gender|Male']['avg_knowledge_change'])} knowledge points.",
        f"<b>Youth match adults overall, but young people online complete only "
        f"{pc(s['Mode x age band|Online / Youth (18-35)']['completion_rate'])}.</b>",
        "<b>The two old dashboards disagreed</b> because 'completion' meant different things. One cohort with no attendance data showed as 0% when the truth is unknown.",
    ]
    docs = "".join(card(f"docs/{out}", t, d, "Read") for _, out, t, d in DOCS)
    charts = "".join(f'<figure><a href="charts/{f}"><img src="charts/{f}" alt="{escape(c)}" loading="lazy"></a>'
                     f'<figcaption>{escape(c)}</figcaption></figure>' for f, c in CHARTS)
    data_files = "".join(f'<li><a href="data/{f}"><code>data/{f}</code></a> {escape(d)}</li>' for f, d in [
        ("participant_outcomes.json", "one row per participant (dashboard source)"),
        ("cohort_summary.json", "one row per cohort"),
        ("segment_outcomes.json", "funder breakdowns"),
        ("dq_issues.json", "every data-quality issue"),
        ("meta.json", "data as-of date and test results"),
    ])
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>WYE Programme analytics: AMI case study</title>
<meta name="description" content="Metric definitions, tested dbt datasets, a self-service dashboard and the funder answer for the Women &amp; Youth Enterprise Programme (synthetic case-study data).">
<style>
  :root{{--teal:#00897b;--deep:#0b4f4a;--tint:#e8f4f2;--text:#191919;--text2:#5f6b76;--border:#e3e6ea}}
  *{{box-sizing:border-box}} body{{margin:0;font:15px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;color:var(--text)}}
  .hero{{background:var(--deep);color:#fff;padding:48px 24px 40px}} .wrap{{max-width:1100px;margin:0 auto}}
  .hero h1{{font:600 34px/1.2 Cambria,Georgia,serif;margin:0 0 8px}} .hero p{{margin:0;color:#cfe5e1;max-width:760px}}
  .stats{{display:grid;grid-template-columns:repeat(5,1fr);gap:16px;margin-top:32px}}
  .stats b{{display:block;font:600 32px/1.1 Cambria,Georgia,serif}} .stats span{{color:#cfe5e1;font-size:13px}}
  .btns{{margin-top:28px;display:flex;gap:12px;flex-wrap:wrap}}
  .btn{{display:inline-block;padding:10px 18px;border-radius:6px;background:#fff;color:var(--deep);text-decoration:none;font-weight:600}}
  .btn.ghost{{background:transparent;color:#fff;border:1px solid #7fb5ad}}
  section{{padding:36px 24px;border-bottom:1px solid var(--border)}} h2{{font:600 22px Cambria,Georgia,serif;color:var(--deep);margin:0 0 14px}}
  ul.find{{padding-left:18px;margin:0}} ul.find li{{margin-bottom:8px}}
  .grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px}}
  .card{{display:block;background:var(--tint);border-radius:8px;padding:16px;text-decoration:none;color:var(--text)}}
  .card:hover{{outline:2px solid var(--teal)}} .card h3{{margin:0 0 6px;font-size:16px;color:var(--deep)}}
  .card p{{margin:0 0 10px;font-size:14px;color:var(--text2)}} .cta{{color:var(--teal);font-weight:600;font-size:14px}}
  .charts{{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:18px}}
  figure{{margin:0}} figure img{{width:100%;border:1px solid var(--border);border-radius:6px;background:#fff}}
  figcaption{{font-size:13px;color:var(--text2);margin-top:4px}}
  footer{{padding:24px;color:var(--text2);font-size:13px}} code{{background:var(--tint);padding:0 4px;border-radius:3px}}
  @media(max-width:760px){{.stats{{grid-template-columns:repeat(2,1fr)}}.hero h1{{font-size:26px}}}}
</style></head><body>
<header class="hero"><div class="wrap">
  <h1>Women &amp; Youth Enterprise Programme analytics</h1>
  <p>One set of metric definitions, tested datasets, a self-service dashboard and the answer to the funder's question: how do completion and outcomes differ for women, for youth, and between online and offline delivery?</p>
  <div class="stats">{''.join(f'<div><b>{v}</b><span>{escape(l)}</span></div>' for v, l in stats)}</div>
  <div class="btns">
    <a class="btn" href="dashboard/">Open the dashboard</a>
    <a class="btn ghost" href="files/funder_summary.pdf">Funder summary (PDF)</a>
    <a class="btn ghost" href="files/presentation.pdf">Presentation (PDF)</a>
    <a class="btn ghost" href="{REPO_URL}">Code on GitHub</a>
  </div>
</div></header>
<section><div class="wrap"><h2>Key findings</h2><ul class="find">{''.join(f'<li>{f}</li>' for f in findings)}</ul></div></section>
<section><div class="wrap"><h2>Deliverables</h2><div class="grid">
  {card("dashboard/", "Self-service dashboard", "Filter by country, cohort, delivery mode, gender and age band. Mock-up of the Metabase layer.", "Open")}
  {card("files/funder_summary.pdf", "Funder summary", "One page, funder-ready, with caveats on data quality.", "Download PDF")}
  {docs}
  {card("files/presentation.pptx", "Presentation deck", "8 slides with speaker notes (PowerPoint).", "Download PPTX")}
</div></div></section>
<section><div class="wrap"><h2>Charts</h2><div class="charts">{charts}</div></div></section>
<section><div class="wrap"><h2>How the data gets here</h2>
  <p>Excel workbook → <code>seeds/</code> → <b>dbt + DuckDB</b> (staging → intermediate → marts, {n_tests} tests) → JSON export → this static site.
  The dashboard reads these files in your browser, so there is no server or database to run:</p>
  <ul>{data_files}</ul>
  <p>Data as of <b>{meta['as_of']}</b> · built {meta['built_at']} · tests: {escape(', '.join(f'{k} {v}' for k, v in tests.items()))}</p>
</div></section>
<footer><div class="wrap">Synthetic case-study data: all IDs, values and the programme are invented. Source code: <a href="{REPO_URL}">{REPO_URL}</a></div></footer>
</body></html>"""


def main():
    for sub in ("docs", "charts", "files"):
        shutil.rmtree(SITE / sub, ignore_errors=True)
        (SITE / sub).mkdir(parents=True)
    for src, out, title, _ in DOCS:
        (SITE / "docs" / out).write_text(md_page((ROOT / "docs" / src).read_text(), title, "../", LINK_MAP))
    for f, _ in CHARTS:
        shutil.copy(ROOT / "outputs/charts" / f, SITE / "charts" / f)
    for src, dst in [("docs/04_funder_summary.pdf", "funder_summary.pdf"),
                     ("deck/AMI_WYE_Case_Study.pdf", "presentation.pdf"),
                     ("deck/AMI_WYE_Case_Study.pptx", "presentation.pptx")]:
        if (ROOT / src).exists():
            shutil.copy(ROOT / src, SITE / "files" / dst)
    (SITE / "index.html").write_text(landing(load("meta.json"), load("segment_outcomes.json")))
    (SITE / "404.html").write_text('<!DOCTYPE html><meta charset="utf-8"><title>Not found</title>'
                                   '<p style="font-family:sans-serif;padding:24px">Page not found. <a href="/">Back to overview</a></p>')
    print("site/ built:", sum(1 for p in SITE.rglob("*") if p.is_file()), "files")


if __name__ == "__main__":
    main()
