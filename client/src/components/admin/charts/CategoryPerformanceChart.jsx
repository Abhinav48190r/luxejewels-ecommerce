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

const CategoryPerformanceChart = ({ data = [], height = 340 }) => {
  const ct = useChartTheme();
  const formatted = data.slice(0, 8).map((c) => ({
    name: c.name?.length > 20 ? `${c.name.slice(0, 20)}…` : c.name,
    revenue: c.revenue,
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
            width={120}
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
                fill={ct.ink}
                fillOpacity={Math.max(1 - i * 0.12, 0.3)}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default CategoryPerformanceChart;