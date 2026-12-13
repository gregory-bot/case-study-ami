"""Export the numbers the deck uses to outputs/deck_data.json (deck never hard-codes figures)."""
import json
from pathlib import Path

import duckdb
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]


def main():
    con = duckdb.connect(str(ROOT / "ami_wye.duckdb"), read_only=True)
    recon_sql = (ROOT / "target/compiled/ami_wye/analyses/reconcile_dashboard_definitions.sql").read_text()
    recon = con.sql(recon_sql).df()
    seg = con.sql("select dimension, segment, enrolled, completion_rate, avg_knowledge_change, "
                  "median_revenue_change_pct, avg_satisfaction from marts.segment_outcomes").df()
    model = pd.read_csv(ROOT / "outputs/completion_model.csv").set_index("term")
    res = json.loads((ROOT / "target/build_results.json").read_text())["results"]
    tests = [r["status"] for r in res if r["unique_id"].startswith("test.")]
    dq = con.sql("select issue_code, count(*) n from marts.dq_issues group by 1").df()
    data = {
        "reconciliation": json.loads(recon.to_json(orient="records")),
        "segments": {f"{rec['dimension']}|{rec['segment']}": rec
                     for rec in json.loads(seg.to_json(orient="records"))},
        "offline_odds_ratio": float(model.loc["offline", "odds_ratio"]),
        "offline_or_ci": [float(model.loc["offline", "ci_low"]), float(model.loc["offline", "ci_high"])],
        "tests": {"pass": tests.count("pass"), "warn": tests.count("warn"), "error": tests.count("error") + tests.count("fail")},
        "models_built": sum(1 for r in res if r["unique_id"].startswith("model.")),
        "dq_counts": dict(zip(dq.issue_code, dq.n.astype(int).tolist())),
        "participants": int(con.execute("select count(*) from marts.participant_outcomes").fetchone()[0]),
    }
    (ROOT / "outputs/deck_data.json").write_text(json.dumps(data, indent=1))
    print("wrote outputs/deck_data.json", data["tests"])


if __name__ == "__main__":
    main()
