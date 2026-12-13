-- segment_outcomes: ONE ROW PER (dimension, segment). Answers the funder question
-- (women / youth / delivery mode) from participant_outcomes with the agreed definitions,
-- and powers the "Funder view" in Metabase. Long format so new cuts are one UNION away.
-- Completion metrics exclude cohorts with no attendance data (see completion_base_n).
{% set dims = [
    ("Overall",            "'All participants'"),
    ("Gender",             "gender"),
    ("Age band",           "age_band"),
    ("Delivery mode",      "delivery_mode"),
    ("Country",            "country"),
    ("Gender x age",       "gender_age_group"),
    ("Mode x gender",      "delivery_mode || ' / ' || gender"),
    ("Mode x age band",    "delivery_mode || ' / ' || age_band"),
    ("Country x mode",     "country || ' / ' || delivery_mode"),
] %}
with po as (select * from {{ ref('participant_outcomes') }})
{% for label, expr in dims %}
select
    '{{ label }}'                                                               as dimension,
    {{ expr }}                                                                  as segment,
    count(*)                                                                    as enrolled,
    count(*) filter (where has_attendance_data)                                 as completion_base_n,
    avg(is_started::int)                                                        as start_rate,
    avg(is_active::int)                                                         as active_rate,
    avg(is_completed::int)                                                      as completion_rate,
    avg(attendance_rate)                                                        as avg_attendance_rate,
    avg(has_valid_baseline::int)                                                as baseline_response_rate,
    avg(has_valid_endline::int)                                                 as endline_response_rate,
    count(*) filter (where has_paired_knowledge)                                as paired_knowledge_n,
    avg(baseline_knowledge_score) filter (where has_paired_knowledge)           as avg_baseline_knowledge,
    avg(endline_knowledge_score)  filter (where has_paired_knowledge)           as avg_endline_knowledge,
    avg(knowledge_change)                                                       as avg_knowledge_change,
    count(*) filter (where has_paired_revenue)                                  as paired_revenue_n,
    median(revenue_change_pct)                                                  as median_revenue_change_pct,
    avg((revenue_change_pct > 0)::int)                                          as share_revenue_increased,
    count(satisfaction_score)                                                   as satisfaction_n,
    avg(satisfaction_score)                                                     as avg_satisfaction,
    avg(is_satisfied::int)                                                      as share_satisfied
from po
group by all
{% if not loop.last %}union all{% endif %}
{% endfor %}
