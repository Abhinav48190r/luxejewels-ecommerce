import { useChartTheme } from "./chartTheme";
import { ADMIN_ORDER_STATUS } from "../../../utils/format";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from "recharts";
import { CustomTooltip } from "./ChartCard";

// legacy export kept for callers; colours now come from useChartTheme().status
export const STATUS_COLORS = {};

const OrderStatusChart = ({ data: raw = [], height = 240 }) => {
  const ct = useChartTheme();
  const data = raw.map((d) => ({ ...d, label: ADMIN_ORDER_STATUS[d.status] || d.status }));
  const total = data.reduce((s, d) => s + d.count, 0);

  return (
    <div className="relative" style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={data}
            dataKey="count"
            nameKey="label"
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={90}
            paddingAngle={2}
            stroke="none"
          >
            {data.map((entry) => (
              <Cell
                key={entry.status}
                fill={ct.status[entry.status] || ct.muted}
              />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
        </PieChart>
      </ResponsiveContainer>

      {total > 0 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <p className="font-serif text-3xl text-obsidian-50 tabular-nums">
            {total}
          </p>
          <p className="text-[10px] uppercase tracking-[0.24em] text-gold-400/80 mt-1">
            Orders
          </p>
        </div>
      )}
    </div>
  );
};

export default OrderStatusChart;