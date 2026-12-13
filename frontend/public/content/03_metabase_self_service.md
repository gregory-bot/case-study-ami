# 3. Self-service layer (Metabase)

**Goal:** LSMs and PMs answer their weekly questions themselves, and every answer uses the same definitions. They can't re-define "completion" because they never compute it: the flags arrive pre-computed from dbt.

**Mock-up:** the [Dashboard](../frontend/src/pages/Dashboard.tsx) page of the website is a working, filterable mock-up on the real mart data (screenshots in [docs/images/](images)). A single-file offline copy with the data embedded is at [backend/offline_dashboard/index.html](../backend/offline_dashboard/index.html). Both aggregate the same participant-level flags that Metabase would.

## Design principles
1. **Logic lives in dbt, not in Metabase.** Metabase only counts and averages pre-computed flags (`is_completed`, `has_valid_endline`…). Changing a definition is a dbt pull request, never a dashboard edit.
2. **One curated collection.** "WYE Programme – Certified" holds the models, saved questions and dashboards. Raw and staging schemas are hidden from LSM/PM groups.
3. **Every number shows its n,** and "unknown" shows as *n/a*, never 0%.
4. **Definitions are pinned** as a text card on every dashboard and in each model's column descriptions (synced from dbt YAML).

## Models (Metabase "Models", built on dbt marts)

| Metabase model | Source | Grain | Used for |
|---|---|---|---|
| **WYE Participants** | `marts.participant_outcomes` | participant | Everything ad hoc: counts, rates, outcome breakdowns, follow-up lists |
| **WYE Cohorts** | `marts.cohort_summary` | cohort | Fast cohort scorecards; numbers identical to the funder report |
| **WYE Segments** | `marts.segment_outcomes` | dimension × segment | Funder view (women / youth / mode); pre-aggregated, no logic in BI |
| **WYE Data Quality** | `marts.dq_issues` | issue instance | DQ tab; data team triage |

Model metadata: set semantic types (`participant_id` = Entity Key, `cohort_code` = FK to WYE Cohorts, rates = Percentage, revenue = Currency, *not* summable). Hide technical columns (`dq_flags` stays visible on the participant list only).

## Metrics (Metabase "Metrics" on WYE Participants)
Defined once and reused by every question:

| Metric | Metabase definition |
|---|---|
| Enrolled | Count of rows |
| Start rate | Average of `is_started` (rows where `has_attendance_data` = true) |
| Active rate | Average of `is_active` (same filter) |
| Completion rate | Average of `is_completed` (same filter) |
| Baseline / endline response rate | Average of `has_valid_baseline` / `has_valid_endline` |
| Knowledge gain | Average of `knowledge_change` |
| Revenue change (median) | Median of `revenue_change_pct` |
| Satisfaction | Average of `satisfaction_score`; Satisfied = average of `is_satisfied` |

## Dashboard filters (wired to every card)

| Filter | Field | Widget | Default |
|---|---|---|---|
| Country | `country` | dropdown | All |
| Cohort | `cohort_code` | dropdown, **linked to Country** | All |
| Delivery mode | `delivery_mode` | Online / Offline | All |
| Gender | `gender` | Female / Male | All |
| Age band | `age_band` | Youth (18-35) / Adult (36+) | All |
| Cohort status | `cohort_status` | dropdown | Completed + In progress |

## Dashboards and saved questions

**1. Cohort overview** (PMs and LSMs, weekly)
- KPI tiles: Enrolled · Started · Active · Completed · Endline response · Knowledge gain · Revenue change · Satisfaction
- Attendance funnel by cohort (table: started → active → completed)
- Outcomes by cohort (table with paired n)
- Attendance by session number per cohort (line): shows where drop-off happens

**2. Women, youth & delivery mode** (funder view)
- Completion, knowledge gain, revenue change and satisfaction for Women vs Men, Youth vs Adult, Offline vs Online (bar pairs with n in tooltip)
- Gender × mode and age band × mode tables (from WYE Segments)

**3. Participant follow-up list** (LSMs, during a cohort)
- Saved question: *Enrolled, not active in last 2 sessions*. LSMs call these people this week.
- Saved question: *Cohort ended, no valid endline yet, window still open*. Chase before day 30.
- Both export to CSV and can be subscribed to (Monday email).

**4. Data quality** (data team, PMs)
- Issues by type and severity; drill-through to records. Cohorts with no attendance data appear here first.

## Permissions and governance
- **LSM/PM group:** view and ad-hoc query on the Certified collection models only; can save to personal collections.
- **Data team:** curate the Certified collection; changes go through the review checklist in [05_handover_checklist.md](05_handover_checklist.md).
- **Freshness:** dbt runs nightly after the Zoom/ODK loads; a "Data as of" text card reads `max(as_of_date)`.
- **Adoption check:** after 4 weeks, compare repeated questions in the data-team inbox with Metabase usage analytics, and add a saved question for any question asked twice.
