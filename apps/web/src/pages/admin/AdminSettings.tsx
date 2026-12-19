import { useState, useEffect, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Store, Truck, CreditCard, LayoutGrid, Save, Info, Scale, BarChart3 } from 'lucide-react';
import { FEATURES, FEATURE_KEYS } from '@luxe/shared/features';
import { errorMessage } from '../../lib/api';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import { settingsService } from '../../services/settingsService';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import { inr } from '../../utils/format';

type Section = 'store' | 'shipping' | 'payment' | 'grievance' | 'analytics' | 'features';
type Value = string | number | boolean;
type Settings = Record<Section, Record<string, Value>>;

const TABS: { key: Section; label: string; icon: typeof Store }[] = [
  { key: 'store', label: 'Store', icon: Store },
  { key: 'shipping', label: 'Shipping', icon: Truck },
  { key: 'payment', label: 'Payments', icon: CreditCard },
  { key: 'grievance', label: 'Grievance officer', icon: Scale },
  { key: 'analytics', label: 'Analytics', icon: BarChart3 },
  { key: 'features', label: 'Modules', icon: LayoutGrid },
];

const Field = ({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) => (
  <div>
    <label htmlFor={id} className="block text-xs font-semibold uppercase tracking-[0.24em] text-gold-500 mb-2">{label}</label>
    {children}
    {hint && <p className="text-xs text-obsidian-400 mt-1.5">{hint}</p>}
  </div>
);

const Toggle = ({ id, checked, onChange, title, hint }: { id: string; checked: boolean; onChange: (v: boolean) => void; title: string; hint?: string }) => (
  <label htmlFor={id} className="flex items-start justify-between gap-6 p-5 rounded-2xl border border-obsidian-700/40 cursor-pointer focus-within:ring-2 focus-within:ring-gold-400/60">
    <span>
      <span className="block font-medium text-obsidian-50">{title}</span>
      {hint && <span className="block text-xs text-obsidian-400 mt-1">{hint}</span>}
    </span>
    <input id={id} type="checkbox" role="switch" className="sr-only peer" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    <span aria-hidden="true" className={`relative shrink-0 w-11 h-6 rounded-full transition-colors ${checked ? 'bg-gold-500' : 'bg-obsidian-700'}`}>
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
    </span>
  </label>
);

const AdminSettings = () => {
  const [tab, setTab] = useState<Section>('store');
  const [data, setData] = useState<Settings | null>(null);
  const [saved, setSaved] = useState<Settings | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setError('');
    try {
      const r = await adminService.getSettings();
      setData(r.data);
      setSaved(r.data);
    } catch (e) {
      setError(errorMessage(e, 'Could not load the settings'));
    }
  };
  useEffect(() => { load(); }, []);

  const set = (section: Section, key: string, value: Value) =>
    setData((d) => (d ? { ...d, [section]: { ...d[section], [key]: value } } : d));
  const dirty = data && saved && JSON.stringify(data[tab]) !== JSON.stringify(saved[tab]);

  const save = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!data) return;
    setSaving(true);
    try {
      const r = await adminService.updateSettings(tab, data[tab]);
      setData(r.data);
      setSaved(r.data);
      settingsService.refresh(); // the storefront picks up the change
      toast.success(`${TABS.find((t) => t.key === tab)?.label} settings saved`);
    } catch (err) {
      toast.error(errorMessage(err, 'Could not save the settings'));
    } finally {
      setSaving(false);
    }
  };

  if (error) return <div className="p-6 lg:p-10"><ErrorState title="Couldn't load settings" message={error} onRetry={load} /></div>;
  if (!data) return <div className="flex justify-center items-center min-h-[60vh]"><Loader size="lg" /></div>;

  const s = data.store, sh = data.shipping, p = data.payment, g = data.grievance;
  const text = (v: Value | undefined) => (v == null ? '' : String(v));

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1100px] mx-auto">
      <div className="mb-8">
        <p className="eyebrow mb-3">Configuration</p>
        <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
          Settings
        </h1>
        <p className="text-obsidian-400 mt-2">These settings are live — the store uses them straight away.</p>
      </div>

      <div className="flex gap-2 mb-6 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Settings sections">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key}
            onClick={() => { if (dirty && !window.confirm('You have unsaved changes on this tab. Leave without saving?')) return; setData(saved); setTab(key); }}
            className={`inline-flex items-center gap-2 px-5 py-2.5 text-xs uppercase tracking-[0.2em] font-semibold whitespace-nowrap rounded-full border transition-all ${tab === key ? 'bg-gold-400/15 text-gold-600 border-gold-400/50' : 'text-obsidian-400 border-obsidian-700/40 hover:text-obsidian-100'}`}>
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      <form onSubmit={save} className="glass-panel p-5 sm:p-8 space-y-6">
        {tab === 'store' && (
          <>
            <p className="text-sm text-obsidian-300">Shown on the Contact page and used as the shop name.</p>
            <div className="grid sm:grid-cols-2 gap-5">
              <Field id="st-name" label="Store name *"><input id="st-name" className="input-glass" value={text(s.storeName)} onChange={(e) => set('store', 'storeName', e.target.value)} maxLength={80} /></Field>
              <Field id="st-email" label="Customer care email"><input id="st-email" type="email" autoComplete="off" className="input-glass" value={text(s.email)} onChange={(e) => set('store', 'email', e.target.value)} /></Field>
              <Field id="st-phone" label="Phone"><input id="st-phone" type="tel" className="input-glass" value={text(s.phone)} onChange={(e) => set('store', 'phone', e.target.value)} /></Field>
              <Field id="st-hours" label="Opening hours"><input id="st-hours" className="input-glass" value={text(s.hours)} onChange={(e) => set('store', 'hours', e.target.value)} /></Field>
              <Field id="st-gstin" label="GSTIN (for tax invoices)"><input id="st-gstin" className="input-glass uppercase" value={text(s.gstin)} onChange={(e) => set('store', 'gstin', e.target.value)} maxLength={15} placeholder="27ABCDE1234F1Z5" /></Field>
              <Field id="st-state" label="Registered state"><input id="st-state" className="input-glass" value={text(s.state)} onChange={(e) => set('store', 'state', e.target.value)} maxLength={60} placeholder="Maharashtra" /></Field>
              <div className="sm:col-span-2"><Field id="st-address" label="Store address"><textarea id="st-address" rows={2} className="input-glass resize-y" value={text(s.address)} onChange={(e) => set('store', 'address', e.target.value)} /></Field></div>
            </div>
            <p className="flex gap-2 text-xs text-obsidian-400"><Info size={14} className="shrink-0 text-gold-500" />GST and metal rates are set in the <Link to="/admin/pricing" className="text-gold-500 underline">Pricing Master</Link>; prices are always in Indian rupees.</p>
          </>
        )}

        {tab === 'shipping' && (
          <>
            <div className="grid sm:grid-cols-2 gap-5">
              <Field id="sh-free" label="Free shipping above (₹)" hint="Cart value before GST. Use 0 to make every order free.">
                <input id="sh-free" type="number" min="0" step="1" inputMode="numeric" className="input-glass tabular-nums" value={text(sh.freeShippingThreshold)} onChange={(e) => set('shipping', 'freeShippingThreshold', e.target.value)} />
              </Field>
              <Field id="sh-fee" label="Shipping fee (₹)" hint="Charged when the cart is below the free-shipping value.">
                <input id="sh-fee" type="number" min="0" step="1" inputMode="numeric" className="input-glass tabular-nums" value={text(sh.standardFee)} onChange={(e) => set('shipping', 'standardFee', e.target.value)} />
              </Field>
              <Field id="sh-min" label="Fastest delivery (days)">
                <input id="sh-min" type="number" min="1" max="60" className="input-glass tabular-nums" value={text(sh.deliveryDaysMin)} onChange={(e) => set('shipping', 'deliveryDaysMin', e.target.value)} />
              </Field>
              <Field id="sh-max" label="Slowest delivery (days)" hint="Used for the expected delivery date on new orders.">
                <input id="sh-max" type="number" min="1" max="60" className="input-glass tabular-nums" value={text(sh.deliveryDaysMax)} onChange={(e) => set('shipping', 'deliveryDaysMax', e.target.value)} />
              </Field>
            </div>
            <p className="text-sm text-obsidian-300 glass-card p-4">
              Customers see: “Free shipping over {inr(Number(sh.freeShippingThreshold) || 0)}”, a fee of {inr(Number(sh.standardFee) || 0)} below that, and delivery in {sh.deliveryDaysMin}–{sh.deliveryDaysMax} days.
            </p>
          </>
        )}

        {tab === 'payment' && (
          <>
            <Toggle id="pay-online" checked={!!p.razorpayEnabled} onChange={(v) => set('payment', 'razorpayEnabled', v)}
              title="Online payment (Razorpay)" hint="Cards, UPI, net banking and wallets." />
            <Toggle id="pay-cod" checked={!!p.codEnabled} onChange={(v) => set('payment', 'codEnabled', v)}
              title="Cash on delivery" hint="The customer pays the courier when the parcel arrives." />
            {p.codEnabled && (
              <Field id="pay-codmax" label="Cash on delivery up to (₹)" hint="Bigger orders must be paid online. At most ₹1,99,999: the law doesn't allow cash of ₹2 lakh or more.">
                <input id="pay-codmax" type="number" min="1" max="199999" step="1" className="input-glass tabular-nums sm:max-w-xs" value={text(p.codMaxOrder)} onChange={(e) => set('payment', 'codMaxOrder', e.target.value)} />
              </Field>
            )}
            {!p.razorpayEnabled && !p.codEnabled && <p className="text-sm text-ruby-400" role="alert">Keep at least one way to pay switched on.</p>}
          </>
        )}

        {tab === 'grievance' && (
          <>
            <p className="text-sm text-obsidian-300">Shown in the footer and on the Grievance officer page, as the Consumer Protection (E-Commerce) Rules 2020 require. Complaints must be acknowledged within 48 hours and resolved within one month.</p>
            <div className="grid sm:grid-cols-2 gap-5">
              <Field id="gr-name" label="Officer name *"><input id="gr-name" className="input-glass" value={text(g.name)} onChange={(e) => set('grievance', 'name', e.target.value)} maxLength={80} /></Field>
              <Field id="gr-desig" label="Designation"><input id="gr-desig" className="input-glass" value={text(g.designation)} onChange={(e) => set('grievance', 'designation', e.target.value)} maxLength={80} placeholder="Grievance Officer" /></Field>
              <Field id="gr-email" label="Email *"><input id="gr-email" type="email" autoComplete="off" className="input-glass" value={text(g.email)} onChange={(e) => set('grievance', 'email', e.target.value)} maxLength={120} /></Field>
              <Field id="gr-phone" label="Phone"><input id="gr-phone" type="tel" className="input-glass" value={text(g.phone)} onChange={(e) => set('grievance', 'phone', e.target.value)} maxLength={40} /></Field>
              <Field id="gr-hours" label="Hours"><input id="gr-hours" className="input-glass" value={text(g.hours)} onChange={(e) => set('grievance', 'hours', e.target.value)} maxLength={80} /></Field>
              <div className="sm:col-span-2"><Field id="gr-address" label="Address"><textarea id="gr-address" rows={2} className="input-glass resize-y" value={text(g.address)} onChange={(e) => set('grievance', 'address', e.target.value)} maxLength={200} /></Field></div>
            </div>
          </>
        )}

        {tab === 'analytics' && (
          <>
            <p className="text-sm text-obsidian-300">Google Tag Manager runs your analytics and marketing tags (Google Analytics, Meta Pixel and others are set up inside Tag Manager). It loads only for shoppers who allow analytics or marketing cookies in the cookie banner, and Google Consent Mode tells each tag what the shopper agreed to.</p>
            <div className="max-w-md">
              <Field id="an-gtm" label="Tag Manager container ID" hint="Looks like GTM-XXXXXXX. Leave empty to load no tags at all.">
                <input id="an-gtm" className="input-glass font-mono uppercase" value={text(data.analytics?.gtmId)} onChange={(e) => set('analytics', 'gtmId', e.target.value.trim())} maxLength={20} placeholder="GTM-XXXXXXX" autoComplete="off" spellCheck={false} />
              </Field>
            </div>
          </>
        )}

        {tab === 'features' && (
          <>
            <p className="text-sm text-obsidian-400">Optional modules start switched off. Turning one on shows it on the storefront straight away.</p>
            {FEATURE_KEYS.map((k) => (
              <Toggle key={k} id={`feature-${k}`} checked={!!data.features?.[k]} onChange={(v) => set('features', k, v)}
                title={FEATURES[k].label} hint={FEATURES[k].hint} />
            ))}
          </>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-6 border-t border-obsidian-700/30">
          <button type="submit" disabled={saving || !dirty} className="btn-liquid-gold disabled:opacity-50">
            <Save size={16} /> {saving ? 'Saving…' : 'Save changes'}
          </button>
          {dirty && <button type="button" onClick={() => setData(saved)} className="btn-glass">Discard</button>}
          {!dirty && <span className="text-xs text-obsidian-400">All changes saved</span>}
        </div>
      </form>
    </div>
  );
};

export default AdminSettings;
