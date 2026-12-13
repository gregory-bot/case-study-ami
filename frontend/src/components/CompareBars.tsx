import { CHART } from "../data/colors";
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export interface CompareRow { name: string; value: number | null; n: number; focus: boolean; highlight?: boolean }

interface Props { rows: CompareRow[]; format: (v: number | null) => string; height?: number; max?: number }

/** Horizontal bars: focus group (teal) vs comparison group (grey). Values always direct-labelled. */
export default function CompareBars({ rows, format, height, max }: Props) {
  const data = rows.map((r) => ({ ...r, plot: r.value ?? 0 }));
  const top = max ?? Math.max(...data.map((d) => d.plot), 0) * 1.25;
  return (
    <div className="chart-box" style={{ height: height ?? Math.max(160, rows.length * 38 + 20) }}>
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 52, bottom: 4, left: 4 }} barCategoryGap={6}>
          <XAxis type="number" hide domain={[0, top || 1]} />
          <YAxis type="category" dataKey="name" width={96} tickLine={false} axisLine={false} tick={{ fill: "#5b6b6c", fontSize: 12 }} />
          <Tooltip
            cursor={{ fill: "rgba(70,147,148,0.08)" }}
            formatter={(_v, _n, item) => [`${format(item.payload.value)} (n = ${item.payload.n})`, item.payload.name]}
            labelFormatter={() => ""}
            contentStyle={{ borderRadius: 10, border: "1px solid #e1e8e8", fontSize: 13 }}
          />
          <Bar dataKey="plot" radius={[0, 6, 6, 0]} isAnimationActive={false}>
            {data.map((d) => (
              <Cell key={d.name} fill={d.highlight ? CHART.highlight : d.focus ? CHART.focus : CHART.base} />
            ))}
            <LabelList dataKey="value" position="right" formatter={(v: number | null) => format(v)} style={{ fill: "#1d2b2c", fontSize: 12, fontWeight: 600 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
