"""Assemble the submission folder, named as the brief asks: "<Name> - <Document title>".

    cd backend && CANDIDATE_NAME="Your Full Name" python scripts/package_submission.py

Renders the markdown deliverables to PDF (needs Google Chrome), copies the deck, funder
summary and dashboard, and zips the code (SQL/dbt/Python) without local artefacts.
"""
import os
import shutil
import subprocess
import zipfile
from pathlib import Path

from md_render import md_page

BACKEND = Path(__file__).resolve().parents[1]
ROOT = BACKEND.parent  # repository root
NAME = os.environ.get("CANDIDATE_NAME", "Gregory")
OUT = ROOT / "submission" / f"{NAME} - AMI Senior Analytics Engineer Case Study"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
DOCS = [
    ("docs/01_metric_definitions.md", "01 Metric Definitions"),
    ("docs/02_datasets.md", "02 Datasets, Validation and Field Documentation"),
    ("docs/03_metabase_self_service.md", "03 Metabase Self-Service Design"),
    ("docs/05_handover_checklist.md", "05 Handover Checklist"),
]
CODE_INCLUDE = ["README.md", ".gitignore", "netlify.toml", ".github", "docs",
                "backend/README.md", "backend/requirements.txt", "backend/dbt_project.yml",
                "backend/profiles.yml", "backend/models", "backend/seeds", "backend/tests",
                "backend/analyses", "backend/macros", "backend/scripts", "backend/outputs",
                "backend/offline_dashboard", "backend/data",
                "frontend/README.md", "frontend/package.json", "frontend/package-lock.json",
                "frontend/index.html", "frontend/vite.config.ts", "frontend/tsconfig.json",
                "frontend/src", "frontend/public", "frontend/scripts",
                "deck/build_deck.js", "deck/apply_theme.js", "deck/package.json"]


def md_to_pdf(src: Path, dest: Path):
    tmp = dest.with_suffix(".html")
    tmp.write_text(md_page(src.read_text(), dest.stem))
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
                    f"--print-to-pdf={dest}", tmp.as_uri()], check=True, capture_output=True)
    tmp.unlink()


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True)
    for src, title in DOCS:
        md_to_pdf(ROOT / src, OUT / f"{NAME} - {title}.pdf")
    shutil.copy(ROOT / "docs/04_funder_summary.pdf", OUT / f"{NAME} - 04 Funder Summary.pdf")
    shutil.copy(ROOT / "deck/AMI_WYE_Case_Study.pptx", OUT / f"{NAME} - Case Study Presentation.pptx")
    if (ROOT / "deck/AMI_WYE_Case_Study.pdf").exists():
        shutil.copy(ROOT / "deck/AMI_WYE_Case_Study.pdf", OUT / f"{NAME} - Case Study Presentation.pdf")
    dash = OUT / f"{NAME} - Dashboard Mock-up"
    dash.mkdir()
    shutil.copy(BACKEND / "offline_dashboard/index.html", dash / "dashboard.html")
    for png in (ROOT / "docs/images").glob("*.png"):
        shutil.copy(png, dash / png.name)

    with zipfile.ZipFile(OUT / f"{NAME} - SQL and Code (dbt project).zip", "w", zipfile.ZIP_DEFLATED) as z:
        for item in CODE_INCLUDE:
            p = ROOT / item
            if not p.exists():
                continue
            files = [p] if p.is_file() else [f for f in p.rglob("*") if f.is_file()]
            for f in files:
                if {"__pycache__", "node_modules", "target"} & set(f.parts) or f.name == ".DS_Store":
                    continue
                z.write(f, Path("ami-wye-case-study") / f.relative_to(ROOT))

    archive = shutil.make_archive(str(OUT), "zip", OUT.parent, OUT.name)
    print("folder :", OUT.relative_to(ROOT))
    for f in sorted(OUT.rglob("*")):
        if f.is_file():
            print("   ", f.relative_to(OUT), f"({f.stat().st_size // 1024} KB)")
    print("zip    :", Path(archive).relative_to(ROOT))


if __name__ == "__main__":
    main()
