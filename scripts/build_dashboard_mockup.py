"""Export the dashboard data and render the dashboard in two variants.

  site/data/*.json            the marts as static JSON (the web dashboard's API)
  site/dashboard/index.html   web build: fetches ../data/*.json  (for Netlify)
  dashboard/index.html        offline build: data embedded, opens straight from disk / the zip

The page only aggregates flags already computed in marts.participant_outcomes.
"""
import json
from datetime import datetime, timezone
from pathlib import Path

import duckdb

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "site" / "data"

PARTICIPANT_COLS = """participant_id, cohort_code, country, delivery_mode, gender, age, age_band, is_youth,
    has_attendance_data, sessions_scheduled, sessions_attended, is_started, is_active, is_completed,
    has_valid_baseline, has_valid_endline, has_paired_knowledge, knowledge_change,
    has_paired_revenue, revenue_change_pct, satisfaction_score, is_satisfied, dq_flags"""


def rows(con, sql):
    """Query -> list of dicts. Floats rounded to 6 dp so parallel aggregation noise in the last
    bits never changes the committed JSON (CI checks it is reproducible)."""
    cur = con.execute(sql)
    cols = [d[0] for d in cur.description]
    clean = lambda v: round(v, 6) if isinstance(v, float) else v
    return [{c: clean(v) for c, v in zip(cols, r)} for r in cur.fetchall()]


def dump(obj, path: Path):
    path.write_text(json.dumps(obj, default=str, separators=(",", ":")))


def test_summary():
    f = ROOT / "target" / "build_results.json"
    if not f.exists():
        return None
    res = [r["status"] for r in json.loads(f.read_text())["results"] if r["unique_id"].startswith("test.")]
    return {s: res.count(s) for s in sorted(set(res))}


def main():
    con = duckdb.connect(str(ROOT / "ami_wye.duckdb"), read_only=True)
    data = {
        "participants": rows(con, f"select {PARTICIPANT_COLS} from marts.participant_outcomes order by participant_id"),
        "dq": rows(con, "select issue_code, severity, record_id, participant_id, cohort_code, detail, handling from marts.dq_issues "
                   "order by issue_code, record_id, participant_id"),
        "meta": {
            "as_of": str(con.execute("select max(as_of_date) from intermediate.int_cohort_status").fetchone()[0]),
            "built_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "participants": con.execute("select count(*) from marts.participant_outcomes").fetchone()[0],
            "tests": test_summary(),
            "source": "dbt marts (ami_wye.duckdb), synthetic case-study data",
        },
    }

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    dump(data["participants"], DATA_DIR / "participant_outcomes.json")
    dump(data["dq"], DATA_DIR / "dq_issues.json")
    dump(data["meta"], DATA_DIR / "meta.json")
    dump(rows(con, "select * from marts.cohort_summary order by cohort_code"), DATA_DIR / "cohort_summary.json")
    dump(rows(con, "select * from marts.segment_outcomes order by dimension, segment"), DATA_DIR / "segment_outcomes.json")

    tpl = (ROOT / "dashboard/template.html").read_text()
    offline = tpl.replace("__EMBEDDED__", json.dumps(data, default=str)).replace("__DATA_URL__", "")
    web = tpl.replace("__EMBEDDED__", "null").replace("__DATA_URL__", "../data")
    (ROOT / "dashboard/index.html").write_text(offline)
    (ROOT / "site/dashboard").mkdir(parents=True, exist_ok=True)
    (ROOT / "site/dashboard/index.html").write_text(web)
    print(f"dashboards: offline + web; data -> site/data ({len(data['participants'])} participants, "
          f"{len(data['dq'])} DQ rows, as of {data['meta']['as_of']})")


if __name__ == "__main__":
    main()
