import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { LanguageStat } from "@/lib/types";
import { formatBytes, getLanguageColor } from "@/lib/utils";

interface LanguageBarChartProps {
  languages: LanguageStat[];
}

export function LanguageBarChart({ languages }: LanguageBarChartProps) {
  if (!languages.length) {
    return (
      <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-border-strong bg-surface-elevated px-4 text-center text-sm text-ink-muted">
        No language breakdown was reported by GitHub for this repository.
      </div>
    );
  }

  const topLanguages = languages.slice(0, 7);
  const chartData = topLanguages.map((lang, idx) => ({
    ...lang,
    color: getLanguageColor(lang.name, idx),
  }));

  return (
    <div className="space-y-4">
      {/* Stacked proportional strip */}
      <div
        className="flex h-3 w-full overflow-hidden rounded-full bg-surface-hover"
        aria-label="Language distribution strip"
      >
        {chartData.map((lang) => (
          <div
            key={lang.name}
            style={{
              width: `${Math.max(lang.percentage, 1)}%`,
              backgroundColor: lang.color,
            }}
            title={`${lang.name}: ${lang.percentage}%`}
          />
        ))}
      </div>

      {/* Horizontal Recharts bar chart */}
      <div className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 2, right: 16, left: 4, bottom: 2 }}
          >
            <XAxis
              type="number"
              domain={[0, 100]}
              tickFormatter={(v) => `${v}%`}
              stroke="#68768f"
              fontSize={11}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={92}
              stroke="#263247"
              fontSize={12}
              fontWeight={500}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              cursor={{ fill: "rgba(102, 85, 217, 0.06)" }}
              contentStyle={{
                backgroundColor: "#FFFFFF",
                borderColor: "#E3DFD6",
                borderRadius: "10px",
                color: "#263247",
                fontSize: "12px",
                boxShadow: "0 6px 18px rgba(38, 50, 71, 0.08)",
              }}
              formatter={(value: number, _name: string, props: { payload?: LanguageStat }) => [
                `${value}% (${formatBytes(props.payload?.bytes)})`,
                "Share",
              ]}
            />
            <Bar dataKey="percentage" radius={[0, 6, 6, 0]} barSize={16}>
              {chartData.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Readable legend chips */}
      <div className="flex flex-wrap gap-2">
        {chartData.map((lang) => (
          <div
            key={lang.name}
            className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface-elevated px-2.5 py-1 text-xs"
          >
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: lang.color }}
            />
            <span className="font-medium text-ink">{lang.name}</span>
            <span className="font-mono text-ink-muted">{lang.percentage}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
