"""Assemble the submission folder, named as the brief asks: "<Name> - <Document title>".

    CANDIDATE_NAME="Your Full Name" python scripts/package_submission.py

Renders the markdown deliverables to PDF (needs Google Chrome), copies the deck, funder
summary and dashboard, and zips the code (SQL/dbt/Python) without local artefacts.
"""
import os
import re
import shutil
import subprocess
import zipfile
from pathlib import Path

import markdown

ROOT = Path(__file__).resolve().parents[1]
NAME = os.environ.get("CANDIDATE_NAME", "Gregory")
OUT = ROOT / "submission" / f"{NAME} - AMI Senior Analytics Engineer Case Study"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
CSS = """body{font:10.5pt/1.45 -apple-system,'Helvetica Neue',Arial,sans-serif;color:#191919;max-width:180mm;margin:0 auto}
h1{font-size:18pt;color:#0b4f4a}h2{font-size:13pt;color:#0b4f4a;margin-top:18px}h3{font-size:11pt}
table{border-collapse:collapse;width:100%;font-size:9pt;margin:6px 0}th,td{border-bottom:1px solid #e3e6ea;padding:4px 6px;text-align:left;vertical-align:top}
th{color:#5f6b76}code{background:#eef4f3;padding:0 3px;border-radius:3px;font-size:9pt}pre{background:#eef4f3;padding:8px;font-size:8.5pt}
@page{size:A4;margin:16mm}"""
DOCS = [
    ("docs/01_metric_definitions.md", "01 Metric Definitions"),
    ("docs/02_datasets.md", "02 Datasets, Validation and Field Documentation"),
    ("docs/03_metabase_self_service.md", "03 Metabase Self-Service Design"),
    ("docs/05_handover_checklist.md", "05 Handover Checklist"),
]
CODE_INCLUDE = ["README.md", "requirements.txt", "dbt_project.yml", "profiles.yml", ".gitignore",
                "models", "seeds", "tests", "analyses", "macros", "scripts", "docs", "dashboard",
                "deck/build_deck.js", "deck/apply_theme.js", "deck/package.json", "outputs"]


LIST_ITEM = re.compile(r"^\s*([-*]|\d+\.)\s")


def ensure_list_spacing(text: str) -> str:
    """python-markdown needs a blank line before a list that follows a paragraph (GitHub doesn't)."""
    out = []
    for line in text.splitlines():
        if LIST_ITEM.match(line) and out and out[-1].strip() and not LIST_ITEM.match(out[-1]) \
                and not out[-1].startswith(("  ", "|")):
            out.append("")
        out.append(line)
    return "\n".join(out)


def md_to_pdf(src: Path, dest: Path):
    html = markdown.markdown(ensure_list_spacing(src.read_text()), extensions=["tables", "fenced_code"])
    tmp = dest.with_suffix(".html")
    tmp.write_text(f"<!DOCTYPE html><html><head><meta charset='utf-8'><style>{CSS}</style></head><body>{html}</body></html>")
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
    shutil.copy(ROOT / "dashboard/index.html", dash / "dashboard.html")
    for png in (ROOT / "outputs/dashboard_screenshots").glob("*.png"):
        shutil.copy(png, dash / png.name)

    with zipfile.ZipFile(OUT / f"{NAME} - SQL and Code (dbt project).zip", "w", zipfile.ZIP_DEFLATED) as z:
        for item in CODE_INCLUDE:
            p = ROOT / item
            files = [p] if p.is_file() else [f for f in p.rglob("*") if f.is_file()]
            for f in files:
                if "__pycache__" in f.parts or f.name == ".DS_Store":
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
