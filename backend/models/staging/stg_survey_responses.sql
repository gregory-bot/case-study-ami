-- One row per survey response. Typed; out-of-range scores are nulled into
-- *_clean columns and flagged, so the raw value stays auditable.
with src as (
    select
        trim(response_id)                               as response_id,
        trim(participant_id)                            as participant_id,
        lower(trim(survey_type))                        as survey_type,        -- baseline | endline
        try_cast(submitted_date as date)                as submitted_date,
        try_cast(knowledge_score as double)             as knowledge_score_raw,
        try_cast(satisfaction_score as double)          as satisfaction_score_raw,
        try_cast(monthly_revenue as double)             as monthly_revenue_raw,
        upper(trim(revenue_currency))                   as revenue_currency
    from {{ ref('raw_survey_responses') }}
)

select
    *,
    case when knowledge_score_raw between {{ var('knowledge_min') }} and {{ var('knowledge_max') }}
         then knowledge_score_raw end                                       as knowledge_score,
    case when satisfaction_score_raw between {{ var('satisfaction_min') }} and {{ var('satisfaction_max') }}
         then satisfaction_score_raw end                                    as satisfaction_score,
    case when monthly_revenue_raw >= 0 then monthly_revenue_raw end         as monthly_revenue,

    knowledge_score_raw is not null
        and knowledge_score_raw not between {{ var('knowledge_min') }} and {{ var('knowledge_max') }}
                                                                            as is_knowledge_out_of_range,
    satisfaction_score_raw is not null
        and satisfaction_score_raw not between {{ var('satisfaction_min') }} and {{ var('satisfaction_max') }}
                                                                            as is_satisfaction_out_of_range,
    monthly_revenue_raw < 0                                                 as is_revenue_negative
from src
