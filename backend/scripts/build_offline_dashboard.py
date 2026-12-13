"""Render offline_dashboard/index.html: a single-file copy of the dashboard with the data embedded,
so it opens straight from disk or the submission zip (no server, no network).

The deployed dashboard is the React app in ../frontend; this is the portable fallback.
"""
import json

from web_export import ROOT, collect


def main():
    data = collect()
    embedded = {"participants": data["participant_outcomes"], "dq": data["dq_issues"], "meta": data["meta"]}
    tpl = (ROOT / "offline_dashboard/template.html").read_text()
    html = tpl.replace("__EMBEDDED__", json.dumps(embedded, default=str)).replace("__DATA_URL__", "")
    (ROOT / "offline_dashboard/index.html").write_text(html)
    print(f"offline_dashboard/index.html: {len(embedded['participants'])} participants embedded")


if __name__ == "__main__":
    main()
