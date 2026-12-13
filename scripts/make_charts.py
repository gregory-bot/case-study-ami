"""Charts for the deck and funder summary, read from the dbt marts (no metric logic here)."""
from pathlib import Path

import duckdb
import matplotlib
import pandas as pd

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "outputs" / "charts"
# Validated with the dataviz palette checker: teal/orange pass CVD, chroma and contrast;
# grey is a deliberate neutral for comparison groups, always direct-labelled.
TEAL, ORANGE, GREY = "#00897b", "#e07a2f", "#aab3ba"
TEXT, TEXT2, GRID = "#191919", "#666666", "#e6e6e6"

plt.rcParams.update({
    "font.family": "DejaVu Sans", "font.size": 10, "text.color": TEXT,
    "axes.edgecolor": GRID, "axes.labelcolor": TEXT2, "xtick.color": TEXT2, "ytick.color": TEXT2,
    "axes.spines.top": False, "axes.spines.right": False, "axes.spines.left": False,
    "axes.grid": True, "axes.grid.axis": "x", "grid.color": GRID, "grid.linewidth": 0.8,
    "figure.dpi": 200, "axes.axisbelow": True, "savefig.bbox": "tight", "savefig.facecolor": "white",
})


def pct(v):
    """Round half up (0.125 -> 13%), matching the summary and the deck."""
    return f"{int(v * 100 + 0.5)}%"


def con():
    return duckdb.connect(str(ROOT / "ami_wye.duckdb"), read_only=True)


def segment_panels():
    """Focus group (blue) vs comparison group (grey) for four funder metrics."""
    seg = con().sql("select * from marts.segment_outcomes").df().set_index(["dimension", "segment"])
    pairs = [("Women", ("Gender", "Female"), "Men", ("Gender", "Male")),
             ("Youth 18-35", ("Age band", "Youth (18-35)"), "Adults 36+", ("Age band", "Adult (36+)")),
             ("Offline", ("Delivery mode", "Offline"), "Online", ("Delivery mode", "Online"))]
    metrics = [("completion_rate", "Completion rate", "{:.0%}", 1),
               ("avg_knowledge_change", "Knowledge gain (points)", "+{:.1f}", 1),
               ("median_revenue_change_pct", "Median revenue change", "+{:.0%}", 1),
               ("avg_satisfaction", "Satisfaction (1-5)", "{:.2f}", 1)]
    fig, axes = plt.subplots(1, 4, figsize=(13, 3.6), sharey=True)
    ylabels, ypos = [], []
    for i, (fa, ka, fb, kb) in enumerate(pairs):
        base = i * 3
        ypos += [base, base + 1]
        ylabels += [fa, fb]
    for ax, (col, title, fmt, _) in zip(axes, metrics):
        vals = []
        for i, (fa, ka, fb, kb) in enumerate(pairs):
            vals += [(i * 3, seg.loc[ka, col], TEAL), (i * 3 + 1, seg.loc[kb, col], GREY)]
        vmax = max(v for _, v, _ in vals)
        for y, v, c in vals:
            ax.barh(y, v, color=c, height=0.8)
            ax.text(v + vmax * 0.02, y, fmt.format(v), va="center", fontsize=9, color=TEXT)
        ax.set_title(title, loc="left", fontsize=11, fontweight="bold", color=TEXT)
        ax.set_xlim(0, vmax * 1.3)
        ax.xaxis.set_visible(False)
        ax.tick_params(axis="y", length=0)
    axes[0].set_yticks(ypos, ylabels)
    axes[0].invert_yaxis()
    fig.text(0, -0.04, "Completion excludes NG-WYE-OFF-02 (no attendance data). Outcomes use participants with valid "
             "baseline and endline. Revenue change is per participant, local currency.", fontsize=8, color=TEXT2)
    fig.savefig(OUT / "funder_segments.png")
    plt.close(fig)


def dashboard_reconciliation():
    sql = (ROOT / "target/compiled/ami_wye/analyses/reconcile_dashboard_definitions.sql").read_text()
    df = con().sql(sql).df()
    fig, ax = plt.subplots(figsize=(10, 4))
    x = range(len(df))
    w = 0.26
    series = [("a_completion_rate", "Dashboard A (>=6 sessions)", ORANGE),
              ("b_completion_rate", "Dashboard B (>=75%, raw rows)", GREY),
              ("proposed_completion_rate", "Proposed (>=75% of scheduled)", TEAL)]
    for j, (col, lab, c) in enumerate(series):
        xs = [i + (j - 1) * w for i in x]
        vals = df[col]
        ax.bar(xs, vals.fillna(0), width=w - 0.03, color=c, label=lab)
        for xi, v in zip(xs, vals):
            ax.text(xi, (0 if pd.isna(v) else v) + 0.015, "n/a" if pd.isna(v) else f"{v:.0%}",
                    ha="center", fontsize=7.5, color=TEXT)
    ax.set_xticks(list(x), [f"{c}\n({s} sessions)" for c, s in zip(df.cohort_code, df.sessions_scheduled)], fontsize=8.5)
    ax.yaxis.set_major_formatter(matplotlib.ticker.PercentFormatter(1, decimals=0))
    ax.grid(axis="y", color=GRID)
    ax.grid(axis="x", visible=False)
    ax.set_ylim(0, 0.85)
    ax.legend(frameon=False, ncol=3, loc="upper center", bbox_to_anchor=(0.5, 1.12), fontsize=9)
    ax.annotate("A and B report 0%;\ntruth is unknown\n(no ODK data)", xy=(4, 0.07), xytext=(4, 0.3),
                ha="center", fontsize=8, color=TEXT2, arrowprops=dict(arrowstyle="-", color=TEXT2))
    fig.savefig(OUT / "dashboard_reconciliation.png")
    plt.close(fig)


def cohort_completion():
    df = con().sql("""select cohort_code, delivery_mode, sessions_scheduled, completion_rate,
                             endline_response_rate_completers, endline_response_rate_non_completers
                      from marts.cohort_summary order by delivery_mode, cohort_code""").df()
    fig, ax = plt.subplots(figsize=(6.5, 3.4))
    d = df.dropna(subset=["completion_rate"]).sort_values("completion_rate")
    colors = [TEAL if m == "Offline" else GREY for m in d.delivery_mode]
    ax.barh(d.cohort_code + "  (" + d.sessions_scheduled.astype(str) + " sess.)", d.completion_rate, color=colors, height=0.7)
    for y, v in enumerate(d.completion_rate):
        ax.text(v + 0.01, y, f"{v:.0%}", va="center", fontsize=9)
    ax.xaxis.set_visible(False)
    ax.tick_params(axis="y", length=0)
    ax.set_xlim(0, 0.85)
    ax.set_title("Completion by cohort  (teal = offline, grey = online)", loc="left", fontsize=10, fontweight="bold")
    fig.savefig(OUT / "cohort_completion.png")
    plt.close(fig)

    fig, ax = plt.subplots(figsize=(6.5, 3.4))
    d = df.dropna(subset=["endline_response_rate_completers"])
    x = range(len(d))
    ax.bar([i - 0.2 for i in x], d.endline_response_rate_completers, width=0.38, color=TEAL, label="Completers")
    ax.bar([i + 0.2 for i in x], d.endline_response_rate_non_completers, width=0.38, color=GREY, label="Non-completers")
    ax.set_xticks(list(x), d.cohort_code, fontsize=7.5)
    ax.yaxis.set_major_formatter(matplotlib.ticker.PercentFormatter(1, decimals=0))
    ax.grid(axis="y", color=GRID)
    ax.grid(axis="x", visible=False)
    ax.legend(frameon=False, fontsize=8, ncol=2, loc="lower right", bbox_to_anchor=(1, 1.0))
    ax.set_title("Endline response rate", loc="left", fontsize=10, fontweight="bold", pad=8)
    fig.savefig(OUT / "response_bias.png")
    plt.close(fig)


def completion_by_group():
    """Slide chart: completion for each focus group vs its comparison group."""
    seg = con().sql("select * from marts.segment_outcomes").df().set_index(["dimension", "segment"])
    rows = [("Women", ("Gender", "Female"), TEAL), ("Men", ("Gender", "Male"), GREY),
            ("Youth 18-35", ("Age band", "Youth (18-35)"), TEAL), ("Adults 36+", ("Age band", "Adult (36+)"), GREY),
            ("Offline", ("Delivery mode", "Offline"), TEAL), ("Online", ("Delivery mode", "Online"), GREY),
            ("Youth online", ("Mode x age band", "Online / Youth (18-35)"), ORANGE)]
    fig, ax = plt.subplots(figsize=(6.4, 4.4))
    ys = [0, 1, 2.6, 3.6, 5.2, 6.2, 7.8]
    for y, (lab, key, c) in zip(ys, rows):
        v = seg.loc[key, "completion_rate"]
        ax.barh(y, v, color=c, height=0.8)
        ax.text(v + 0.012, y, pct(v), va="center", fontsize=11, color=TEXT)
    ax.set_yticks(ys, [r[0] for r in rows], fontsize=11)
    ax.invert_yaxis()
    ax.xaxis.set_visible(False)
    ax.tick_params(axis="y", length=0)
    ax.set_xlim(0, 0.78)
    ax.set_title("Completion rate (attended at least 75% of scheduled sessions)", loc="left", fontsize=11, fontweight="bold")
    fig.savefig(OUT / "completion_by_group.png")
    plt.close(fig)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    segment_panels()
    dashboard_reconciliation()
    cohort_completion()
    completion_by_group()
    print("charts ->", OUT.relative_to(ROOT), sorted(p.name for p in OUT.glob("*.png")))
