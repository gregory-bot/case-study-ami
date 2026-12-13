"""Export the four data tabs of the case-study workbook to CSV seeds.

Values are written exactly as they appear in the workbook (no cleaning);
all cleaning happens in SQL (models/staging).
"""
import csv
import sys
from datetime import datetime
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parents[1]
XLSX = ROOT / "data" / "raw" / "AMI Case Study - Senior Analytics Engineer.xlsx"
TABS = ["cohorts", "participants", "session_attendance", "survey_responses"]


def fmt(v):
    if v is None:
        return ""
    if isinstance(v, datetime):
        return v.date().isoformat()
    if isinstance(v, float) and v.is_integer():
        return str(int(v))
    return str(v)


def main(xlsx=XLSX):
    wb = openpyxl.load_workbook(xlsx, data_only=True)
    for tab in TABS:
        ws = wb[tab]
        out = ROOT / "seeds" / f"raw_{tab}.csv"
        with out.open("w", newline="") as f:
            w = csv.writer(f)
            n = 0
            for row in ws.iter_rows(values_only=True):
                if all(c is None for c in row):
                    continue
                w.writerow([fmt(c) for c in row])
                n += 1
        print(f"{tab}: {n - 1} rows -> {out.relative_to(ROOT)}")


if __name__ == "__main__":
    main(*sys.argv[1:])
