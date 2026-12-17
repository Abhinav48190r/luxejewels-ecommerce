// Today's 22K gold rate for 10 g, read from the pricing master (cached by the API).
// Shows nothing until the rate is known, and nothing at all if gold is paused.
import { useEffect, useState } from "react";
import { loadGoldRate, type GoldRate } from "../../lib/storefront";

const inr = (v: number) => "₹" + Math.round(v).toLocaleString("en-IN");

function updatedLabel(at: string | null): string {
  if (!at) return "";
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return "";
  return `Updated ${d.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}`;
}

export default function RateChip({ className = "" }: { className?: string }) {
  const [rate, setRate] = useState<GoldRate | null>(null);

  useEffect(() => {
    let alive = true;
    loadGoldRate().then((r) => {
      if (alive) setRate(r);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (!rate) return null;
  const updated = updatedLabel(rate.updatedAt);
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap ${className}`}
      title={updated || undefined}
      data-testid="rate-chip"
    >
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
      <span>
        {rate.purity} gold today <span className="font-semibold text-gradient-gold tabular-nums">{inr(rate.per10g)}</span>/10 g
      </span>
      {updated && <span className="sr-only">. {updated}</span>}
    </span>
  );
}
