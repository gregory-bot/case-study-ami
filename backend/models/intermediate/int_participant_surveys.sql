-- One row per enrolled participant: the ONE baseline and ONE endline used for outcomes.
--   Valid baseline : submitted on or before the cohort start_date (session 1).
--                    If several, the latest one (closest to the programme) is used.
--   Valid endline  : submitted 0..{{ var('endline_window_days') }} days after cohort end_date.
--                    If several, the earliest one is used.
-- Late endlines are kept as flags for the response-rate caveat but are not used.
with s as (
    select r.*, c.start_date, c.end_date
    from {{ ref('stg_survey_responses') }} r
    join {{ ref('stg_participants') }} p using (participant_id)
    join {{ ref('stg_cohorts') }} c using (cohort_code)
),

baseline as (
    select *
    from s
    where survey_type = 'baseline'
      and submitted_date <= start_date
    qualify row_number() over (partition by participant_id order by submitted_date desc, response_id desc) = 1
),

endline as (
    select *, date_diff('day', end_date, submitted_date) as days_after_end
    from s
    where survey_type = 'endline'
      and submitted_date between end_date and end_date + {{ var('endline_window_days') }}
    qualify row_number() over (partition by participant_id order by submitted_date, response_id) = 1
),

flags as (
    select
        participant_id,
        bool_or(survey_type = 'baseline')                                              as has_any_baseline,
        bool_or(survey_type = 'endline')                                               as has_any_endline,
        bool_or(survey_type = 'endline' and submitted_date > end_date + {{ var('endline_window_days') }})
                                                                                       as has_late_endline_only_candidate,
        bool_or(survey_type = 'endline' and submitted_date < end_date)                 as has_early_endline,
        bool_or(survey_type = 'baseline' and submitted_date > start_date)              as has_late_baseline
    from s
    group by 1
)

select
    p.participant_id,
    b.response_id                       as baseline_response_id,
    b.submitted_date                    as baseline_submitted_date,
    b.knowledge_score                   as baseline_knowledge_score,
    b.monthly_revenue                   as baseline_monthly_revenue,
    b.revenue_currency                  as baseline_revenue_currency,
    b.is_knowledge_out_of_range         as baseline_knowledge_invalid,
    e.response_id                       as endline_response_id,
    e.submitted_date                    as endline_submitted_date,
    e.days_after_end                    as endline_days_after_end,
    e.knowledge_score                   as endline_knowledge_score,
    e.satisfaction_score                as endline_satisfaction_score,
    e.monthly_revenue                   as endline_monthly_revenue,
    e.revenue_currency                  as endline_revenue_currency,
    e.is_knowledge_out_of_range         as endline_knowledge_invalid,
    e.is_satisfaction_out_of_range      as endline_satisfaction_invalid,
    coalesce(f.has_any_baseline, false) as has_any_baseline,
    coalesce(f.has_any_endline, false)  as has_any_endline,
    coalesce(f.has_any_endline and e.response_id is null and f.has_late_endline_only_candidate, false)
                                        as has_late_endline_only,
    coalesce(f.has_early_endline, false) as has_early_endline,
    coalesce(f.has_late_baseline, false) as has_late_baseline
from {{ ref('stg_participants') }} p
left join baseline b using (participant_id)
left join endline  e using (participant_id)
left join flags    f using (participant_id)
