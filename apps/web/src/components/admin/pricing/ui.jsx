// Small building blocks shared by the Master Panel, product form and set form.
import { useEffect, useId, useRef, useState } from 'react';
import { Check as Tick, ChevronDown, Plus, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { FIXED, NAMED, renameInMaster } from '@luxe/shared/pricing/masterChanges';

// ---------- immutable path helpers ----------
export const getIn = (o, path) => path.reduce((x, k) => (x == null ? undefined : x[k]), o);
export function setIn(o, path, v) {
  if (!path.length) return v;
  const [k, ...rest] = path;
  const base = Array.isArray(o) ? [...o] : { ...(o || {}) };
  base[k] = setIn(o == null ? undefined : o[k], rest, v);
  return base;
}
export const num = (v) => {
  const n = parseFloat(String(v ?? '').replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
};
export const uid = (p = 'x') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// ---------- layout ----------
export const Card = ({ title, hint, right, children, className = '' }) => (
  <section className={`glass-panel p-5 lg:p-6 mb-5 ${className}`}>
    {(title || right) && (
      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
        <div>
          {title && <h2 className="font-serif text-xl text-obsidian-50">{title}</h2>}
          {hint && <p className="text-sm text-obsidian-400 mt-1">{hint}</p>}
        </div>
        {right && <div className="flex flex-wrap gap-2 items-center">{right}</div>}
      </div>
    )}
    {children}
  </section>
);

// One folded group of fields inside an editor: a title and, while closed, what is in it.
export function Fold({ title, summary, open, onToggle, children }) {
  return (
    <div className="mt-4 rounded-xl border border-white/10">
      <button type="button" aria-expanded={open} onClick={onToggle} className="w-full min-h-[48px] px-4 py-2 flex items-center justify-between gap-3 text-left">
        <span className="text-sm"><b className="text-obsidian-100">{title}</b> <span className="text-obsidian-400 sm:ml-2">{summary}</span></span>
        <ChevronDown size={16} className={`shrink-0 text-obsidian-400 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && <div className="px-4 pb-4">{children}</div>}
    </div>
  );
}

export const Grid = ({ children, cols = 'md:grid-cols-3' }) => <div className={`grid grid-cols-1 sm:grid-cols-2 ${cols} gap-4 mt-3`}>{children}</div>;

export const Field = ({ label, hint, error, children }) => (
  <label className="flex flex-col gap-1.5 min-w-0">
    <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400/80">{label}</span>
    {children}
    {hint && !error && <span className="text-xs text-obsidian-500">{hint}</span>}
    {error && <span className="text-xs text-ruby-400 font-medium break-words">{error}</span>}
  </label>
);

export const Tag = ({ children, tone = 'muted' }) => {
  const t = {
    muted: 'bg-white/5 text-obsidian-300 border-white/10',
    ok: 'bg-jade-500/10 text-jade-400 border-jade-500/30',
    warn: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    bad: 'bg-ruby-500/10 text-ruby-400 border-ruby-500/30',
    gold: 'bg-gold-400/10 text-gold-400 border-gold-400/30',
  }[tone];
  return <span className={`inline-flex items-center text-xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border whitespace-nowrap ${t}`}>{children}</span>;
};

export const Note = ({ tone = 'info', children }) => {
  const t = {
    info: 'bg-jade-500/10 border-jade-500/30 text-jade-300',
    warn: 'bg-amber-500/10 border-amber-500/30 text-amber-300',
    bad: 'bg-ruby-500/10 border-ruby-500/30 text-ruby-300',
  }[tone];
  return <div className={`mt-3 p-3 rounded-xl border text-sm break-words ${t}`}>{children}</div>;
};

// ---------- inputs ----------
export const TextIn = ({ value, onChange, className = '', ...rest }) => (
  <input className={`input-glass ${className}`} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest} />
);

// Number input that keeps what the user types ("1." / "") and reports a number or ''
// Weights, rates, costs and percentages here are never negative, so "-5" is stored as 0
// unless a field opts in with allowNegative.
export function NumIn({ value, onChange, className = '', allowBlank = true, allowNegative = false, ...rest }) {
  const [txt, setTxt] = useState(null);
  const shown = txt ?? (value === '' || value === null || value === undefined ? '' : String(value));
  return (
    <input
      className={`input-glass ${className}`}
      inputMode="decimal"
      value={shown}
      onChange={(e) => setTxt(e.target.value)}
      onBlur={() => {
        if (txt === null) return;
        const t = txt.trim();
        const n = num(t);
        if (!allowNegative && n < 0) toast.error('This value can’t be negative — set to 0');
        onChange(t === '' && allowBlank ? '' : allowNegative ? n : Math.max(0, n));
        setTxt(null);
      }}
      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
      {...rest}
    />
  );
}

// The name of a master item that products refer to by name (shape, setting style, level, extra work, lab).
// It changes when the field is left, everywhere the master uses it; saving carries it to the products.
export function NameIn({ M, set, kind, index, className = '' }) {
  const [txt, setTxt] = useState(null);
  const name = getIn(M, NAMED[kind].path)[index].name;
  if (FIXED[kind] === name) return <b className="text-obsidian-100">{name}</b>;
  const done = () => {
    if (txt === null) return;
    const r = renameInMaster(M, kind, index, txt);
    if (r.error) toast.error(r.error);
    else if (r.M !== M) set([], r.M);
    setTxt(null);
  };
  return <input className={`input-glass ${className}`} aria-label={`Name of ${name}`} value={txt ?? name} onChange={(e) => setTxt(e.target.value)} onBlur={done} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} />;
}
/** A name not used in the list yet: "New lab", then "New lab 2". */
export const freshName = (list, base) => {
  let name = base;
  for (let n = 2; list.some((x) => x.name.toLowerCase() === name.toLowerCase()); n++) name = `${base} ${n}`;
  return name;
};
/** The usual item of a list, also after it was renamed or deleted. */
export const usual = (list, name) => (list.find((x) => x.name === name || x.was === name) || list[0])?.name || '';

export const SelectAll = ({ label, note, total, count, onChange }) => (
  <div className="flex flex-wrap items-center justify-between gap-x-3">
    <label className="inline-flex items-center gap-2 min-h-[40px] text-sm text-obsidian-200 cursor-pointer">
      <input type="checkbox" className="w-4 h-4 accent-gold-600" checked={total > 0 && count === total} ref={(el) => { if (el) el.indeterminate = count > 0 && count < total; }} onChange={() => onChange(count !== total)} /> {label}
    </label>
    {note && <span className="text-xs text-obsidian-400">{note}</span>}
  </div>
);

export const Sel = ({ value, onChange, options, className = '', ...rest }) => (
  <select className={`input-glass cursor-pointer ${className}`} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest}>
    {options.map((o) => {
      const [v, l] = Array.isArray(o) ? o : [o, o];
      return <option key={String(v)} value={v} className="bg-obsidian-800 text-obsidian-50">{l}</option>;
    })}
  </select>
);

export const Check = ({ checked, onChange, label }) => (
  <label className="inline-flex items-center gap-2 text-sm text-obsidian-200 cursor-pointer min-h-[40px]">
    <input type="checkbox" className="w-4 h-4 accent-gold-600" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
    {label}
  </label>
);

// Rarely needed fields, folded away. Open from the start when something in it is filled in.
export function Advanced({ title = 'Advanced', hint, filled, children }) {
  const [open] = useState(!!filled); // clearing a field later must not fold it under the user's hands
  return (
    <details open={open} className="glass-panel p-5 lg:p-6 mb-5 group">
      <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
        <span>
          <span className="block text-base font-semibold text-obsidian-50">{title}</span>
          {hint && <span className="block text-sm text-obsidian-400 mt-1">{hint}</span>}
        </span>
        <ChevronDown size={18} className="shrink-0 mt-1 text-obsidian-400 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="mt-4">{children}</div>
    </details>
  );
}

// A form's choices plus what this product already has, so a value deleted from the list can still be seen and taken off
export const withPicked = (list, picked) => [...new Set([...(list || []), ...(picked || [])])];

export function Chips({ all, on = [], onChange, render }) {
  const toggle = (v) => onChange(on.includes(v) ? on.filter((x) => x !== v) : [...on, v]);
  return (
    <div className="flex flex-wrap gap-2 mt-2">
      {all.map((o) => {
        const [v, l] = Array.isArray(o) ? o : [o, o];
        const a = on.includes(v);
        return (
          <button type="button" key={String(v)} aria-pressed={a} onClick={() => toggle(v)}
            className={`min-h-[34px] px-3 rounded-full border text-xs font-medium transition ${a ? 'bg-gold-400/15 border-gold-400/60 text-gold-300' : 'border-white/10 text-obsidian-300 hover:border-white/25'}`}>
            {render ? render(v, l) : l}
          </button>
        );
      })}
    </div>
  );
}

export function ListEditor({ items = [], onChange, placeholder = 'Add a value' }) {
  const [v, setV] = useState('');
  const add = () => {
    const t = v.trim(); if (!t) return;
    if (!items.some((x) => x.toLowerCase() === t.toLowerCase())) onChange([...items, t]);
    setV('');
  };
  return (
    <div>
      <div className="flex flex-wrap gap-2 mt-2">
        {items.length ? items.map((x, i) => (
          <span key={x + i} className="inline-flex items-center gap-1 min-h-[30px] pl-3 pr-1 rounded-full border border-white/10 text-xs text-obsidian-200">
            {x}
            <button type="button" aria-label={`Remove ${x}`} onClick={() => onChange(items.filter((_, j) => j !== i))} className="p-1 text-obsidian-500 hover:text-ruby-400"><X size={12} /></button>
          </span>
        )) : <span className="text-xs text-obsidian-500">None yet</span>}
      </div>
      <div className="flex gap-2 mt-2 max-w-md">
        <input className="input-glass flex-1" value={v} placeholder={placeholder} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} />
        <button type="button" className="btn-glass !px-4" onClick={add}>Add</button>
      </div>
    </div>
  );
}

export const AddBtn = ({ onClick, children }) => (
  <button type="button" onClick={onClick} className="btn-glass !px-4 !py-2 text-xs mt-3"><Plus size={13} /> {children}</button>
);
// Asks first (one stray click shouldn't drop a row); the change still needs Save to stick.
export const DelBtn = ({ onClick, label = 'Remove', confirm = true }) => (
  <button type="button" onClick={(e) => { if (!confirm || window.confirm(`${label} this row? (It's only removed for good when you save.)`)) onClick(e); }} aria-label={label} className="p-2 rounded-lg text-obsidian-500 hover:text-ruby-400 hover:bg-ruby-500/10"><Trash2 size={14} /></button>
);

export const Table = ({ head, children }) => (
  <div className="overflow-x-auto rounded-xl border border-white/10 mt-3">
    <table className="w-full text-sm">
      <thead>
        <tr className="bg-white/[0.03]">
          {head.map((h, i) => (
            <th key={i} className={`px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-obsidian-400 whitespace-nowrap ${h?.r ? 'text-right' : ''}`}>{h?.t ?? h}</th>
          ))}
        </tr>
      </thead>
      <tbody className="lg:[&_.input-glass]:min-h-[38px] lg:[&_.input-glass]:py-1.5 [&_td]:px-3 [&_td]:py-1.5 [&_td]:border-t [&_td]:border-white/5 [&_td]:align-middle">{children}</tbody>
    </table>
  </div>
);

// ---- tag fields: a list shown as small tags in one slim box, like a multi-select ----
export const tag = (on) => `inline-flex items-center gap-1 h-6 px-1.5 rounded border text-[13px] leading-none tabular-nums whitespace-nowrap transition ${on ? 'border-gold-400 bg-gold-400/15 text-obsidian-50' : 'border-transparent bg-white/8 text-obsidian-100 hover:bg-white/10'}`;
/** The slim box a list lives in; its add box sits inside, with no border of its own. */
export const FIELD = 'flex flex-wrap items-center gap-1 w-full min-w-0 min-h-[34px] px-1.5 py-1 rounded-md border border-white/10 focus-within:border-gold-400/60';
export const INNER = 'h-6 px-1 bg-transparent border-0 outline-none focus:ring-0 text-sm text-obsidian-100 placeholder:text-obsidian-500';
export const MARK = 'text-[10px] font-semibold uppercase tracking-wide text-gold-500';

/** A box at the end of a row: type and press Enter to add. */
export function AddBox({ placeholder, onAdd, className = 'flex-1 min-w-[7rem]', inputMode }) {
  const [v, setV] = useState('');
  const [refused, setRefused] = useState(''); // said once already: leaving the box does not say it again
  const add = () => { const t = v.trim(); if (!t || t === refused) return; if (onAdd(t) === false) setRefused(t); else setV(''); };
  return (
    <input className={`${INNER} ${className}`} value={v} placeholder={placeholder} aria-label={placeholder} inputMode={inputMode}
      onChange={(e) => { setV(e.target.value); setRefused(''); }}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }}
      onBlur={add} />
  );
}

/**
 * A select box that takes several values: closed it shows what is picked, open it lists every
 * value with a tick just below (inside the card, so nothing is cut off). Closes on a click outside or Escape.
 */
export function MultiSelect({ all, on = [], onChange, placeholder = 'Choose', label }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null), id = useId();
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', away); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  const opts = all.map((o) => (Array.isArray(o) ? o : [o, o]));
  const picked = opts.filter(([v]) => on.includes(v)).map(([, l]) => l);
  const toggle = (v) => onChange(on.includes(v) ? on.filter((x) => x !== v) : [...on, v]);
  return (
    <div ref={box} className="relative">
      <button type="button" aria-haspopup="listbox" aria-expanded={open} aria-controls={id} aria-label={label ? `${label}: ${picked.join(', ') || 'none'}` : undefined} onClick={() => setOpen((x) => !x)}
        className="input-glass w-full flex items-center gap-2 text-left cursor-pointer">
        <span className={`flex-1 min-w-0 truncate ${picked.length ? 'text-obsidian-100' : 'text-obsidian-500'}`}>{picked.length ? picked.join(', ') : placeholder}</span>
        {picked.length > 1 && <span className="shrink-0 text-[11px] font-semibold text-gold-500 tabular-nums">{picked.length}</span>}
        <ChevronDown size={16} className={`shrink-0 text-obsidian-400 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div id={id} role="listbox" aria-multiselectable="true" className="mt-1 p-1 max-h-64 overflow-auto rounded-md border border-white/10">
          {!opts.length && <p className="px-3 py-2 text-sm text-obsidian-400">Nothing to pick yet</p>}
          {opts.map(([v, l]) => {
            const a = on.includes(v);
            return (
              <button key={String(v)} type="button" role="option" aria-selected={a} onClick={() => toggle(v)}
                className={`w-full flex items-center gap-2 px-3 min-h-[36px] rounded text-sm text-left transition hover:bg-white/8 ${a ? 'text-obsidian-50' : 'text-obsidian-300'}`}>
                <span className={`w-4 h-4 shrink-0 rounded-sm border flex items-center justify-center ${a ? 'bg-gold-600 border-gold-600 text-white' : 'border-white/30'}`}>{a && <Tick size={12} strokeWidth={3} />}</span>
                {l}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
