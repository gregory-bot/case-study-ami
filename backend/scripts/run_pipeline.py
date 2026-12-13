"""One command to rebuild everything from the workbook (run from backend/):

    python scripts/run_pipeline.py

1. export workbook tabs -> seeds/*.csv
2. dbt build (seeds, models, tests) + compile analyses + dbt docs
3. funder analysis (CIs, regression), charts, data dictionary, offline dashboard, deck data
4. publish results to the React app: ../frontend/public/{data,content,files,charts}
Stops on the first failure.
"""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BIN = Path(sys.executable).parent
DBT = [str(BIN / "dbt"), "--no-use-colors"]
PROFILE = ["--profiles-dir", str(ROOT)]

STEPS = [
    [sys.executable, "scripts/export_seeds.py"],
    DBT + ["build"] + PROFILE,
    # keep the test results: later dbt commands overwrite target/run_results.json
    [sys.executable, "-c", "import shutil; shutil.copy('target/run_results.json', 'target/build_results.json')"],
    DBT + ["compile", "-s", "analyses"] + PROFILE,
    DBT + ["docs", "generate"] + PROFILE,
    [sys.executable, "scripts/funder_analysis.py"],
    [sys.executable, "scripts/make_charts.py"],
    [sys.executable, "scripts/build_data_dictionary.py"],
    [sys.executable, "scripts/build_offline_dashboard.py"],
    [sys.executable, "scripts/export_deck_data.py"],
    [sys.executable, "scripts/export_frontend_data.py"],
]

for cmd in STEPS:
    print(f"\n>>> {' '.join(Path(c).name if i == 0 else c for i, c in enumerate(cmd))}", flush=True)
    if subprocess.run(cmd, cwd=ROOT).returncode != 0:
        sys.exit(f"step failed: {cmd}")
print("\nDone.")
