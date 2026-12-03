export const CustomTooltip = ({ active, payload, label, formatter }) => {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-lg py-2.5 px-3.5 bg-obsidian-900/95 backdrop-blur-xl border border-gold-400/30 shadow-2xl">
      {label && (
        <p className="text-[10px] uppercase tracking-[0.2em] text-gold-400/80 mb-1.5">
          {label}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry, i) => (
          <div key={i} className="flex items-center gap-2 text-xs">
            <span
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{ backgroundColor: entry.color || entry.payload?.fill }}
            />
            <span className="text-obsidian-400">{entry.name}:</span>
            <span className="text-obsidian-50 font-semibold tabular-nums">
              {formatter
                ? formatter(entry.value, entry.name)
                : Number(entry.value).toLocaleString("en-IN")}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

const ChartCard = ({
  title,
  subtitle,
  icon: Icon,
  action,
  children,
  className = "",
}) => (
  <div className={`glass-panel p-6 relative overflow-hidden ${className}`}>
    <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />

    <div className="flex items-start justify-between mb-6 gap-3 flex-wrap">
      <div>
        <div className="flex items-center gap-3 mb-1">
          {Icon && (
            <Icon size={16} className="text-gold-400" strokeWidth={1.75} />
          )}
          <h2 className="font-serif text-xl text-obsidian-50">{title}</h2>
        </div>
        {subtitle && (
          <p className="text-xs text-obsidian-400 ml-7">{subtitle}</p>
        )}
      </div>
      {action}
    </div>

    {children}
  </div>
);

export default ChartCard;