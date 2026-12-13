# Women & Youth Enterprise Programme: Analytics Case Study

**AMI Senior Analytics Engineer case study.** This repo answers four questions:

- What should *active* and *completed* mean?
- Can programme teams trust the numbers?
- How can they explore the data without an analyst?
- What should we tell the funder?

It runs end to end: the raw workbook goes through **dbt + DuckDB (SQL)** and **Python**, and comes out as a responsive **React** website, a one-page funder summary and an 8-slide deck.

[![pipeline](https://github.com/gregory-bot/case-study-ami/actions/workflows/pipeline.yml/badge.svg)](https://github.com/gregory-bot/case-study-ami/actions/workflows/pipeline.yml)
![dbt](https://img.shields.io/badge/dbt-1.12-FF694B?logo=dbt&logoColor=white)
![DuckDB](https://img.shields.io/badge/DuckDB-2.0-FFF000?logo=duckdb&logoColor=black)
![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Netlify](https://img.shields.io/badge/deploy-Netlify-00C7B7?logo=netlify&logoColor=white)

> **Live site:** [case-study-ami.netlify.app](https://case-study-ami.netlify.app) · **Submission PDFs:** [docs/pdf/](docs/pdf)
> All data is **synthetic**. This is an independent case study, **not an official AMI website**.

![Home page](docs/images/home.png)

---

## Contents

1. [The brief](#the-brief)
2. [Headline results](#headline-results)
3. [Architecture](#architecture)
4. [Repository structure](#repository-structure)
5. [Deliverables](#deliverables)
   - [1. Metric definitions](#1-metric-definitions)
   - [2. Datasets, validation and field documentation](#2-datasets-validation-and-field-documentation)
   - [3. Self-service design (Metabase) and the dashboard](#3-self-service-design-metabase-and-the-dashboard)
   - [4. Funder summary](#4-funder-summary)
   - [5. Handover checklist](#5-handover-checklist)
   - [6. Presentation deck](#6-presentation-deck)
6. [Submission PDFs](#submission-pdfs)
7. [The website](#the-website)
8. [Data quality](#data-quality)
9. [Run it locally](#run-it-locally)
10. [Deploy to Netlify](#deploy-to-netlify)
11. [Testing and CI](#testing-and-ci)
12. [Design notes](#design-notes)

---

## The brief

The Women & Youth Enterprise (WYE) Programme runs cohorts in **Kenya and Nigeria**, some **online** and some **offline**. Two existing dashboards disagree on how many participants are "active" and "completed". The funder wants to know how completion and outcomes (knowledge gain, business revenue, satisfaction) differ **for women, for youth, and between online and offline delivery**.

The source is [`backend/data/raw/AMI Case Study - Senior Analytics Engineer.xlsx`](backend/data/raw), a workbook with four sheets:

| Sheet | Rows |
|---|---|
| Cohorts | 6 |
| Participants | 425 |
| Session attendance | 1,736 |
| Survey responses | 667 |

## Headline results

| | |
|---|---|
| **Definitions** | Adopt Dashboard B's *share of schedule* logic, with four fixes: count scheduled sessions only, use everyone enrolled as the denominator, report a missing value as *unknown* (not 0%), and use an explicit whole-session threshold (`ceil(0.75 × scheduled)`). |
| **Data quality** | Every issue is handled in code and logged in `marts.dq_issues`. The biggest: one offline cohort (NG-WYE-OFF-02, 66 people) has **no attendance data**, and both old dashboards reported it as **0%**. |
| **Funder answer** | Participants who answered both surveys gained **+18.3 knowledge points**, grew revenue by a median **+11.4%** and rated the programme **4.2 / 5**. These outcomes are **similar across groups**. **Completion is not.** |
| **Completion gaps** | **Offline 63% vs online 22%** (odds ×8.5 after adjusting for country, gender, age and cohort length; 95% CI 4.9–14.6). **Women 45% vs men 28%.** **Youth online: 13%**, against 68% for youth offline. |

## Architecture

```mermaid
flowchart LR
    X[Excel workbook<br/>4 sheets] -->|export_seeds.py| S[dbt seeds<br/>loaded as text]
    S --> STG[staging<br/>types, dedupe, flags]
    STG --> INT[intermediate<br/>sessions held, 75% rule,<br/>valid surveys]
    INT --> M[marts<br/>participant_outcomes<br/>cohort_summary<br/>segment_outcomes<br/>dq_issues]
    M -->|67 dbt tests| M
    M -->|funder_analysis.py<br/>make_charts.py| A[CIs, regression,<br/>charts, deck data]
    M -->|export_frontend_data.py| J[frontend/public/data<br/>*.json]
    J --> W[React site<br/>Netlify]
    M -.production.-> MB[Metabase]
```

- **The backend owns every definition.** The website, the deck and the funder summary only *count* flags that dbt has already computed. That is how the two old dashboards drifted apart, and it can't happen here.
- **The JSON files are the website's API.** In production nothing else runs: no server and no database. The export is deterministic (rows sorted, floats rounded), so CI can tell when the committed data is stale.
- **In production**, dbt points at the warehouse and Metabase reads the marts directly. The JSON export then feeds only public or funder-facing pages.

## Repository structure

```
.
├── backend/                     # the assignment: data, SQL, tests, analysis
│   ├── data/raw/                # the source workbook
│   ├── seeds/                   # workbook sheets exported 1:1 as CSV (text)
│   ├── models/
│   │   ├── staging/             # stg_*: typing, de-duplication, bad-value flags
│   │   ├── intermediate/        # int_*: sessions held, attendance, valid surveys
│   │   └── marts/               # participant_outcomes, cohort_summary, segment_outcomes, dq_issues
│   ├── tests/                   # singular tests (+ generic tests in models/*.yml)
│   ├── macros/                  # value_between test, proper_case, schema naming
│   ├── analyses/                # Dashboard A vs B vs proposed reconciliation
│   ├── scripts/                 # pipeline runner, analysis, charts, exports
│   ├── outputs/                 # charts, confidence intervals, regression, deck data
│   ├── offline_dashboard/       # single-file dashboard with data embedded (no server)
│   ├── dbt_project.yml          # business rules live here as vars
│   └── requirements.txt
├── frontend/                    # React + Vite + TypeScript website
│   ├── public/data/             # JSON exported from the marts (committed)
│   ├── public/content/          # deliverable markdown rendered on /docs
│   ├── public/files/            # PDFs, deck and offline dashboard for download
│   ├── src/                     # pages, components, metrics, formatting
│   └── scripts/screenshots.sh   # regenerates the images in this README
├── docs/                        # deliverables 01–05 (markdown), pdf/ (themed PDFs), images/
├── deck/                        # 8-slide deck (pptxgenjs) + PDF
├── netlify.toml                 # Netlify build for frontend/
└── .github/workflows/           # CI: dbt build + tests, data freshness, site build
```

---

## Deliverables

| # | Deliverable | Where |
|---|---|---|
| 1 | Metric definitions | [docs/01_metric_definitions.md](docs/01_metric_definitions.md) |
| 2 | SQL datasets, validation, field docs | [backend/models](backend/models) · [backend/tests](backend/tests) · [docs/02_datasets.md](docs/02_datasets.md) |
| 3 | Metabase self-service design + mock-up | [docs/03_metabase_self_service.md](docs/03_metabase_self_service.md) · website `/dashboard` · [offline copy](backend/offline_dashboard/index.html) |
| 4 | One-page funder summary | [docs/pdf/04_funder_summary.pdf](docs/pdf/04_funder_summary.pdf) |
| 5 | Handover checklist | [docs/05_handover_checklist.md](docs/05_handover_checklist.md) |
| 6 | Deck (8 slides, speaker notes) | [deck/AMI_WYE_Case_Study.pptx](deck/AMI_WYE_Case_Study.pptx) · [PDF](deck/AMI_WYE_Case_Study.pdf) |

### 1. Metric definitions

📄 [docs/01_metric_definitions.md](docs/01_metric_definitions.md)

Dashboard A and Dashboard B measured different things under the same names. The document compares them line by line, then proposes one definition per metric. Each definition states its grain, denominator, filters and edge cases.

| Metric | Definition | Why |
|---|---|---|
| **Started** | Attended ≥1 scheduled session | This was Dashboard A's "active". It measures reach, not engagement. |
| **Active** | Attended ≥1 of the **last 2 sessions held** | It can fall, so it is an early warning for Learning Solutions Managers. |
| **Completed** | Attended ≥ `ceil(0.75 × sessions_scheduled)` scheduled sessions | Fair across 6-, 8- and 10-session cohorts. A fixed "6 sessions" is not. |
| **Valid baseline / endline** | Baseline on or before the start date; endline 0–30 days after the end date | Pre and post must bracket the programme. |
| **Knowledge gain** | Endline minus baseline score, for people with both | Paired measure, with no survivor mix-up. |
| **Revenue change** | Each person's own % change, summarised by the **median** | Comparable across KES and NGN, and robust to outliers. |
| **Satisfaction** | Mean of a 1–5 endline score | Out-of-range values are set to NULL and logged. |

Shared rules apply throughout:

- The denominator is everyone enrolled.
- **Unknown is not zero.**
- Youth means age 18–35.
- Every threshold is a dbt `var` in [`backend/dbt_project.yml`](backend/dbt_project.yml), so changing a rule is a one-line, reviewable change.

The reconciliation below shows completion under Dashboard A, Dashboard B and the proposed definition, side by side:

![Dashboard A vs B vs proposed](backend/outputs/charts/dashboard_reconciliation.png)

### 2. Datasets, validation and field documentation

📄 [docs/02_datasets.md](docs/02_datasets.md). The field dictionary is generated from the dbt YAML, so it can't drift from the code.

| Layer | Models | What happens |
|---|---|---|
| Seeds | `raw_cohorts`, `raw_participants`, `raw_session_attendance`, `raw_survey_responses` | Workbook sheets exported 1:1 as text. Nothing is cleaned at load. |
| Staging (views) | `stg_*` | Types are cast, duplicates removed, and bad values flagged, not deleted. |
| Intermediate | `int_cohort_status`, `int_participant_attendance`, `int_participant_surveys` | Sessions held to date, the 75% rule, and the valid baseline and endline for each person. |
| **Marts (tables)** | **`participant_outcomes`** (1 row per participant) · **`cohort_summary`** (1 row per cohort) · **`segment_outcomes`** (1 row per dimension × group) · **`dq_issues`** (1 row per issue) | What Metabase, the website and the analysis read. |

**Validation:** 67 dbt tests. 62 pass and 5 warn on purpose, to surface known source-data issues without blocking the build.

- Uniqueness, not-null and relationships.
- Accepted values.
- A custom `value_between` generic test.
- Singular tests, for example:
  - attendance belongs to the participant's own cohort;
  - completion never exceeds 100%;
  - the marts reconcile with each other.

### 3. Self-service design (Metabase) and the dashboard

📄 [docs/03_metabase_self_service.md](docs/03_metabase_self_service.md)

The design covers:

- who uses what (Learning Solutions Managers, Programme Managers, M&E, the funder);
- which marts Metabase exposes as models;
- which filters exist;
- how definitions are locked in dbt, so Metabase never re-derives them.

The website's **Dashboard** page is a working mock-up of that Metabase layer on the real mart data:

- Filters are country, cohort, delivery mode, gender and age band.
- Filters live in the URL, so any view can be shared as a link.

**Cohort overview.** Eight KPI tiles: enrolled, started, active, completed, endline response, knowledge gain, revenue change and satisfaction. Below them are an attendance funnel per cohort and a completion chart. The cohort with no data shows **n/a**, never 0%.

![Dashboard: cohort overview](docs/images/dashboard-overview.png)

**Women, youth & mode.** The funder's question as four comparison charts: completion, knowledge gain, median revenue change and satisfaction. The focus group is in teal and the comparison group in grey. Hover over or tap any bar to see its base n.

![Dashboard: women, youth and mode](docs/images/dashboard-groups.png)

**Participant follow-up.** A list for Learning Solutions Managers of who has stopped attending, or has no valid endline. It is searchable, can be limited to people who need follow-up, and exports to CSV.

![Dashboard: participant follow-up](docs/images/dashboard-participants.png)

**Data quality.** Every issue type, how severe it is, how many rows it affects and how the pipeline handles it, with record-level detail underneath.

![Dashboard: data quality](docs/images/dashboard-quality.png)

> A **single-file offline copy** with the data embedded is at [`backend/offline_dashboard/index.html`](backend/offline_dashboard/index.html). It is also downloadable from the site. Open it in any browser; no server is needed.

### 4. Funder summary

📄 [docs/pdf/04_funder_summary.pdf](docs/pdf/04_funder_summary.pdf) is one page, written for a non-technical funder. It covers:

- the answer;
- the four comparisons, with sample sizes;
- what is and isn't certain (confidence intervals are in [`backend/outputs/funder_comparisons.csv`](backend/outputs/funder_comparisons.csv));
- three recommendations.

![Funder comparisons](backend/outputs/charts/funder_segments.png)

The website's **Findings** page presents the same story interactively. It highlights *youth online*, the group most at risk.

![Findings page](docs/images/findings.png)

### 5. Handover checklist

📄 [docs/05_handover_checklist.md](docs/05_handover_checklist.md)

The checklist is for the analyst who owns the pipeline day to day. It covers:

- what to check on every run (zero errors, new warnings, high-severity data-quality issues);
- weekly spot checks;
- adding a new cohort;
- changing a definition safely (dbt `vars` only, never inside Metabase);
- a seven-point pull-request review checklist;
- where everything lives.

### 6. Presentation deck

📊 [deck/AMI_WYE_Case_Study.pptx](deck/AMI_WYE_Case_Study.pptx) ([PDF](deck/AMI_WYE_Case_Study.pdf)) has eight slides with speaker notes:

1. Problem
2. Definitions
3. Data quality
4. Datasets
5. Self-service
6. Funder answer
7. Recommendations
8. Handover

Every figure is read from `backend/outputs/deck_data.json`, so the deck never hard-codes a number. To rebuild it:

```bash
cd deck && npm install && node build_deck.js
```

<details>
<summary><b>All analysis charts</b> (generated by <code>backend/scripts/make_charts.py</code>)</summary>

| Completion by cohort | Completion by group |
|---|---|
| ![](backend/outputs/charts/cohort_completion.png) | ![](backend/outputs/charts/completion_by_group.png) |
| **Who answers the endline survey** | **Definition reconciliation** |
| ![](backend/outputs/charts/response_bias.png) | ![](backend/outputs/charts/dashboard_reconciliation.png) |

</details>

## Submission PDFs

Every written deliverable is also printed to PDF in the website's theme: the same fonts, colours and gradient header, with page numbers. The PDFs are in [`docs/pdf/`](docs/pdf) and can be downloaded from each page of the site.

| PDF | What it is |
|---|---|
| [00 Submission overview](docs/pdf/00_submission_overview.pdf) | **Start here.** A cover page, the brief, a table matching each item the brief asked for to what is submitted, the project's story in seven steps, and how to review it in ten minutes |
| [01 Metric definitions](docs/pdf/01_metric_definitions.pdf) | Task 1 |
| [02 Datasets, validation and field documentation](docs/pdf/02_datasets.pdf) | Task 2 |
| [03 Self-service layer (Metabase)](docs/pdf/03_metabase_self_service.pdf) | Task 3, with the dashboard mock-up screenshots |
| [04 Funder summary](docs/pdf/04_funder_summary.pdf) | Task 4 (one page) |
| [05 Handover checklist](docs/pdf/05_handover_checklist.pdf) | Task 5 |

To rebuild them (needs Google Chrome), then assemble the submission folder and zip:

```bash
cd backend
python scripts/build_pdfs.py
CANDIDATE_NAME="Your Name" python scripts/package_submission.py
```

---

## The website

A React single-page app in [`frontend/`](frontend). It has four routes and works on every screen size, from 320px phones to wide desktops.

| Route | What it is for |
|---|---|
| `/` | Hero with the programme question and "I want to…" shortcuts, headline stats, key findings, how the pipeline works, and downloads |
| `/dashboard` | The self-service mock-up described above (4 tabs, URL filters, CSV export) |
| `/findings` | The funder answer, with charts, the definition reconciliation, caveats and recommendations |
| `/docs/:slug` | Deliverables 1, 2, 3 and 5, rendered from the same markdown files as in `docs/` |

On mobile:

- the navigation collapses into a menu;
- the dashboard filters fold into a panel;
- tabs and wide tables scroll sideways, with the first column pinned.

| Home | Dashboard | Findings |
|---|---|---|
| ![Mobile home](docs/images/mobile-home.png) | ![Mobile dashboard](docs/images/mobile-dashboard.png) | ![Mobile findings](docs/images/mobile-findings.png) |

The documentation pages render the markdown deliverables, with links into the code on GitHub:

![Docs page](docs/images/docs.png)

## Data quality

Nothing is dropped silently or fixed by hand. Every issue is flagged in staging, handled by a rule, and logged in `marts.dq_issues`.

| Issue | Severity | Rows | Handling |
|---|---|---|---|
| Cohort with no attendance data (NG-WYE-OFF-02) | high | 1 cohort / 66 people | Attendance metrics set to NULL (unknown); cohort excluded from completion rates |
| Endline outside the 30-day window | medium | 9 | Not a valid endline; excluded |
| Session beyond the schedule | medium | 9 | Kept for audit; not counted toward active or completed |
| Knowledge score out of range | medium | 5 | Set to NULL; excluded from knowledge change |
| Satisfaction out of range | medium | 3 | Set to NULL; excluded from satisfaction |
| Endline without a baseline | low | 32 | Counts toward response rate and satisfaction; excluded from change metrics |
| Baseline before enrolment | low | 4 | Kept; likely an `enrolment_date` entry error, to raise with the programme team |

Duplicate attendance rows (Zoom plus ODK) are removed in staging and covered by tests.

## Run it locally

**Requirements:**

- Python 3.12
- Node 20+
- Google Chrome (optional, for screenshots and PDFs)

### Backend: workbook → dbt → marts → JSON

```bash
python3.12 -m venv .venv && source .venv/bin/activate
pip install -r backend/requirements.txt

cd backend
python scripts/run_pipeline.py
```

`run_pipeline.py` runs these steps:

1. Export the workbook sheets to seeds.
2. `dbt build`: models plus 67 tests.
3. Run the analyses.
4. Generate the dbt docs.
5. Run the funder statistics.
6. Draw the charts.
7. Build the data dictionary.
8. Build the offline dashboard.
9. Write the deck data.
10. Write the JSON to `frontend/public/`.

Optional:

```bash
dbt docs serve --profiles-dir .                      # lineage and column docs
python scripts/build_pdfs.py                         # themed PDFs -> docs/pdf (needs Chrome)
CANDIDATE_NAME="Your Name" python scripts/package_submission.py   # submission folder + zip
```

### Frontend: the React site

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173
npm run build        # type-check + production build to frontend/dist
npm run screenshots  # after a build: regenerate docs/images/*.png
```

When the data changes, re-run the backend pipeline, then commit `frontend/public/data/`. The site picks the new data up on the next deploy.

## Deploy to Netlify

[`netlify.toml`](netlify.toml) is already configured, so you only need to link the repository:

1. On Netlify: **Add new site → Import an existing project →** pick this GitHub repo.
2. Netlify reads `netlify.toml`, so keep the defaults:

   | Setting | Value |
   |---|---|
   | Base directory | `frontend` |
   | Build command | `npm run build` |
   | Publish directory | `frontend/dist` |
   | Node version | 20 |

3. **Deploy.** Every push to `main` redeploys.

The config also handles:

- client-side routes (`/dashboard`, `/docs/...` → `index.html`);
- no caching on `/data/*`, so new data shows immediately;
- long caching on hashed assets.

Netlify needs no Python or database, because the data is committed JSON.

## Testing and CI

[`.github/workflows/pipeline.yml`](.github/workflows/pipeline.yml) runs on every push and pull request.

| Job | What it checks |
|---|---|
| **backend** | Rebuilds everything from the raw workbook and runs all 67 dbt tests (fails on any error). It also fails if the committed `frontend/public/data/*.json` no longer matches the marts. |
| **frontend** | `npm ci`, then a TypeScript type-check and a production build, the same build Netlify runs. |

## Design notes

**Theme.** The site follows the public visual style of [africanmanagers.com](https://www.africanmanagers.com/):

- a deep-teal to cyan gradient hero;
- two-tone pill buttons with an arrow segment;
- overlapping coloured circles;
- coral and amber accents.

Fonts are open-source stand-ins: **Baloo 2** for headings and **Fira Sans** for body text.

**Chart colours** are chosen for meaning and checked for colour-blind safety:

| Colour | Meaning |
|---|---|
| Teal | Focus group |
| Grey | Comparison group |
| Coral | Only the one at-risk group (youth online) |

Every bar is directly labelled, so colour is never the only cue. AMI's own UI teal is used for interface elements only, because it fails the colour-blind separation check against coral.

**Numbers** use half-up rounding everywhere (Python, SQL, TypeScript), so every page shows the same figure. Missing values render as **n/a**, never 0.

**Images and branding.** No AMI photographs or logos are copied into this repository. The hero circles show live data instead. To add a photo you hold a licence for, place it at `frontend/public/images/hero.jpg`; it appears in the main hero circle automatically.

**Accessibility:**

- semantic landmarks;
- keyboard-reachable tabs and menus;
- visible focus states;
- alt text on every chart image;
- tables as the accessible fallback for charts.

---

<sub>Independent case study prepared for the African Management Institute recruitment process. All participant data is synthetic: IDs, values and the programme are invented.</sub>
