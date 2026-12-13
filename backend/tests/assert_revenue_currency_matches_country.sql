-- Revenue must be reported in the participant's local currency.
select participant_id, country, revenue_currency
from {{ ref('participant_outcomes') }}
where revenue_currency is not null
  and not ((country = 'Kenya' and revenue_currency = 'KES') or (country = 'Nigeria' and revenue_currency = 'NGN'))
