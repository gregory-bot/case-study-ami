-- cohort_summary: ONE ROW PER COHORT. Pre-aggregated from participant_outcomes so
-- every dashboard and every analyst gets the same numbers.
-- Rates use ENROLLED participants as the denominator unless the column name says otherwise.
-- Attendance metrics are NULL for cohorts with no attendance data (unknown, not zero).
with po as (select * from {{ ref('participant_outcomes') }}),
     c  as (select * from {{ ref('int_cohort_status') }})

select
    c.cohort_code,
    c.country,
    c.delivery_mode,
    c.start_date,
    c.end_date,
    c.sessions_scheduled,
    c.cohort_status,
    c.has_attendance_data,
    c.endline_window_closed,
    any_value(po.sessions_required_to_complete)                                  as sessions_required_to_complete,

    -- enrolment mix
    count(*)                                                                     as enrolled,
    avg(po.is_woman::int)                                                        as share_women,
    avg(po.is_youth::int)                                                        as share_youth,

    -- attendance funnel
    count(*) filter (where po.is_started)                                        as started,
    count(*) filter (where po.is_active)                                         as active,
    count(*) filter (where po.is_completed)                                      as completed,
    case when c.has_attendance_data then avg(po.is_started::int)   end           as start_rate,
    case when c.has_attendance_data then avg(po.is_active::int)    end           as active_rate,
    case when c.has_attendance_data then avg(po.is_completed::int) end           as completion_rate,
    case when c.has_attendance_data then avg(po.attendance_rate)   end           as avg_attendance_rate,

    -- survey response
    count(*) filter (where po.has_valid_baseline)                                as baseline_responses,
    count(*) filter (where po.has_valid_endline)                                 as endline_responses,
    count(*) filter (where po.has_late_endline_only)                             as late_endlines_excluded,
    avg(po.has_valid_baseline::int)                                              as baseline_response_rate,
    avg(po.has_valid_endline::int)                                               as endline_response_rate,
    avg(po.has_valid_endline::int) filter (where po.is_completed)                as endline_response_rate_completers,
    avg(po.has_valid_endline::int) filter (where not po.is_completed)            as endline_response_rate_non_completers,

    -- outcomes (paired = valid baseline AND valid endline for that measure)
    count(*) filter (where po.has_paired_knowledge)                              as paired_knowledge_n,
    avg(po.baseline_knowledge_score) filter (where po.has_paired_knowledge)      as avg_baseline_knowledge,
    avg(po.endline_knowledge_score)  filter (where po.has_paired_knowledge)      as avg_endline_knowledge,
    avg(po.knowledge_change)                                                     as avg_knowledge_change,

    any_value(po.revenue_currency)                                               as revenue_currency,
    count(*) filter (where po.has_paired_revenue)                                as paired_revenue_n,
    median(po.baseline_monthly_revenue) filter (where po.has_paired_revenue)     as median_baseline_revenue,
    median(po.endline_monthly_revenue)  filter (where po.has_paired_revenue)     as median_endline_revenue,
    median(po.revenue_change_pct)                                                as median_revenue_change_pct,
    avg((po.revenue_change_pct > 0)::int)                                        as share_revenue_increased,

    count(po.satisfaction_score)                                                 as satisfaction_n,
    avg(po.satisfaction_score)                                                   as avg_satisfaction,
    avg(po.is_satisfied::int)                                                    as share_satisfied,

    -- data quality
    count(*) filter (where po.dq_flags <> '')                                    as participants_with_dq_flags
from c
join po using (cohort_code)
group by c.cohort_code, c.country, c.delivery_mode, c.start_date, c.end_date,
         c.sessions_scheduled, c.cohort_status, c.has_attendance_data, c.endline_window_closed
