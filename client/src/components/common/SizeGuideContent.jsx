// Size charts + how-to-measure, used on /size-guide and in the product page size-guide popup.
const RING = [['4', 14.9], ['4.5', 15.3], ['5', 15.7], ['5.5', 16.1], ['6', 16.5], ['6.5', 16.9], ['7', 17.3], ['7.5', 17.7], ['8', 18.1], ['8.5', 18.5], ['9', 18.9], ['9.5', 19.4], ['10', 19.8], ['10.5', 20.2], ['11', 20.6]];
const BANGLE = [['2.2', 54], ['2.4', 57.2], ['2.6', 60.3], ['2.8', 63.5], ['2.10', 66.7]];
const CHAIN = [['14', 'Choker — sits at the base of the neck'], ['16', 'Collarbone'], ['18', 'Most popular — just below the collarbone'], ['20', 'Upper chest'], ['22', 'Neckline of most tops'], ['24', 'Mid-chest, good for pendants']];

const Table = ({ head, rows }) => (
  <div className="overflow-x-auto rounded-xl border border-white/10">
    <table className="w-full text-sm">
      <thead><tr className="bg-white/[0.04]">{head.map((h) => <th key={h} scope="col" className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-400/80">{h}</th>)}</tr></thead>
      <tbody>{rows.map((r) => <tr key={r[0]} className="border-t border-white/5">{r.map((c, i) => <td key={i} className="px-4 py-2 text-obsidian-200 tabular-nums">{c}</td>)}</tr>)}</tbody>
    </table>
  </div>
);

export default function SizeGuideContent({ only }) {
  const show = (k) => !only || only === k;
  return (
    <div className="space-y-10">
      {show('ring') && (
        <section>
          <h3 className="font-serif text-2xl text-obsidian-50 mb-2">Rings</h3>
          <p className="text-sm text-obsidian-300 mb-4 leading-relaxed">Measure the inside diameter of a ring that already fits the finger, or wrap a strip of paper around the finger, mark where it overlaps, and divide that length by 3.14. Measure in the evening, when fingers are slightly larger.</p>
          <Table head={['US size', 'Inside diameter (mm)', 'Indian size (approx.)']} rows={RING.map(([s, mm]) => [s, mm.toFixed(1), Math.round((mm - 13) * 2.86)])} />
        </section>
      )}
      {show('bangle') && (
        <section>
          <h3 className="font-serif text-2xl text-obsidian-50 mb-2">Bangles &amp; kadas</h3>
          <p className="text-sm text-obsidian-300 mb-4 leading-relaxed">Bring your thumb and little finger together and measure around the widest part of the hand. Pick the size whose inside diameter just slips over it.</p>
          <Table head={['Bangle size', 'Inside diameter (mm)']} rows={BANGLE.map(([s, mm]) => [s, mm.toFixed(1)])} />
        </section>
      )}
      {show('chain') && (
        <section>
          <h3 className="font-serif text-2xl text-obsidian-50 mb-2">Chains &amp; necklaces</h3>
          <p className="text-sm text-obsidian-300 mb-4 leading-relaxed">Length is measured end to end, clasp included.</p>
          <Table head={['Length (inches)', 'Where it sits']} rows={CHAIN} />
        </section>
      )}
      {show('bracelet') && (
        <section>
          <h3 className="font-serif text-2xl text-obsidian-50 mb-2">Bracelets &amp; anklets</h3>
          <p className="text-sm text-obsidian-300 leading-relaxed">Measure the wrist (or ankle) snugly and add about ½ inch for a comfortable fit. Most wrists take 6.5–7.5 inch bracelets; most anklets are 9.5–10.5 inches.</p>
        </section>
      )}
    </div>
  );
}
