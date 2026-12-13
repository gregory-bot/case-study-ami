-- Selected baselines must be on/before start_date; selected endlines 0-30 days after end_date.
select po.participant_id
from {{ ref('participant_outcomes') }} po
join {{ ref('stg_cohorts') }} c using (cohort_code)
where po.baseline_submitted_date > c.start_date
   or po.endline_submitted_date < c.end_date
   or po.endline_submitted_date > c.end_date + {{ var('endline_window_days') }}
