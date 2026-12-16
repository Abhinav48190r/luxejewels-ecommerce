// Photo try-on: put a drawing of the piece (in the chosen metal colour) on your own photo.
// Drag to move; sliders for size and angle; "Save picture" downloads the result.
// The photo never leaves the browser — nothing is uploaded.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, ImagePlus, Download, RotateCcw } from 'lucide-react';

const kindFor = (cat = '') => {
  if (/nose/.test(cat)) return 'stud';
  if (/ring/.test(cat)) return 'ring';
  if (/ear/.test(cat)) return 'earring';
  if (/bangle|kada|bracelet|anklet|payal/.test(cat)) return 'bangle';
  return 'pendant'; // pendants, chains, necklaces, mangalsutra, sets
};

// Simple drawings, 200×200 viewBox. `m` metal colour, `g` stone colour.
const shape = (kind, m, g) => {
  const shine = '#ffffff';
  switch (kind) {
    case 'ring': return `<ellipse cx="100" cy="120" rx="58" ry="22" fill="none" stroke="${m}" stroke-width="12"/><path d="M80 98l20-30 20 30z" fill="${g}" stroke="${m}" stroke-width="4"/><circle cx="96" cy="84" r="3" fill="${shine}"/>`;
    case 'earring': return `<circle cx="100" cy="30" r="9" fill="none" stroke="${m}" stroke-width="5"/><line x1="100" y1="39" x2="100" y2="80" stroke="${m}" stroke-width="4"/><path d="M100 80l26 40-26 52-26-52z" fill="${g}" stroke="${m}" stroke-width="5"/><circle cx="92" cy="110" r="4" fill="${shine}"/>`;
    case 'bangle': return `<ellipse cx="100" cy="100" rx="88" ry="34" fill="none" stroke="${m}" stroke-width="14"/><ellipse cx="100" cy="100" rx="88" ry="34" fill="none" stroke="${shine}" stroke-opacity=".35" stroke-width="3"/>`;
    case 'stud': return `<circle cx="100" cy="100" r="22" fill="${g}" stroke="${m}" stroke-width="6"/><circle cx="92" cy="92" r="5" fill="${shine}"/>`;
    default: return `<path d="M10 10 Q100 120 190 10" fill="none" stroke="${m}" stroke-width="4"/><circle cx="100" cy="66" r="6" fill="none" stroke="${m}" stroke-width="4"/><path d="M100 72l24 34-24 44-24-44z" fill="${g}" stroke="${m}" stroke-width="5"/><circle cx="93" cy="98" r="4" fill="${shine}"/>`;
  }
};
const svgFor = (kind, m, g) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">${shape(kind, m, g)}</svg>`;

export default function TryOn({ category, metalHex = '#d9b35c', stoneHex = '#eaf2ff', name = 'piece' }) {
  const kind = kindFor(category);
  const [photo, setPhoto] = useState(null); // data URL
  const [pos, setPos] = useState({ x: 0.5, y: 0.5 }); // centre, as a share of the photo box
  const [size, setSize] = useState(28); // width as % of the photo box
  const [angle, setAngle] = useState(0);
  const [error, setError] = useState('');
  const box = useRef(null);
  const drag = useRef(null);
  const svg = useMemo(() => svgFor(kind, metalHex, stoneHex), [kind, metalHex, stoneHex]);
  const svgUrl = useMemo(() => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, [svg]);

  const load = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!/^image\//.test(f.type)) { setError('Choose a photo (JPG, PNG or WebP)'); return; }
    if (f.size > 15 * 1024 * 1024) { setError('That photo is too big (15 MB max)'); return; }
    setError('');
    const r = new FileReader();
    r.onload = () => { setPhoto(r.result); setPos({ x: 0.5, y: 0.5 }); setSize(28); setAngle(0); };
    r.readAsDataURL(f);
  };

  const onDown = (e) => {
    const rect = box.current.getBoundingClientRect();
    drag.current = { rect, id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e) => {
    if (!drag.current || drag.current.id !== e.pointerId) return;
    const { rect } = drag.current;
    setPos({ x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)), y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)) });
  };
  const onUp = () => { drag.current = null; };
  // arrow keys move it too (keyboard users)
  const onKey = (e) => {
    const step = e.shiftKey ? 0.05 : 0.01;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!d) return;
    e.preventDefault();
    setPos((p) => ({ x: Math.min(1, Math.max(0, p.x + d[0])), y: Math.min(1, Math.max(0, p.y + d[1])) }));
  };

  const save = async () => {
    const [img, jewel] = await Promise.all([photo, svgUrl].map((src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; })));
    const W = img.naturalWidth, H = img.naturalHeight;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, W, H);
    const w = (size / 100) * W;
    ctx.translate(pos.x * W, pos.y * H);
    ctx.rotate((angle * Math.PI) / 180);
    ctx.drawImage(jewel, -w / 2, -w / 2, w, w);
    c.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `try-on-${String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, 'image/png');
  };

  useEffect(() => () => { drag.current = null; }, []);

  const hint = { ring: 'a photo of your hand', earring: 'a side photo of your ear', bangle: 'a photo of your wrist', stud: 'a close photo of your face', pendant: 'a photo showing your neckline' }[kind];

  return (
    <div className="space-y-4">
      <p className="text-sm text-obsidian-300">Add {hint}, then drag the piece into place. The drawing uses the metal colour you chose — it shows how it sits, not the exact design. <b className="text-obsidian-100">Your photo stays on this device.</b></p>
      <div className="flex flex-wrap gap-2">
        <label className="btn-liquid-gold !py-2.5 cursor-pointer"><ImagePlus size={15} /> Choose a photo<input type="file" accept="image/*" className="sr-only" onChange={load} /></label>
        <label className="btn-glass !py-2.5 cursor-pointer sm:hidden"><Camera size={15} /> Take a photo<input type="file" accept="image/*" capture="environment" className="sr-only" onChange={load} /></label>
      </div>
      {error && <p className="text-sm text-ruby-400" role="alert">{error}</p>}

      {photo && (
        <>
          <div ref={box} className="relative w-full overflow-hidden rounded-lg bg-black select-none touch-none">
            <img src={photo} alt="Your photo" className="block w-full h-auto max-h-[60vh] object-contain" draggable={false} />
            <img
              src={svgUrl}
              alt={`${name} placed on your photo — drag to move, or use the arrow keys`}
              role="button"
              tabIndex={0}
              draggable={false}
              onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onKeyDown={onKey}
              className="absolute cursor-move focus-visible:outline-2 focus-visible:outline-gold-400 drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]"
              style={{ left: `${pos.x * 100}%`, top: `${pos.y * 100}%`, width: `${size}%`, transform: `translate(-50%, -50%) rotate(${angle}deg)` }}
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block text-sm text-obsidian-300">Size <span className="tabular-nums text-obsidian-50">{size}%</span>
              <input type="range" min={5} max={90} value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-full accent-[var(--color-accent)] mt-1" />
            </label>
            <label className="block text-sm text-obsidian-300">Angle <span className="tabular-nums text-obsidian-50">{angle}°</span>
              <input type="range" min={-180} max={180} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full accent-[var(--color-accent)] mt-1" />
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={save} className="btn-liquid-gold !py-2.5"><Download size={15} /> Save picture</button>
            <button type="button" onClick={() => { setPos({ x: 0.5, y: 0.5 }); setSize(28); setAngle(0); }} className="btn-glass !py-2.5"><RotateCcw size={15} /> Reset</button>
          </div>
        </>
      )}
    </div>
  );
}
