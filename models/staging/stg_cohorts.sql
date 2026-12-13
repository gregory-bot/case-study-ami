-- One row per cohort. Typed and standardised; no business logic.
with src as (
    select * from {{ ref('raw_cohorts') }}
)
select
    trim(cohort_code)                                   as cohort_code,
    trim(country)                                       as country,
    trim(programme)                                     as programme,
    {{ proper_case("delivery_mode") }}                  as delivery_mode,      -- Online | Offline
    try_cast(start_date as date)                        as start_date,
    try_cast(end_date as date)                          as end_date,
    try_cast(sessions_scheduled as integer)             as sessions_scheduled,
    trim(attendance_source)                             as attendance_source,
    case when lower(delivery_mode) like 'on%' then 'zoom' else 'odk' end
                                                        as expected_attendance_source
from src
