"""Shared export of the dbt marts to JSON-ready rows (used by the frontend exporter and the offline dashboard).

Rows are sorted and floats rounded to 6 dp, so the exported JSON is byte-for-byte reproducible
(CI fails if the committed frontend data is stale).
"""
import json
from datetime import datetime, timezone
from pathlib import Path

import duckdb

ROOT = Path(__file__).resolve().parents[1]          # backend/
REPO = ROOT.parent                                   # repository root

PARTICIPANT_COLS = """participant_id, cohort_code, country, delivery_mode, gender, age, age_band, is_youth,
    has_attendance_data, sessions_scheduled, sessions_attended, is_started, is_active, is_completed,
    has_valid_baseline, has_valid_endline, has_paired_knowledge, knowledge_change,
    has_paired_revenue, revenue_change_pct, satisfaction_score, is_satisfied, dq_flags"""

QUERIES = {
    "participant_outcomes": f"select {PARTICIPANT_COLS} from marts.participant_outcomes order by participant_id",
    "cohort_summary": "select * from marts.cohort_summary order by cohort_code",
    "segment_outcomes": "select * from marts.segment_outcomes order by dimension, segment",
    "dq_issues": "select issue_code, severity, record_id, participant_id, cohort_code, detail, handling "
                 "from marts.dq_issues order by issue_code, record_id, participant_id",
}


def rows(con, sql):
    cur = con.execute(sql)
    cols = [d[0] for d in cur.description]
    clean = lambda v: round(v, 6) if isinstance(v, float) else v
    return [{c: clean(v) for c, v in zip(cols, r)} for r in cur.fetchall()]


def test_summary():
    f = ROOT / "target" / "build_results.json"
    if not f.exists():
        return None
    res = [r["status"] for r in json.loads(f.read_text())["results"] if r["unique_id"].startswith("test.")]
    return {s: res.count(s) for s in sorted(set(res))}


def collect():
    con = duckdb.connect(str(ROOT / "ami_wye.duckdb"), read_only=True)
    data = {name: rows(con, sql) for name, sql in QUERIES.items()}
    data["reconciliation"] = rows(con, (ROOT / "target/compiled/ami_wye/analyses/reconcile_dashboard_definitions.sql").read_text())
    data["meta"] = {
        "as_of": str(con.execute("select max(as_of_date) from intermediate.int_cohort_status").fetchone()[0]),
        "built_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "participants": con.execute("select count(*) from marts.participant_outcomes").fetchone()[0],
        "tests": test_summary(),
        "source": "dbt marts (DuckDB), synthetic case-study data",
    }
    return data
