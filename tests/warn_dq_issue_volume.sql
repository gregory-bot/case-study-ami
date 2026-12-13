-- Surfaces (as a WARNING, not an error) every high-severity DQ issue so the
-- maintainer sees them on every run. Fix at source or acknowledge in the run log.
{{ config(severity='warn') }}
select issue_code, record_id, detail
from {{ ref('dq_issues') }}
where severity = 'high'
