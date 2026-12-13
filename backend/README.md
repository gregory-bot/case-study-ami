# Backend: data pipeline

dbt + DuckDB (SQL) and Python. It turns the raw workbook into tested marts, then into the analysis, charts and the JSON the website reads. See the [root README](../README.md) for the full picture.

## Run

```bash
pip install -r requirements.txt     # from a Python 3.12 virtualenv
python scripts/run_pipeline.py      # run from this folder
```

## Pipeline steps (`scripts/run_pipeline.py`)

| Step | Script | Output |
|---|---|---|
| 1 | `export_seeds.py` | `seeds/raw_*.csv`, exported 1:1 from `data/raw/*.xlsx` |
| 2 | `dbt build` | `ami_wye.duckdb`: staging → intermediate → marts, plus 67 tests |
| 3 | `dbt compile` / `dbt docs generate` | compiled analyses and the docs site in `target/` |
| 4 | `funder_analysis.py` | `outputs/funder_comparisons.csv` (95% CIs), `outputs/completion_model.csv` (logistic regression) |
| 5 | `make_charts.py` | `outputs/charts/*.png` |
| 6 | `build_data_dictionary.py` | `../docs/02_datasets.md`, generated from the dbt YAML |
| 7 | `build_offline_dashboard.py` | `offline_dashboard/index.html`, with the data embedded |
| 8 | `export_deck_data.py` | `outputs/deck_data.json`, every figure the deck uses |
| 9 | `export_frontend_data.py` | `../frontend/public/{data,content,files,charts}` |

## Where to change things

| Change | Where |
|---|---|
| Business rules (75% threshold, 30-day endline window, youth age band) | `vars` in `dbt_project.yml` |
| Metric logic | `models/intermediate/`, `models/marts/` |
| Column docs and tests | `models/**/_*.yml`, `tests/` |

Other scripts (run by hand; they need Google Chrome):

- `scripts/build_pdfs.py` prints the submission PDFs in the website's theme to `../docs/pdf/`.
- `scripts/package_submission.py` builds the submission folder and zip from those PDFs, the deck and the mock-up.
- `scripts/screenshot_dashboard.sh` takes screenshots of the offline dashboard.
