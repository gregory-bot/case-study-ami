# AMI WYE Programme: Senior Analytics Engineer case study

One set of metric definitions, tested datasets, a self-service layer, and an answer to the funder's question: *how do completion and outcomes differ for women, for youth, and between online and offline delivery?*

Synthetic data only. Built with **dbt + DuckDB (SQL)** and **Python**.

## Deliverables

| Brief task | Deliverable |
|---|---|
| 1. Metric definitions | [docs/01_metric_definitions.md](docs/01_metric_definitions.md) |
| 2. Datasets (SQL, validation, field docs) | [models/](models) (dbt SQL) · [tests/](tests) · [docs/02_datasets.md](docs/02_datasets.md) |
| 3. Self-service (Metabase) | [docs/03_metabase_self_service.md](docs/03_metabase_self_service.md) · working mock-up [dashboard/index.html](dashboard/index.html) · [screenshots](outputs/dashboard_screenshots) |
| 4. Funder summary (one page) | [docs/04_funder_summary.pdf](docs/04_funder_summary.pdf) |
| 5. Handover checklist | [docs/05_handover_checklist.md](docs/05_handover_checklist.md) |
| Website (all of the above, deployable to Netlify) | [site/](site) · see *Website and deployment* below |
| Deck (8 slides, speaker notes) | [deck/AMI_WYE_Case_Study.pptx](deck/AMI_WYE_Case_Study.pptx) (PDF copy alongside) |

## Headline results
- **Definitions:** adopt Dashboard B's *share of schedule* logic, with fixes: scheduled sessions only, enrolled as the denominator, and *unknown* (not 0%) when attendance is missing. Dashboard A's "≥6 sessions" is a different bar for 6-, 8- and 10-session cohorts.
- **Data quality:** 9 issues found and handled in code. The biggest: NG-WYE-OFF-02 has **no attendance data**, and both dashboards reported it as 0%.
- **Funder answer:** outcomes (+18 knowledge points, +11% median revenue, 4.2/5 satisfaction) are similar across groups; **completion is not**. Offline 63% vs online 22% (odds ×8.5 after adjustment), women 45% vs men 28%, and youth online only 13%.

## Run it

```bash
python3.12 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python scripts/run_pipeline.py        # workbook -> seeds -> dbt build (67 tests) -> analysis -> charts -> docs -> dashboard -> site/
cd deck && npm install && npm run build   # optional: rebuild the deck from outputs/deck_data.json
./scripts/screenshot_dashboard.sh         # optional: needs Google Chrome
dbt docs serve --profiles-dir .           # optional: browse lineage and column docs
```

## Website and deployment (Netlify)

`site/` is a static website built by the pipeline. It has a landing page, the interactive dashboard, the docs as web pages, the charts and the PDFs.

**How the dashboard gets its data.** The pipeline exports the dbt marts to `site/data/*.json`, and the dashboard (`site/dashboard/`) fetches those files in the browser. No server or database runs in production; the JSON files are the dashboard's API.

```
Excel → seeds → dbt build (DuckDB, 67 tests) → marts → scripts/build_dashboard_mockup.py → site/data/*.json → browser
```

| Data refresh | How |
|---|---|
| Today | Run `python scripts/run_pipeline.py`, commit `site/`, push. Netlify redeploys automatically. |
| Guard rail | GitHub Actions (`.github/workflows/pipeline.yml`) rebuilds from the workbook on every push, runs every dbt test, and fails if the committed `site/data` is stale. |
| Production option | Point dbt at the warehouse (Postgres/Snowflake), schedule the pipeline, and let Metabase read the marts directly. The JSON export then only feeds public or funder-facing pages. |

**Deploy:**
1. Netlify → *Add new site* → *Import from Git* → pick this repo. `netlify.toml` sets the publish directory to `site` with no build step.
2. Or from the CLI: `netlify deploy --dir site` (preview) and then `netlify deploy --dir site --prod`.

`dashboard/index.html` is the **offline** variant, with the data embedded so it opens from disk or the submission zip. `site/dashboard/index.html` is the **web** variant, which fetches the JSON and therefore needs HTTP (`cd site && python -m http.server`).

## Repository layout

```
dbt_project.yml          business rules as vars (75% completion, 30-day endline window, youth 18–35, score ranges)
seeds/                   raw workbook tabs (exported 1:1 by scripts/export_seeds.py)
models/staging/          typing, dedupe, range checks, flags         (views)
models/intermediate/     sessions held, attendance roll-up, valid baseline/endline selection
models/marts/            participant_outcomes, cohort_summary, segment_outcomes, dq_issues   (tables)
tests/                   singular tests + generic value_between test
analyses/                reconcile_dashboard_definitions.sql (Dashboard A vs B vs proposed)
scripts/                 pipeline runner, funder statistics, charts, docs and dashboard builders
dashboard/               dashboard template + offline build (data embedded)
site/                    the website Netlify publishes (landing page, web dashboard, data/*.json, docs, charts, files)
.github/workflows/       CI: rebuild from the workbook + run all tests on every push
deck/                    pptx generator (pptxgenjs) and output
docs/                    the written deliverables
outputs/                 charts, CIs (funder_comparisons.csv), regression (completion_model.csv)
```

## Key design choices
- **Nothing is cleaned at load.** Seeds are text; staging keeps raw values in `*_raw` columns and nulls invalid ones; every issue instance lands in `marts.dq_issues`.
- **Grain is explicit and tested:** one row per participant, and one row per cohort, with a test that totals reconcile.
- **Logic lives in dbt, not BI.** Metabase only counts pre-computed flags, so dashboards can't drift apart again.
- **Unknown ≠ zero.** Missing attendance gives NULL metrics and an "n/a" on dashboards, with the base n always shown.
- **Revenue is never pooled across KES and NGN:** each participant's % change is used, summarised by the median.
