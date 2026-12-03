import { useChartTheme } from "./chartTheme";
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { CustomTooltip } from "./ChartCard";

const SalesChart = ({ data = [], height = 320 }) => {
  const ct = useChartTheme();
  const formatted = data.map((d) => ({
    ...d,
    label: new Date(d.date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    }),
  }));

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <ComposedChart
          data={formatted}
          margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={ct.accent} stopOpacity={0.18} />
              <stop offset="95%" stopColor={ct.accent} stopOpacity={0} />
            </linearGradient>
          </defs>

          <CartesianGrid
            strokeDasharray="3 3"
            stroke={ct.grid}
            vertical={false}
          />

          <XAxis
            dataKey="label"
            stroke={ct.axis}
            tick={{ fill: ct.tick, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            interval="preserveStartEnd"
            minTickGap={24}
          />

          <YAxis
            yAxisId="left"
            stroke={ct.axis}
            tick={{ fill: ct.tick, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) =>
              v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`
            }
          />

          <YAxis
            yAxisId="right"
            orientation="right"
            stroke={ct.axis}
            tick={{ fill: ct.tick, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
          />

          <Tooltip
            content={
              <CustomTooltip
                formatter={(v, name) =>
                  name === "Revenue"
                    ? `₹${Number(v).toLocaleString("en-IN")}`
                    : v
                }
              />
            }
          />

          <Legend
            wrapperStyle={{ fontSize: 11, paddingTop: 8 }}
            iconType="circle"
          />

          <Area
            yAxisId="left"
            type="monotone"
            dataKey="revenue"
            name="Revenue"
            stroke={ct.accent}
            strokeWidth={2}
            fill="url(#revenueGradient)"
          />

          <Line
            yAxisId="right"
            type="monotone"
            dataKey="orders"
            name="Orders"
            stroke={ct.ink}
            strokeWidth={2}
            dot={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
};

export default SalesChart;