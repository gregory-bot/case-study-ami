-- One row per (participant, cohort, session) attended.
-- Zoom exports and ODK forms can both double-submit, so we de-duplicate on the
-- natural key (keeping the first attendance_id). Rows are flagged, not dropped:
--   is_scheduled_session = session_number falls within 1..sessions_scheduled.
--   Sessions beyond the schedule (e.g. partner make-up sessions recorded as 9/10
--   in an 8-session cohort) are kept for audit but do NOT count toward metrics.
with src as (
    select
        trim(attendance_id)                     as attendance_id,
        trim(participant_id)                    as participant_id,
        trim(cohort_code)                       as cohort_code,
        try_cast(session_number as integer)     as session_number,
        try_cast(session_date as date)          as session_date,
        lower(trim(source))                     as source
    from {{ ref('raw_session_attendance') }}
),

deduped as (
    select *
    from src
    qualify row_number() over (
        partition by participant_id, cohort_code, session_number
        order by attendance_id
    ) = 1
)

select
    d.*,
    c.sessions_scheduled,
    d.session_number between 1 and c.sessions_scheduled            as is_scheduled_session,
    d.session_date > c.end_date                                    as is_after_cohort_end,
    d.session_date <> c.start_date + 7 * (d.session_number - 1)    as is_off_weekly_schedule,
    d.source <> c.expected_attendance_source                       as is_unexpected_source
from deduped d
left join {{ ref('stg_cohorts') }} c using (cohort_code)
