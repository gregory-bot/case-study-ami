-- Attendance must be recorded against the cohort the participant is enrolled in.
select a.attendance_id, a.cohort_code as attendance_cohort, p.cohort_code as enrolled_cohort
from {{ ref('stg_session_attendance') }} a
join {{ ref('stg_participants') }} p using (participant_id)
where a.cohort_code <> p.cohort_code
