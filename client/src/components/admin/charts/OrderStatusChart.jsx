import { ADMIN_ORDER_STATUS } from "../../../utils/format";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from "recharts";
import { CustomTooltip } from "./ChartCard";

export const STATUS_COLORS = {
  PENDING: "#D4AF37",
  CONFIRMED: "#10B981",
  PROCESSING: "#F59E0B",
  PACKED: "#8B5CF6",
  SHIPPED: "#3B82F6",
  DELIVERED: "#059669",
  CANCELLED: "#EF4444",
  REFUNDED: "#6B7280",
};

const OrderStatusChart = ({ data: raw = [], height = 240 }) => {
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
                fill={STATUS_COLORS[entry.status] || "#6B7280"}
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