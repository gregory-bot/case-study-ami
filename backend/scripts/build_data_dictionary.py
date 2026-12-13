"""Render docs/02_datasets.md field tables from dbt's manifest (single source = the YAML),
plus live row counts and test results from the last `dbt build`."""
import json
from pathlib import Path

import duckdb

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT.parent / "docs"
MODELS = ["participant_outcomes", "cohort_summary", "segment_outcomes", "dq_issues"]


def main():
    man = json.loads((ROOT / "target/manifest.json").read_text())
    res_file = ROOT / "target/build_results.json"
    res = json.loads((res_file if res_file.exists() else ROOT / "target/run_results.json").read_text())
    con = duckdb.connect(str(ROOT / "ami_wye.duckdb"), read_only=True)
    nodes = {n["name"]: n for n in man["nodes"].values() if n["resource_type"] == "model"}

    lines = [(DOCS / "_02_datasets_header.md").read_text().rstrip(), ""]
    for m in MODELS:
        n = nodes[m]
        rows = con.execute(f"select count(*) from marts.{m}").fetchone()[0]
        cols = [r[0] for r in con.execute(f"describe marts.{m}").fetchall()]
        types = dict((r[0], r[1]) for r in con.execute(f"describe marts.{m}").fetchall())
        lines += [f"### `marts.{m}`  ({rows} rows)", "", " ".join(n["description"].split()), "",
                  "| Field | Type | Description |", "|---|---|---|"]
        for c in cols:
            d = " ".join(n["columns"].get(c, {}).get("description", "").split())
            lines.append(f"| `{c}` | {types[c].lower()} | {d} |")
        lines.append("")

    status = {}
    for r in res["results"]:
        if r["unique_id"].startswith("test."):
            status[r["status"]] = status.get(r["status"], 0) + 1
    lines += ["## Validation results (last `dbt build`)", "",
              ", ".join(f"**{k}**: {v}" for k, v in sorted(status.items())), "",
              "Warnings are intentional: they surface known source-data issues on every run "
              "(out-of-range raw scores, unscheduled sessions, a cohort without attendance data) "
              "without blocking the build. See `marts.dq_issues` for every instance.", ""]
    (DOCS / "02_datasets.md").write_text("\n".join(lines))
    print("wrote docs/02_datasets.md", status)


if __name__ == "__main__":
    main()
