-- Why Dashboard A and Dashboard B disagree, cohort by cohort.
--   A: active = attended >=1 session (any row);      completed = attended >=6 sessions (any rows)
--   B: active = attended >=1 of the cohort's last 2; completed = attended >=75% of scheduled
--   Proposed: as B, but counting only distinct SCHEDULED sessions, ceil() for the 75% threshold,
--             denominator = enrolled, and NULL (not 0%) when a cohort has no attendance data.
with raw_att as (
    select participant_id, cohort_code,
           count(*)                                    as rows_any,
           count(distinct session_number)              as sessions_any,
           max(session_number)                         as max_session
    from {{ ref('stg_session_attendance') }}
    group by all
),
last_two as (
    select a.participant_id, bool_or(a.session_number > c.sessions_scheduled - 2) as in_last_two_incl_extra
    from {{ ref('stg_session_attendance') }} a join {{ ref('stg_cohorts') }} c using (cohort_code)
    group by 1
),
p as (
    select po.*, coalesce(r.sessions_any, 0) as sessions_any, coalesce(l.in_last_two_incl_extra, false) as b_active_raw
    from {{ ref('participant_outcomes') }} po
    left join raw_att r using (participant_id)
    left join last_two l using (participant_id)
)
select
    cohort_code,
    any_value(sessions_scheduled)                                             as sessions_scheduled,
    count(*)                                                                  as enrolled,
    round(avg((sessions_any >= 1)::int), 3)                                   as a_active_rate,
    round(avg((sessions_any >= 6)::int), 3)                                   as a_completion_rate,
    round(avg(b_active_raw::int), 3)                                          as b_active_rate,
    round(avg((sessions_any >= 0.75 * sessions_scheduled)::int), 3)           as b_completion_rate,
    round(avg(is_active::int), 3)                                             as proposed_active_rate,
    round(avg(is_completed::int), 3)                                          as proposed_completion_rate
from p
group by cohort_code
order by cohort_code
