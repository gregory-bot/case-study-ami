// Number formatting. Rounds half up (0.125 -> 13%, 18.25 -> 18.3) to match the deck and funder summary.
const halfUp = (v: number, dp: number) => {
  const f = 10 ** dp;
  return Math.round(v * f + Number.EPSILON * f) / f;
};

export const NA = "n/a";
export const pct = (v: number | null | undefined) => (v == null ? NA : `${halfUp(v * 100, 0)}%`);
export const pct1 = (v: number | null | undefined) => (v == null ? NA : `${halfUp(v * 100, 1).toFixed(1)}%`);
export const signedPct = (v: number | null | undefined) =>
  v == null ? NA : `${v >= 0 ? "+" : ""}${halfUp(v * 100, 1).toFixed(1)}%`;
export const signedPts = (v: number | null | undefined) =>
  v == null ? NA : `${v >= 0 ? "+" : ""}${halfUp(v, 1).toFixed(1)}`;
export const dec2 = (v: number | null | undefined) => (v == null ? NA : halfUp(v, 2).toFixed(2));
export const dec1 = (v: number | null | undefined) => (v == null ? NA : halfUp(v, 1).toFixed(1));
