# 1. Metric definitions

**Decision: adopt Dashboard B's concepts, with four fixes.** Retire Dashboard A's definitions, and keep A's "attended ≥1 session" under a new name, **Started**.

## Why not Dashboard A, and what B is missing

| | Dashboard A | Dashboard B | Problem |
|---|---|---|---|
| Active | attended ≥1 session | attended ≥1 of the cohort's last 2 sessions | A's "active" is really *ever started*: it saturates at ~93% and never falls, so it can't flag drop-off. |
| Completed | attended ≥6 sessions | attended ≥75% of scheduled | A's fixed 6 is a different bar for each cohort: 100% of a 6-session cohort but 60% of a 10-session one. KE-WYE-ON-02 shows 43% under A but 4% under B, and NG-WYE-ON-01 shows 6% under A but 26% under B. |

B is the right idea but has three gaps the data exposes:
1. It counts **unscheduled sessions** (9 rows record sessions 9–10 in two 8-session offline cohorts, after end_date). NG-WYE-OFF-01 completion is 61% under B as built and 57% once only scheduled sessions count.
2. It shows **0% for a cohort with no attendance data** (NG-WYE-OFF-02: 66 people, 0 ODK rows, yet 50 endlines). The true value is *unknown*, and 0% drags down every offline average.
3. It doesn't define what "last two" means **while a cohort is still running**.

The proposed definitions fix all three, and the fourth fix sets a whole-session threshold (`ceil`) so rounding is explicit.

All thresholds are dbt `vars` in [backend/dbt_project.yml](../backend/dbt_project.yml), so changing a rule is a one-line, reviewable change.

---

## Shared conventions

- **Grain of the source:** one row per enrolled participant ([participant_outcomes](../backend/models/marts/participant_outcomes.sql)). Every rate is an aggregate of participant-level flags, so dashboards never re-derive logic.
- **Default denominator = enrolled participants** (intention-to-treat). People who enrolled but never attended stay in the denominator. The data has no withdrawal field; if one is added, report "excl. withdrawals" as a separate, labelled metric.
- **Unknown is not zero.** If a cohort has no attendance data, its attendance metrics are `NULL` and it is excluded from attendance rates. The base n is always shown (`completion_base_n`).
- **Attended session** = a distinct `session_number` between 1 and `sessions_scheduled` for the participant's own cohort, after removing duplicates on (participant, cohort, session).
- **Sessions held** = scheduled sessions on or before the as-of date (weekly from `start_date`). It equals `sessions_scheduled` once the cohort has ended.
- **Youth** = age 18–35 inclusive at enrolment. **Women** = gender `Female` as self-reported.

## Started (formerly Dashboard A's "active")
- **Definition:** attended ≥1 scheduled session.
- **Grain:** participant. **Rate:** started ÷ enrolled, in cohorts with attendance data.
- **Use:** reach and onboarding. Answers "did people show up at all?"

## Active participant
- **Definition:** attended ≥1 of the **last 2 sessions held** as of the reporting date. For a finished cohort that means its last 2 *scheduled* sessions.
- **Grain:** participant. **Rate:** active ÷ enrolled.
- **Filters:** scheduled sessions only; cohorts with attendance data only.
- **Edge cases:**
  - Mid-cohort, it rolls forward each week, so an LSM can see who is drifting now.
  - Before session 2 only one session has been held, so it means "attended session 1".
  - Before session 1 it is `NULL` (cohort Not started).
  - Make-up sessions numbered above the schedule do not count.
- **Why this one:** it is the only definition that can fall, so it is the early-warning signal LSMs need to intervene before completion is lost.

## Completion
- **Definition:** attended at least `ceil(0.75 × sessions_scheduled)` distinct scheduled sessions. That is 5 of 6, 6 of 8 and 8 of 10.
- **Grain:** participant. **Rate:** completed ÷ enrolled.
- **Filters:** cohorts with attendance data. Rates for cohorts still In progress are **provisional** and labelled as such.
- **Edge cases:**
  - Duplicate Zoom/ODK rows count once.
  - Sessions beyond the schedule don't count. They are kept in [dq_issues](../backend/models/marts/dq_issues.sql) for audit.
  - Attendance logged against a different cohort fails a test and is not counted.
  - If `sessions_scheduled` changes mid-cohort, the current value is used and the change is noted in the run log.
- **Why proportional:** cohorts are 6, 8 and 10 sessions long. Only a share of the schedule means the same thing in each, so it is the only fair way to compare online with offline, or Kenya with Nigeria.

## Survey response rate
- **Valid baseline:** submitted **on or before** the cohort `start_date` (session 1). If there are several, the latest is used (closest to the programme).
- **Valid endline:** submitted **0–30 days after** the cohort `end_date` (business rule). If there are several, the earliest is used.
- **Baseline response rate** = participants with a valid baseline ÷ enrolled.
- **Endline response rate** = participants with a valid endline ÷ enrolled. It is final only once `end_date + 30` has passed (`endline_window_closed`).
- **Also reported:** endline response among completers and among non-completers, as a non-response bias check. Completers respond far more (94% vs 38% in KE-WYE-OFF-01).
- **Edge cases:**
  - A late endline (>30 days, 9 rows) does not count, and is flagged `endline_after_30_day_window`.
  - A response with an out-of-range score still **counts as a response**. Only the invalid field is nulled.
  - A baseline dated before the enrolment date (4 rows) is kept, because it is still pre-programme, and flagged for the programme team.

## Baseline-to-endline change
Computed per participant, then aggregated. Only **paired** participants are used (valid baseline *and* valid endline for that measure), and the paired n is shown next to every figure.

| Measure | Participant-level | Aggregate | Rules |
|---|---|---|---|
| Knowledge | endline − baseline score (points) | mean (median also available) | Both scores must be in 0–100; out-of-range values (5 rows) are nulled. |
| Revenue | (endline − baseline) ÷ baseline | **median** % change; share who increased | Baseline must be > 0 and both answers in the same currency. **Never sum or average revenue across KES and NGN.** Absolute medians are shown per currency only. Nominal, not inflation-adjusted. |
| Satisfaction | endline score (1–5) | mean; % scoring 4–5 | Endline only, so it is a level, not a change. Out-of-range values (0, 7, 9) are nulled. |

- **Why the median for revenue:** self-reported revenue is skewed. A % change makes Kenyan and Nigerian businesses comparable without an exchange rate.
- **Edge cases:**
  - Endline without a baseline (32 people) counts toward the response rate and satisfaction, but not toward change.
  - A baseline revenue of 0 gives no % change (division by zero).
