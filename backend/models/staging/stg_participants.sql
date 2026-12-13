-- One row per participant (participant_id is AMI's standard ID and is unique).
-- Adds the age band used everywhere downstream: youth = 18 to 35 inclusive.
with src as (
    select * from {{ ref('raw_participants') }}
)
select
    trim(participant_id)                                as participant_id,
    trim(cohort_code)                                   as cohort_code,
    trim(country)                                       as country,
    {{ proper_case("gender") }}                         as gender,             -- Female | Male
    try_cast(age as integer)                            as age,
    case
        when try_cast(age as integer) is null                                  then 'Unknown'
        when try_cast(age as integer) < {{ var('youth_min_age') }}             then 'Under 18'
        when try_cast(age as integer) <= {{ var('youth_max_age') }}            then 'Youth (18-35)'
        else 'Adult (36+)'
    end                                                 as age_band,
    coalesce(try_cast(age as integer) between {{ var('youth_min_age') }} and {{ var('youth_max_age') }}, false)
                                                        as is_youth,
    trim(business_sector)                               as business_sector,
    try_cast(enrolment_date as date)                    as enrolment_date
from src
