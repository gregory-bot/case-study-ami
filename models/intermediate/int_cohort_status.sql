-- One row per cohort, with the state needed to compute metrics fairly:
--   sessions_held        : scheduled sessions that have taken place by the as-of date
--                          (= sessions_scheduled once the cohort has ended)
--   cohort_status        : Not started | In progress | Completed
--   has_attendance_data  : false when no attendance rows exist at all for a cohort that
--                          has held sessions -> attendance metrics are UNKNOWN, not 0%.
--   endline_window_closed: true once end_date + window has passed (response rate final)
{% set as_of = "cast('" ~ var('as_of_date') ~ "' as date)" if var('as_of_date', none) else "current_date" %}
with att as (
    select cohort_code, count(*) as attendance_rows
    from {{ ref('stg_session_attendance') }}
    group by 1
)
select
    c.*,
    {{ as_of }}                                                         as as_of_date,
    least(
        c.sessions_scheduled,
        greatest(0, cast(floor(date_diff('day', c.start_date, {{ as_of }}) / 7) as integer) + 1)
    )                                                                   as sessions_held,
    case
        when {{ as_of }} < c.start_date then 'Not started'
        when {{ as_of }} <= c.end_date  then 'In progress'
        else 'Completed'
    end                                                                 as cohort_status,
    {{ as_of }} > c.end_date + {{ var('endline_window_days') }}         as endline_window_closed,
    coalesce(att.attendance_rows, 0)                                    as attendance_rows,
    coalesce(att.attendance_rows, 0) > 0                                as has_attendance_data
from {{ ref('stg_cohorts') }} c
left join att using (cohort_code)
