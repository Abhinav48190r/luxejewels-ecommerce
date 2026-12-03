import { useChartTheme } from "./chartTheme";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts";
import { CustomTooltip } from "./ChartCard";

const TopProductsChart = ({ data = [], height = 340 }) => {
  const ct = useChartTheme();
  // phones: a slimmer label column so the bars keep their room
  const narrow = typeof window !== 'undefined' && window.innerWidth < 640;
  const formatted = data.slice(0, 8).map((p) => ({
    name: p.name?.length > 24 ? `${p.name.slice(0, 24)}…` : p.name,
    revenue: p.revenue,
    soldCount: p.soldCount,
  }));

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <BarChart
          data={formatted}
          layout="vertical"
          margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke={ct.grid}
            horizontal={false}
          />

          <XAxis
            type="number"
            tick={{ fill: ct.tick, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) =>
              v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`
            }
          />

          <YAxis
            type="category"
            dataKey="name"
            tick={{ fill: ct.tick, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={narrow ? 92 : 150}
            tickFormatter={(v) => (narrow && String(v).length > 14 ? String(v).slice(0, 13) + '…' : v)}
          />

          <Tooltip
            content={
              <CustomTooltip
                formatter={(v) => `₹${Number(v).toLocaleString("en-IN")}`}
              />
            }
          />

          <Bar dataKey="revenue" name="Revenue" radius={[0, 6, 6, 0]}>
            {formatted.map((_, i) => (
              <Cell
                key={i}
                fill={ct.accent}
                fillOpacity={Math.max(1 - i * 0.12, 0.3)}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default TopProductsChart;