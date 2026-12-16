// Find your ring size at home:
//  A) Ring you own — calibrate the screen with a bank card, then match a circle to the inside of the ring.
//  B) Paper strip — wrap it round the finger, measure the length in mm.
// The result maps to the sizes this piece is made in, and can be applied with one click.
import { useEffect, useMemo, useState } from 'react';
import { Ruler, CreditCard, Circle, Check } from 'lucide-react';
import { CARD_MM, usSizeFor, indianSize, closestOffered, diameterFromCircumference, RING } from '../../utils/ringSize';

const CAL_KEY = 'luxe-px-per-mm';
const readCal = () => { try { const v = Number(localStorage.getItem(CAL_KEY)); return v > 1 && v < 20 ? v : null; } catch { return null; } };

export default function RingSizer({ offered = [], onPick }) {
  const [tab, setTab] = useState('ring');
  const [pxPerMm, setPxPerMm] = useState(readCal);
  const [calibrating, setCalibrating] = useState(!readCal());
  // card width on screen in px while calibrating (start from the CSS reference: 96 px per inch)
  const [cardPx, setCardPx] = useState(() => Math.round((readCal() || 96 / 25.4) * CARD_MM));
  const [diaMm, setDiaMm] = useState(16.5);
  const [circ, setCirc] = useState('');

  useEffect(() => { if (!calibrating) setCardPx(Math.round((pxPerMm || 96 / 25.4) * CARD_MM)); }, [calibrating, pxPerMm]);

  const saveCal = () => {
    const v = cardPx / CARD_MM;
    setPxPerMm(v);
    try { localStorage.setItem(CAL_KEY, String(v)); } catch { /* storage blocked */ }
    setCalibrating(false);
  };

  const mm = tab === 'ring' ? diaMm : diameterFromCircumference(Number(circ) || 0);
  const result = useMemo(() => {
    if (!(mm > 0)) return null;
    const us = usSizeFor(mm);
    return { mm, us, indian: indianSize(mm), pick: closestOffered(mm, offered) };
  }, [mm, offered]);
  const minMm = RING[0][1] - 1, maxMm = RING[RING.length - 1][1] + 1;
  const inRange = mm >= minMm && mm <= maxMm;

  return (
    <div className="space-y-6">
      <div className="flex gap-2" role="tablist" aria-label="How to measure">
        {[['ring', 'A ring that fits', Circle], ['strip', 'Paper strip', Ruler]].map(([k, label, Icon]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`min-h-[44px] px-4 rounded-full border text-sm inline-flex items-center gap-2 ${tab === k ? 'border-gold-400 text-gold-500 bg-gold-400/10' : 'border-obsidian-700/50 text-obsidian-300 hover:border-gold-400/60'}`}>
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {tab === 'ring' && (calibrating ? (
        <section aria-labelledby="cal-title" className="space-y-4">
          <h3 id="cal-title" className="font-semibold text-obsidian-50 flex items-center gap-2"><CreditCard size={16} className="text-gold-500" /> Step 1 — match your screen</h3>
          <p className="text-sm text-obsidian-300">Every screen is a different size. Hold any bank or ATM card flat against the screen and move the slider until the box is exactly as wide as the card.</p>
          <div className="overflow-x-auto py-2">
            <div className="border-2 border-gold-500 bg-gold-400/10" style={{ width: cardPx, height: cardPx * (53.98 / CARD_MM), borderRadius: cardPx * 0.037 }} aria-hidden="true" />
          </div>
          <label htmlFor="cal-range" className="block text-sm text-obsidian-300">Card width on screen: <b className="text-obsidian-50 tabular-nums">{cardPx}px</b></label>
          <input id="cal-range" type="range" min={150} max={700} value={cardPx} onChange={(e) => setCardPx(Number(e.target.value))} className="w-full accent-[var(--color-accent)]" />
          <button type="button" onClick={saveCal} className="btn-liquid-gold">It matches the card</button>
        </section>
      ) : (
        <section aria-labelledby="ring-title" className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 id="ring-title" className="font-semibold text-obsidian-50">Step 2 — match your ring</h3>
            <button type="button" onClick={() => setCalibrating(true)} className="min-h-[44px] text-sm text-obsidian-400 underline underline-offset-4 hover:text-gold-500">Redo the card step</button>
          </div>
          <p className="text-sm text-obsidian-300">Lay a ring that fits on the circle and move the slider until the gold line sits just inside the ring.</p>
          <div className="flex justify-center py-4">
            <div className="rounded-full border-2 border-gold-500 grid place-items-center"
              style={{ width: diaMm * pxPerMm, height: diaMm * pxPerMm }} aria-hidden="true">
              <span className="text-xs tabular-nums text-obsidian-400">{diaMm.toFixed(1)} mm</span>
            </div>
          </div>
          <label htmlFor="ring-range" className="sr-only">Inside diameter</label>
          <input id="ring-range" type="range" min={minMm} max={maxMm} step={0.1} value={diaMm} onChange={(e) => setDiaMm(Number(e.target.value))} className="w-full accent-[var(--color-accent)]" />
        </section>
      ))}

      {tab === 'strip' && (
        <section className="space-y-3">
          <p className="text-sm text-obsidian-300">Wrap a thin strip of paper around the base of your finger, mark where it meets, and measure that length with a ruler. Measure in the evening, when fingers are slightly bigger.</p>
          <label htmlFor="circ" className="block text-sm font-medium text-obsidian-100">Length of the strip (mm)</label>
          <input id="circ" inputMode="decimal" className="input-glass max-w-[200px] tabular-nums" placeholder="e.g. 52" value={circ} onChange={(e) => setCirc(e.target.value.replace(/[^\d.]/g, ''))} />
        </section>
      )}

      {result && !(tab === 'ring' && calibrating) && (
        <div className="p-4 rounded-lg border border-[var(--color-border-strong)]" role="status" aria-live="polite">
          {inRange && result.us ? (
            <>
              <p className="text-obsidian-50"><b>Your size: US {result.us}</b> <span className="text-obsidian-400">· Indian {result.indian} · {result.mm.toFixed(1)} mm inside</span></p>
              {result.pick && onPick && (
                <button type="button" onClick={() => onPick(result.pick)} className="btn-liquid-gold mt-3 !py-2.5">
                  <Check size={15} /> Choose size {result.pick}{result.pick !== result.us ? ' (closest made)' : ''}
                </button>
              )}
            </>
          ) : (
            <p className="text-sm text-obsidian-300">That&apos;s outside our ring chart ({RING[0][1]}–{RING[RING.length - 1][1]} mm). Please measure again, or contact us for a custom size.</p>
          )}
        </div>
      )}
    </div>
  );
}
