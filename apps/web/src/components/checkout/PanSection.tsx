// PAN for orders above ₹2,00,000 (Income Tax Rule 114B), or a Form 60 declaration for a buyer
// with no PAN. Never kept in the browser: it goes only with the order, where it is encrypted.
import { FileBadge } from 'lucide-react';
import { PAN_REQUIRED_ABOVE } from '@luxe/shared/pan';
import { inr } from '../../utils/format';

export interface PanValue { number: string; name: string; form60: boolean }
export const EMPTY_PAN: PanValue = { number: '', name: '', form60: false };

interface Props {
  value: PanValue;
  onChange: (v: PanValue) => void;
  errors: Partial<Record<'number' | 'name', string>>;
  disabled?: boolean;
}

export default function PanSection({ value, onChange, errors, disabled }: Props) {
  const set = (patch: Partial<PanValue>) => onChange({ ...value, ...patch });
  return (
    <section className="glass-panel p-5 md:p-6" aria-labelledby="pan-heading" data-testid="pan-section">
      <div className="flex items-center gap-2.5 mb-2">
        <FileBadge size={18} className="text-gold-400" aria-hidden="true" />
        <h2 id="pan-heading" className="font-serif text-xl text-obsidian-50">PAN details</h2>
      </div>
      <p className="text-sm text-obsidian-300 mb-5">
        Indian tax rules ask for the buyer's PAN on jewellery purchases above {inr(PAN_REQUIRED_ABOVE)}. It is stored encrypted and used only for tax records.
      </p>
      {!value.form60 && (
        <div className="grid sm:grid-cols-2 gap-4 mb-4">
          <div>
            <label htmlFor="pan-number" className="block text-xs font-semibold uppercase tracking-[0.2em] text-gold-400/80 mb-2">PAN</label>
            <input id="pan-number" className="input-glass font-mono uppercase tracking-widest" maxLength={10} autoComplete="off" spellCheck={false}
              value={value.number} disabled={disabled} placeholder="ABCDE1234F"
              aria-invalid={!!errors.number} aria-describedby={errors.number ? 'pan-number-err' : undefined}
              onChange={(e) => set({ number: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })} />
            {errors.number && <p id="pan-number-err" className="text-sm text-ruby-400 mt-1">{errors.number}</p>}
          </div>
          <div>
            <label htmlFor="pan-name" className="block text-xs font-semibold uppercase tracking-[0.2em] text-gold-400/80 mb-2">Name on the PAN card</label>
            <input id="pan-name" className="input-glass" maxLength={100} autoComplete="name"
              value={value.name} disabled={disabled}
              aria-invalid={!!errors.name} aria-describedby={errors.name ? 'pan-name-err' : undefined}
              onChange={(e) => set({ name: e.target.value })} />
            {errors.name && <p id="pan-name-err" className="text-sm text-ruby-400 mt-1">{errors.name}</p>}
          </div>
        </div>
      )}
      <label className="flex items-start gap-3 cursor-pointer text-sm text-obsidian-200">
        <input type="checkbox" className="mt-0.5 w-5 h-5 accent-[var(--color-accent)]" checked={value.form60} disabled={disabled}
          onChange={(e) => set({ form60: e.target.checked })} />
        <span>I don't have a PAN. I'll give a signed Form 60 declaration; the store will contact me for it before dispatch.</span>
      </label>
    </section>
  );
}
