# 5. Handover: maintaining the WYE datasets and dashboards

For the Data Analyst who owns this day to day, and for whoever reviews their changes.

## Every run (nightly, or before any report goes out)
- [ ] `cd backend && python scripts/run_pipeline.py` completes with **0 errors** (it exports seeds, then runs `dbt build`, the analysis and the charts, and refreshes the website data in `frontend/public/data`). Commit that data so Netlify redeploys.
- [ ] Read the **warnings**. The known ones are listed in `docs/02_datasets.md`; any *new* warning type, or a count that jumps, gets investigated before anyone reads a dashboard.
- [ ] Check `marts.dq_issues` for **high** severity. Today that is NG-WYE-OFF-02 with no attendance. Chase the ESO partner for the ODK forms; don't patch the numbers.
- [ ] Confirm "data as of" on the Metabase dashboards matches today's run.

## Weekly
- [ ] Spot-check one cohort end to end: Zoom export or ODK form → `stg_session_attendance` → its row in `cohort_summary`.
- [ ] Any cohort that has held a session should have attendance rows within 7 days. If not, raise it with the PM.
- [ ] Look at the data-team inbox. Anything asked twice becomes a saved question in Metabase.

## When a new cohort starts
- [ ] Add it to the cohorts source with `sessions_scheduled`, `start_date` and `end_date` (`end_date` = start + 7 × (sessions − 1)).
- [ ] Run the pipeline. The `int_cohort_status` and `relationships` tests confirm the new code joins cleanly.
- [ ] Add it to the Metabase Cohort filter if the values are not auto-synced.

## When the definitions or rules change
- [ ] Change **only** the `vars` in `backend/dbt_project.yml` (thresholds, windows, youth age band) or the model SQL. **Never** fix a number inside a Metabase question.
- [ ] Update `docs/01_metric_definitions.md` and the column `description` in the YAML in the same pull request.
- [ ] Re-run `backend/analyses/reconcile_dashboard_definitions.sql` and put a before/after table in the PR, so the PMs see which numbers move and why.

## How I review a change (pull request checklist)
1. **Intent:** the PR says what question it answers or what it fixes, and links the request.
2. **Grain:** for every model touched, is it still one row per participant (or per cohort)? The `unique` test on the key must pass. A join that adds rows is the most common silent bug.
3. **Definitions:** no business logic in Metabase; no hard-coded thresholds in SQL (use `var()`); rates still use the agreed denominator (enrolled); unknown stays NULL, not 0.
4. **Tests:** new columns have a description; new rules have a test; nothing is deleted from `dq_issues` without the source being fixed.
5. **Evidence:** the PR shows `dbt build` output and a before/after of the cohort_summary rows that changed. If a headline number moves by more than 2 points, explain it.
6. **Readability:** CTEs named for what they hold, one transformation per model layer, and comments explain *why* rather than *what*.
7. **Pairing:** for the analyst's first few PRs I review live with them, and we write any new rule we agree into this checklist.

## Where things live
| Need | Where |
|---|---|
| Metric definitions | `docs/01_metric_definitions.md` |
| Field docs and tests | `backend/models/**/_*.yml` → `docs/02_datasets.md` (generated) and `dbt docs serve` |
| Business-rule parameters | `vars` in `backend/dbt_project.yml` |
| Data-quality log | `marts.dq_issues` |
| Funder figures with confidence intervals | `backend/outputs/funder_comparisons.csv`, `backend/outputs/completion_model.csv` |
| Website and its data | `frontend/` (React); data in `frontend/public/data/*.json`, exported by `backend/scripts/export_frontend_data.py` |
