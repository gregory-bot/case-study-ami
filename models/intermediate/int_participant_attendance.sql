-- One row per enrolled participant: attendance rolled up against their cohort's schedule.
-- Attendance columns are NULL (unknown) when the cohort has no attendance data at all.
with att as (
    select * from {{ ref('stg_session_attendance') }}
),

rolled as (
    select
        p.participant_id,
        count(distinct a.session_number) filter (where a.is_scheduled_session)        as sessions_attended,
        count(distinct a.session_number) filter (where not a.is_scheduled_session)    as unscheduled_sessions_attended,
        count(a.attendance_id)                                                        as attendance_rows_all,
        min(a.session_number) filter (where a.is_scheduled_session)                   as first_session_attended,
        max(a.session_number) filter (where a.is_scheduled_session)                   as last_session_attended,
        count(distinct a.session_number) filter (
            where a.is_scheduled_session
              and a.session_number >  c.sessions_held - {{ var('active_lookback_sessions') }}
              and a.session_number <= c.sessions_held
        )                                                                             as recent_sessions_attended
    from {{ ref('stg_participants') }} p
    join {{ ref('int_cohort_status') }} c using (cohort_code)
    left join att a
           on a.participant_id = p.participant_id
          and a.cohort_code    = p.cohort_code
    group by 1
)

select
    p.participant_id,
    c.cohort_code,
    c.sessions_scheduled,
    c.sessions_held,
    c.cohort_status,
    c.has_attendance_data,
    -- completion threshold in whole sessions: ceil(75% x scheduled) -> 6 of 8, 8 of 10, 5 of 6
    cast(ceil({{ var('completion_threshold') }} * c.sessions_scheduled) as integer)  as sessions_required_to_complete,
    case when c.has_attendance_data then r.sessions_attended end                    as sessions_attended,
    case when c.has_attendance_data then r.unscheduled_sessions_attended end        as unscheduled_sessions_attended,
    r.first_session_attended,
    r.last_session_attended,
    case when c.has_attendance_data and c.sessions_scheduled > 0
         then r.sessions_attended / c.sessions_scheduled end                        as attendance_rate,
    case when c.has_attendance_data then r.recent_sessions_attended > 0 end         as attended_recent_sessions,
    case when c.has_attendance_data then r.attendance_rows_all end                  as attendance_rows_all
from {{ ref('stg_participants') }} p
join {{ ref('int_cohort_status') }} c using (cohort_code)
join rolled r using (participant_id)
