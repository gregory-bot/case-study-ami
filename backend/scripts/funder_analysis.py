"""Funder analysis: uncertainty and robustness checks on top of the dbt marts.

Reads marts.participant_outcomes (built by `dbt build`) and writes:
  outputs/funder_comparisons.csv  - key gaps with 95% confidence intervals
  outputs/completion_model.csv    - logistic regression of completion (adjusted odds ratios)
It does not redefine any metric: all flags come from the mart.
"""
from pathlib import Path

import duckdb
import numpy as np
import pandas as pd
import statsmodels.formula.api as smf

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "outputs"
RNG = np.random.default_rng(42)


def load():
    con = duckdb.connect(str(ROOT / "ami_wye.duckdb"), read_only=True)
    return con.sql("select * from marts.participant_outcomes").df()


def diff_prop(a, b):
    """Difference in proportions (a - b) with a normal-approximation 95% CI."""
    a, b = a.dropna().astype(float), b.dropna().astype(float)
    pa, pb = a.mean(), b.mean()
    se = np.sqrt(pa * (1 - pa) / len(a) + pb * (1 - pb) / len(b))
    d = pa - pb
    return pa, pb, d, d - 1.96 * se, d + 1.96 * se, len(a), len(b)


def diff_mean(a, b):
    """Welch difference in means with a 95% CI."""
    a, b = a.dropna().astype(float), b.dropna().astype(float)
    d = a.mean() - b.mean()
    se = np.sqrt(a.var(ddof=1) / len(a) + b.var(ddof=1) / len(b))
    return a.mean(), b.mean(), d, d - 1.96 * se, d + 1.96 * se, len(a), len(b)


def diff_median(a, b, n_boot=5000):
    """Difference in medians with a percentile-bootstrap 95% CI."""
    a, b = a.dropna().to_numpy(float), b.dropna().to_numpy(float)
    boots = [np.median(RNG.choice(a, len(a))) - np.median(RNG.choice(b, len(b))) for _ in range(n_boot)]
    lo, hi = np.percentile(boots, [2.5, 97.5])
    return np.median(a), np.median(b), np.median(a) - np.median(b), lo, hi, len(a), len(b)


def comparisons(df):
    att = df[df.has_attendance_data]
    groups = {
        "Women vs men": ("is_woman", True, False),
        "Youth vs adults": ("is_youth", True, False),
        "Offline vs online": ("delivery_mode", "Offline", "Online"),
    }
    metrics = [
        ("Completion rate", "is_completed", diff_prop, True),
        ("Endline response rate", "has_valid_endline", diff_prop, False),
        ("Knowledge gain (points)", "knowledge_change", diff_mean, False),
        ("Revenue change (median %)", "revenue_change_pct", diff_median, False),
        ("Satisfaction (1-5)", "satisfaction_score", diff_mean, False),
        ("Satisfied (4-5)", "is_satisfied", diff_prop, False),
    ]
    rows = []
    for gname, (col, ga, gb) in groups.items():
        for mname, mcol, fn, needs_att in metrics:
            d = att if needs_att else df
            a, b = d.loc[d[col] == ga, mcol], d.loc[d[col] == gb, mcol]
            va, vb, diff, lo, hi, na, nb = fn(a, b)
            rows.append(dict(comparison=gname, metric=mname, group_a=va, group_b=vb, difference=diff,
                             ci_low=lo, ci_high=hi, n_a=na, n_b=nb,
                             clear_difference=bool(lo > 0 or hi < 0)))
    return pd.DataFrame(rows)


def completion_model(df):
    """Adjusted odds of completing: does the offline gap survive country, gender, youth
    and cohort length? Cohorts without attendance data are excluded."""
    d = df[df.has_attendance_data].copy()
    d["completed"] = d.is_completed.astype(int)
    d["offline"] = (d.delivery_mode == "Offline").astype(int)
    d["woman"] = d.is_woman.astype(int)
    d["youth"] = d.is_youth.astype(int)
    d["nigeria"] = (d.country == "Nigeria").astype(int)
    m = smf.logit("completed ~ offline + woman + youth + nigeria + sessions_scheduled", data=d).fit(disp=0)
    ci = m.conf_int()
    out = pd.DataFrame({
        "term": m.params.index,
        "odds_ratio": np.exp(m.params.values),
        "ci_low": np.exp(ci[0].values),
        "ci_high": np.exp(ci[1].values),
        "p_value": m.pvalues.values,
    })
    out["n"] = int(m.nobs)
    return out


def main():
    df = load()
    OUT.mkdir(exist_ok=True)
    comp = comparisons(df)
    comp.to_csv(OUT / "funder_comparisons.csv", index=False)
    model = completion_model(df)
    model.to_csv(OUT / "completion_model.csv", index=False)
    with pd.option_context("display.width", 200, "display.max_columns", 20, "display.float_format", "{:.3f}".format):
        print(comp)
        print(model)


if __name__ == "__main__":
    main()
