-- completed must be a subset of started; a completer must have attended >= required sessions.
select participant_id
from {{ ref('participant_outcomes') }}
where (is_completed and not is_started)
   or (is_completed and sessions_attended < sessions_required_to_complete)
   or (sessions_attended > sessions_scheduled)
