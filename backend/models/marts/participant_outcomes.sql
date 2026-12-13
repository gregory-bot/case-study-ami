-- participant_outcomes: ONE ROW PER ENROLLED PARTICIPANT.
-- The single source for participant-level metrics and the main Metabase model.
-- Aggregate it with the definitions in docs/01_metric_definitions.md; never re-derive flags in a dashboard.
with p   as (select * from {{ ref('stg_participants') }}),
     c   as (select * from {{ ref('int_cohort_status') }}),
     att as (select * from {{ ref('int_participant_attendance') }}),
     srv as (select * from {{ ref('int_participant_surveys') }})

select
    -- identity & segments ----------------------------------------------------------
    p.participant_id,
    p.cohort_code,
    c.country,
    c.delivery_mode,
    c.cohort_status,
    p.gender,
    p.age,
    p.age_band,
    p.is_youth,
    p.gender = 'Female'                                                   as is_woman,
    case when p.gender = 'Female' and p.is_youth then 'Young woman (18-35)'
         when p.gender = 'Female'                then 'Woman (36+)'
         when p.is_youth                         then 'Young man (18-35)'
         else 'Man (36+)' end                                             as gender_age_group,
    p.business_sector,
    p.enrolment_date,

    -- attendance (NULL = unknown because the cohort has no attendance data) --------
    att.has_attendance_data,
    att.sessions_scheduled,
    att.sessions_held,
    att.sessions_required_to_complete,
    att.sessions_attended,
    att.unscheduled_sessions_attended,
    att.attendance_rate,
    case when att.has_attendance_data then att.sessions_attended >= 1 end as is_started,
    att.attended_recent_sessions                                          as is_active,
    case when att.has_attendance_data
         then att.sessions_attended >= att.sessions_required_to_complete end
                                                                          as is_completed,

    -- surveys -----------------------------------------------------------------------
    srv.baseline_response_id is not null                                  as has_valid_baseline,
    srv.endline_response_id  is not null                                  as has_valid_endline,
    srv.has_any_endline,
    srv.has_late_endline_only,
    srv.baseline_submitted_date,
    srv.endline_submitted_date,
    srv.endline_days_after_end,

    srv.baseline_knowledge_score,
    srv.endline_knowledge_score,
    srv.endline_knowledge_score - srv.baseline_knowledge_score            as knowledge_change,
    srv.baseline_knowledge_score is not null
        and srv.endline_knowledge_score is not null                       as has_paired_knowledge,

    coalesce(srv.baseline_revenue_currency, srv.endline_revenue_currency) as revenue_currency,
    srv.baseline_monthly_revenue,
    srv.endline_monthly_revenue,
    case when srv.baseline_monthly_revenue > 0
          and srv.endline_monthly_revenue is not null
          and srv.baseline_revenue_currency = srv.endline_revenue_currency
         then (srv.endline_monthly_revenue - srv.baseline_monthly_revenue) / srv.baseline_monthly_revenue
    end                                                                   as revenue_change_pct,
    srv.baseline_monthly_revenue > 0
        and srv.endline_monthly_revenue is not null
        and srv.baseline_revenue_currency = srv.endline_revenue_currency  as has_paired_revenue,

    srv.endline_satisfaction_score                                        as satisfaction_score,
    case when srv.endline_satisfaction_score is not null
         then srv.endline_satisfaction_score >= 4 end                     as is_satisfied,

    -- data-quality flags (comma-separated; empty = clean) --------------------------
    concat_ws(', ',
        case when not att.has_attendance_data              then 'no_attendance_data_for_cohort' end,
        case when att.unscheduled_sessions_attended > 0    then 'attended_unscheduled_session' end,
        case when srv.baseline_knowledge_invalid           then 'baseline_knowledge_out_of_range' end,
        case when srv.endline_knowledge_invalid            then 'endline_knowledge_out_of_range' end,
        case when srv.endline_satisfaction_invalid         then 'satisfaction_out_of_range' end,
        case when srv.has_late_endline_only                then 'endline_after_30_day_window' end,
        case when srv.has_any_endline and srv.baseline_response_id is null
                                                           then 'endline_without_baseline' end,
        case when srv.baseline_submitted_date < p.enrolment_date
                                                           then 'baseline_before_enrolment' end
    )                                                                     as dq_flags
from p
join c   using (cohort_code)
join att using (participant_id)
join srv using (participant_id)
