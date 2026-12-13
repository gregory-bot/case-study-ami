-- dq_issues: ONE ROW PER DATA-QUALITY ISSUE INSTANCE, with how the pipeline handles it.
-- This is the audit trail behind every caveat in the funder summary.
with
cohorts as (select * from {{ ref('int_cohort_status') }}),
att     as (select * from {{ ref('stg_session_attendance') }}),
srv     as (select * from {{ ref('stg_survey_responses') }}),
psrv    as (select * from {{ ref('int_participant_surveys') }}),
p       as (select * from {{ ref('stg_participants') }})

select 'no_attendance_data' as issue_code, 'high' as severity, 'session_attendance' as source_table,
       cohort_code as record_id, null as participant_id, cohort_code,
       'Cohort has held ' || sessions_held || ' sessions but has 0 attendance rows' as detail,
       'Attendance metrics set to NULL (unknown) and cohort excluded from completion analysis' as handling
from cohorts where not has_attendance_data and sessions_held > 0

union all
select 'session_beyond_schedule', 'medium', 'session_attendance', attendance_id, participant_id, cohort_code,
       'Session ' || session_number || ' on ' || session_date || ' but cohort schedules ' || sessions_scheduled,
       'Kept for audit; not counted toward active/completion'
from att where not is_scheduled_session

union all
select 'attendance_unexpected_source', 'low', 'session_attendance', attendance_id, participant_id, cohort_code,
       'Source ' || source || ' does not match delivery mode', 'Kept; flagged'
from att where is_unexpected_source

union all
select 'knowledge_out_of_range', 'medium', 'survey_responses', response_id, participant_id, null,
       survey_type || ' knowledge_score = ' || knowledge_score_raw,
       'Set to NULL; participant excluded from knowledge change'
from srv where is_knowledge_out_of_range

union all
select 'satisfaction_out_of_range', 'medium', 'survey_responses', response_id, participant_id, null,
       'satisfaction_score = ' || satisfaction_score_raw, 'Set to NULL; excluded from satisfaction'
from srv where is_satisfaction_out_of_range

union all
select 'endline_outside_window', 'medium', 'survey_responses', s.response_id, s.participant_id, p.cohort_code,
       'Endline submitted ' || date_diff('day', c.end_date, s.submitted_date) || ' days after end_date',
       'Not a valid endline (business rule: within 30 days); excluded'
from srv s join p using (participant_id) join cohorts c using (cohort_code)
where s.survey_type = 'endline'
  and (s.submitted_date > c.end_date + {{ var('endline_window_days') }} or s.submitted_date < c.end_date)

union all
select 'baseline_after_start', 'medium', 'survey_responses', s.response_id, s.participant_id, p.cohort_code,
       'Baseline submitted after session 1', 'Not a valid baseline; excluded'
from srv s join p using (participant_id) join cohorts c using (cohort_code)
where s.survey_type = 'baseline' and s.submitted_date > c.start_date

union all
select 'endline_without_baseline', 'low', 'survey_responses', ps.endline_response_id, ps.participant_id, p.cohort_code,
       'Valid endline but no valid baseline', 'Counts toward response rate and satisfaction; excluded from change metrics'
from psrv ps join p using (participant_id)
where ps.endline_response_id is not null and ps.baseline_response_id is null

union all
select 'baseline_before_enrolment', 'low', 'survey_responses', ps.baseline_response_id, ps.participant_id, p.cohort_code,
       'Baseline ' || ps.baseline_submitted_date || ' precedes enrolment ' || p.enrolment_date,
       'Kept (still pre-programme); likely enrolment_date entry error, raise with programme team'
from psrv ps join p using (participant_id)
where ps.baseline_submitted_date < p.enrolment_date

union all
select 'currency_country_mismatch', 'high', 'survey_responses', s.response_id, s.participant_id, p.cohort_code,
       s.revenue_currency || ' reported for ' || p.country,
       'Revenue change not computed'
from srv s join p using (participant_id)
where (p.country = 'Kenya' and s.revenue_currency <> 'KES') or (p.country = 'Nigeria' and s.revenue_currency <> 'NGN')
