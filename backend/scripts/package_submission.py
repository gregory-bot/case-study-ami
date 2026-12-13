"""Assemble the submission folder, named as the brief asks: "<Name> - <Document title>".

    cd backend && CANDIDATE_NAME="Your Full Name" python scripts/package_submission.py

Copies the themed PDFs from docs/pdf (run scripts/build_pdfs.py first), the deck and the
dashboard mock-up. The code (SQL/dbt/Python) is submitted as the GitHub repository link.
"""
import os
import shutil
from pathlib import Path


BACKEND = Path(__file__).resolve().parents[1]
ROOT = BACKEND.parent  # repository root
NAME = os.environ.get("CANDIDATE_NAME", "Gregory")
OUT = ROOT / "submission" / f"{NAME} - AMI Senior Analytics Engineer Case Study"
PDFS = [
    ("00_submission_overview.pdf", "00 Submission Overview"),
    ("01_metric_definitions.pdf", "01 Metric Definitions"),
    ("02_datasets.pdf", "02 Datasets, Validation and Field Documentation"),
    ("03_metabase_self_service.pdf", "03 Metabase Self-Service Design"),
    ("04_funder_summary.pdf", "04 Funder Summary"),
    ("05_handover_checklist.pdf", "05 Handover Checklist"),
]


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True)
    for src, title in PDFS:
        shutil.copy(ROOT / "docs/pdf" / src, OUT / f"{NAME} - {title}.pdf")
    shutil.copy(ROOT / "deck/AMI_WYE_Case_Study.pptx", OUT / f"{NAME} - Case Study Presentation.pptx")
    if (ROOT / "deck/AMI_WYE_Case_Study.pdf").exists():
        shutil.copy(ROOT / "deck/AMI_WYE_Case_Study.pdf", OUT / f"{NAME} - Case Study Presentation.pdf")
    dash = OUT / f"{NAME} - Dashboard Mock-up"
    dash.mkdir()
    shutil.copy(BACKEND / "offline_dashboard/index.html", dash / "dashboard.html")
    for png in (ROOT / "docs/images").glob("*.png"):
        shutil.copy(png, dash / png.name)

    archive = shutil.make_archive(str(OUT), "zip", OUT.parent, OUT.name)
    print("folder :", OUT.relative_to(ROOT))
    for f in sorted(OUT.rglob("*")):
        if f.is_file():
            print("   ", f.relative_to(OUT), f"({f.stat().st_size // 1024} KB)")
    print("zip    :", Path(archive).relative_to(ROOT))


if __name__ == "__main__":
    main()
