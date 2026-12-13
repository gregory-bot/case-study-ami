// Aggregations over participant-level flags. These mirror marts.cohort_summary and
// marts.segment_outcomes exactly: the definitions live in dbt, the UI only counts.
import type { Participant } from "./types";

export interface Metrics {
  enrolled: number;
  attendanceBase: number;
  started: number | null;
  active: number | null;
  completed: number | null;
  baselineRate: number | null;
  endlineRate: number | null;
  knowledgeN: number;
  knowledgeGain: number | null;
  revenueN: number;
  revenueChange: number | null;
  satisfactionN: number;
  satisfaction: number | null;
  satisfied: number | null;
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const share = (rows: Participant[], pick: (p: Participant) => boolean | null) => {
  const known = rows.filter((p) => pick(p) !== null);
  return known.length ? known.filter((p) => pick(p)).length / known.length : null;
};

export function metrics(rows: Participant[]): Metrics {
  // Attendance metrics only over cohorts that have attendance data: unknown is not zero.
  const att = rows.filter((p) => p.has_attendance_data);
  const pk = rows.filter((p) => p.has_paired_knowledge);
  const pr = rows.filter((p) => p.has_paired_revenue);
  const sat = rows.filter((p) => p.satisfaction_score !== null);
  return {
    enrolled: rows.length,
    attendanceBase: att.length,
    started: share(att, (p) => p.is_started),
    active: share(att, (p) => p.is_active),
    completed: share(att, (p) => p.is_completed),
    baselineRate: rows.length ? rows.filter((p) => p.has_valid_baseline).length / rows.length : null,
    endlineRate: rows.length ? rows.filter((p) => p.has_valid_endline).length / rows.length : null,
    knowledgeN: pk.length,
    knowledgeGain: mean(pk.map((p) => p.knowledge_change as number)),
    revenueN: pr.length,
    revenueChange: median(pr.map((p) => p.revenue_change_pct as number)),
    satisfactionN: sat.length,
    satisfaction: mean(sat.map((p) => p.satisfaction_score as number)),
    satisfied: share(sat, (p) => p.is_satisfied),
  };
}

export type FilterKey = "country" | "cohort_code" | "delivery_mode" | "gender" | "age_band";
export type Filters = Partial<Record<FilterKey, string>>;

export const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "country", label: "Country" },
  { key: "cohort_code", label: "Cohort" },
  { key: "delivery_mode", label: "Delivery mode" },
  { key: "gender", label: "Gender" },
  { key: "age_band", label: "Age band" },
];

export const applyFilters = (rows: Participant[], f: Filters) =>
  rows.filter((p) => FILTERS.every(({ key }) => !f[key] || p[key] === f[key]));
