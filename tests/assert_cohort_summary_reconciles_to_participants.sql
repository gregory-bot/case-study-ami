-- Every enrolled participant is in exactly one cohort row; totals must reconcile.
select 'enrolled' as check_name, (select sum(enrolled) from {{ ref('cohort_summary') }}) as summary_total,
       (select count(*) from {{ ref('stg_participants') }}) as source_total
where (select sum(enrolled) from {{ ref('cohort_summary') }}) <> (select count(*) from {{ ref('stg_participants') }})
union all
select 'participant_outcomes rows', (select count(*) from {{ ref('participant_outcomes') }}),
       (select count(*) from {{ ref('stg_participants') }})
where (select count(*) from {{ ref('participant_outcomes') }}) <> (select count(*) from {{ ref('stg_participants') }})
