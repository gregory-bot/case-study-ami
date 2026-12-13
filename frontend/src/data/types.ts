// Shapes of the JSON files in public/data/, exported from the dbt marts by
// backend/scripts/export_frontend_data.py. Field meanings: docs/02_datasets.md.

export interface Participant {
  participant_id: string;
  cohort_code: string;
  country: "Kenya" | "Nigeria";
  delivery_mode: "Online" | "Offline";
  gender: "Female" | "Male";
  age: number;
  age_band: string;
  is_youth: boolean;
  has_attendance_data: boolean;
  sessions_scheduled: number;
  sessions_attended: number | null;
  is_started: boolean | null;
  is_active: boolean | null;
  is_completed: boolean | null;
  has_valid_baseline: boolean;
  has_valid_endline: boolean;
  has_paired_knowledge: boolean;
  knowledge_change: number | null;
  has_paired_revenue: boolean;
  revenue_change_pct: number | null;
  satisfaction_score: number | null;
  is_satisfied: boolean | null;
  dq_flags: string;
}

export interface CohortSummary {
  cohort_code: string;
  country: string;
  delivery_mode: string;
  start_date: string;
  end_date: string;
  sessions_scheduled: number;
  sessions_required_to_complete: number;
  has_attendance_data: boolean;
  enrolled: number;
  completion_rate: number | null;
  endline_response_rate: number;
  endline_response_rate_completers: number | null;
  endline_response_rate_non_completers: number | null;
  [key: string]: unknown;
}

export interface SegmentOutcome {
  dimension: string;
  segment: string;
  enrolled: number;
  completion_base_n: number;
  completion_rate: number | null;
  avg_knowledge_change: number | null;
  median_revenue_change_pct: number | null;
  avg_satisfaction: number | null;
  paired_knowledge_n: number;
  paired_revenue_n: number;
  satisfaction_n: number;
  [key: string]: unknown;
}

export interface DqIssue {
  issue_code: string;
  severity: "high" | "medium" | "low";
  record_id: string | null;
  participant_id: string | null;
  cohort_code: string | null;
  detail: string;
  handling: string;
}

export interface Reconciliation {
  cohort_code: string;
  sessions_scheduled: number;
  enrolled: number;
  a_completion_rate: number;
  b_completion_rate: number;
  proposed_completion_rate: number | null;
}

export interface Meta {
  as_of: string;
  built_at: string;
  participants: number;
  tests: Record<string, number> | null;
  source: string;
}

export interface AppData {
  participants: Participant[];
  cohorts: CohortSummary[];
  segments: SegmentOutcome[];
  dq: DqIssue[];
  reconciliation: Reconciliation[];
  meta: Meta;
}
