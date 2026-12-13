"""Render dashboard/index.html: the Metabase mock-up, with the mart data embedded.
The page only aggregates flags already computed in marts.participant_outcomes."""
import json
from datetime import date
from pathlib import Path

import duckdb

ROOT = Path(__file__).resolve().parents[1]


def rows(con, sql):
    cur = con.execute(sql)
    cols = [d[0] for d in cur.description]
    return [dict(zip(cols, r)) for r in cur.fetchall()]


def main():
    con = duckdb.connect(str(ROOT / "ami_wye.duckdb"), read_only=True)
    p = rows(con, """select participant_id, cohort_code, country, delivery_mode, gender, age, age_band, is_youth,
                            has_attendance_data, sessions_scheduled, sessions_attended, is_started, is_active, is_completed,
                            has_valid_baseline, has_valid_endline, has_paired_knowledge, knowledge_change,
                            has_paired_revenue, revenue_change_pct, satisfaction_score, is_satisfied, dq_flags
                     from marts.participant_outcomes order by participant_id""")
    dq = rows(con, "select issue_code, severity, record_id, participant_id, cohort_code, detail, handling from marts.dq_issues")
    html = (ROOT / "dashboard/template.html").read_text()
    html = (html.replace("__PARTICIPANTS__", json.dumps(p, default=str))
                .replace("__DQ__", json.dumps(dq, default=str))
                .replace("__BUILT__", date.today().isoformat()))
    (ROOT / "dashboard/index.html").write_text(html)
    print(f"dashboard/index.html: {len(p)} participants, {len(dq)} DQ rows")


if __name__ == "__main__":
    main()
