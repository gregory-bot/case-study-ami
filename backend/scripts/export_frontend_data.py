"""Publish the backend's results to the React frontend (frontend/public/).

  data/*.json      the dbt marts (the frontend's data API) + reconciliation + meta
  content/*.md     the written deliverables, rendered in-app
  files/           the submission PDFs (docs/pdf), deck PDF/PPTX, offline dashboard (downloads)
  charts/*.png     static charts (used in docs and downloads)
"""
import json
import shutil

from web_export import REPO, ROOT, collect

PUBLIC = REPO / "frontend" / "public"
DOCS = ["01_metric_definitions.md", "02_datasets.md", "03_metabase_self_service.md", "05_handover_checklist.md"]
FILES = [
    (REPO / "docs/pdf/04_funder_summary.pdf", "funder_summary.pdf"),
    (REPO / "docs/pdf/00_submission_overview.pdf", "submission_overview.pdf"),
    (REPO / "docs/pdf/01_metric_definitions.pdf", "01_metric_definitions.pdf"),
    (REPO / "docs/pdf/02_datasets.pdf", "02_datasets.pdf"),
    (REPO / "docs/pdf/03_metabase_self_service.pdf", "03_metabase_self_service.pdf"),
    (REPO / "docs/pdf/05_handover_checklist.pdf", "05_handover_checklist.pdf"),
    (REPO / "deck/AMI_WYE_Case_Study.pdf", "presentation.pdf"),
    (REPO / "deck/AMI_WYE_Case_Study.pptx", "presentation.pptx"),
    (ROOT / "offline_dashboard/index.html", "offline_dashboard.html"),
]


def main():
    data = collect()
    (PUBLIC / "data").mkdir(parents=True, exist_ok=True)
    for name, obj in data.items():
        (PUBLIC / "data" / f"{name}.json").write_text(json.dumps(obj, default=str, separators=(",", ":")))

    for sub in ("content", "files", "charts"):
        shutil.rmtree(PUBLIC / sub, ignore_errors=True)
        (PUBLIC / sub).mkdir(parents=True)
    for d in DOCS:
        shutil.copy(REPO / "docs" / d, PUBLIC / "content" / d)
    for src, dst in FILES:
        if src.exists():
            shutil.copy(src, PUBLIC / "files" / dst)
    for png in (ROOT / "outputs/charts").glob("*.png"):
        shutil.copy(png, PUBLIC / "charts" / png.name)
    print(f"frontend/public: {len(data)} data files, {len(DOCS)} docs, "
          f"{sum(1 for _ in (PUBLIC / 'files').iterdir())} downloads (as of {data['meta']['as_of']})")


if __name__ == "__main__":
    main()
