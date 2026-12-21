import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Save, Copy, ArrowLeft, ArrowRight, Eye } from 'lucide-react';
import Loader from '../../../components/common/Loader';
import { useUnsavedGuard } from '../../../hooks/useUnsavedGuard';
import ErrorState from '../../../components/common/ErrorState';
import api from '../../../lib/api';
import { adminService } from '../../../services/adminService';
import pricingEngineService, { inr } from '../../../services/pricingEngineService';
import { setIn, Note, Tag } from '../../../components/admin/pricing/ui';
import { StepBasics, StepMetals, StepSizeWeight, StepPricing, StepMedia, catOf, chartOf } from '../../../components/admin/pricing/product/ProductSteps';
import { StepStones } from '../../../components/admin/pricing/product/StoneStep';
import { galleryProblem } from '@luxe/shared/images';
import { MADE_TO_ORDER_STOCK, readyPieces } from '@luxe/shared/catalogue';

const STEPS = ['Basics', 'Metal & colour', 'Size & weight', 'Gemstones', 'Variants & pricing', 'Media & publish'];
// which step an engine error belongs to
const stepOfError = (e) => (/metal|purity|colour|rate|making rule/i.test(e) ? 2 : /size|weight/i.test(e) ? 3 : /stone/i.test(e) ? 4 : 5);

function newSpec(M, catId) {
  const c = catOf(M, catId), ch = chartOf(M, c);
  return {
    sell: { mode: 'mto', makeDays: 7 },
    cat: c.id, code: '', complexity: 'Standard', occasions: [], gender: [],
    metals: {}, wt: {}, sizes: ch ? ch.sizes.map((s) => String(s.l)) : [], baseSize: ch ? ch.base : '', overrides: {},
    stones: { has: false, groups: [], offer: {}, natural: { on: false, list: [] } },
    variants: {}, makingRule: '', makingMode: '', makingOv: '', wastOv: '', gstOv: '', lab: '', extras: [],
  };
}

// How a saved product is sold, checked against Inventory: pieces counted there are never hidden by the form.
function sellOf(spec, stock) {
  const rows = Object.values(stock), makeDays = spec.sell?.makeDays ?? '';
  const counted = rows.some((r) => r.stockQuantity < MADE_TO_ORDER_STOCK);
  const pieces = rows.some((r) => readyPieces(r) > 0);
  const made = rows.some((r) => r.madeToOrder || r.stockQuantity >= MADE_TO_ORDER_STOCK);
  const saved = spec.sell?.mode;
  const mode = saved ? (saved === 'mto' && pieces ? 'both' : saved) : !counted ? 'mto' : made ? 'both' : 'ready';
  return { mode, makeDays };
}
// Old forms kept a HUID per piece; the form now keeps them as one line per variant.
function tidyVariants(variants = {}) {
  return Object.fromEntries(Object.entries(variants).map(([key, v]) => {
    const { stock: _s, pieces, ...rest } = v || {};
    const huid = rest.huid || (pieces || []).filter((p) => p.status === 'in' && p.huid).map((p) => p.huid).join(', ');
    return [key, huid ? { ...rest, huid } : rest];
  }));
}
const openSpec = (spec, stock) => ({ ...spec, sell: sellOf(spec, stock), variants: tidyVariants(spec.variants) });

// A new product starting from an existing one. What belongs to that one piece is left behind:
// its code, pieces in stock and one-of-a-kind certified stones.
function copySpec(spec) {
  const variants = Object.fromEntries(Object.entries(spec.variants || {}).filter(([, v]) => v?.off).map(([key]) => [key, { off: true }]));
  return { ...spec, code: '', variants, stones: { ...(spec.stones || {}), natural: { on: false, list: [] } } };
}

export default function ProductEditorPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const from = id ? null : params.get('from'); // product being duplicated
  const [copiedName, setCopiedName] = useState('');
  const navigate = useNavigate();
  const [M, setM] = useState(null);
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState([]);
  const [form, setForm] = useState({ name: '', categoryId: '', shortDescription: '', description: '', collectionIds: [], images: [], isActive: false, isFeatured: false, isBestSeller: false, isNewArrival: false });
  const [spec, setSpecState] = useState(null);
  const [stock, setStock] = useState({}); // Inventory when the form was opened, by variant key
  const [ready, setReadyState] = useState({}); // ready pieces typed since then
  const [legacy, setLegacy] = useState(false);
  const [step, setStepRaw] = useState(1);
  const [seen, setSeen] = useState([]); // steps the admin has moved on from
  const [tried, setTried] = useState(false); // save was pressed
  const setStep = (n) => { setSeen((s) => (s.includes(step) ? s : [...s, step])); setStepRaw(n); };
  const [preview, setPreview] = useState(null);
  const [calc, setCalc] = useState({ v: '', col: '', sz: '', opt: '', disc: '' });
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const reqId = useRef(0);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);

  // ---------- load ----------
  useEffect(() => {
    (async () => {
      setLoadError('');
      setCopiedName('');
      try {
        const [m, cats, cols] = await Promise.all([pricingEngineService.getMaster(), adminService.getCategories(), adminService.getCollections()]);
        const master = m.data.data;
        setM(master);
        setCategories(cats.data?.categories || cats.data || []);
        setCollections(cols.data?.collections || cols.data || []);
        if (id || from) {
          const r = await api.get(`/admin/products/${id || from}`);
          const p = r.data.data;
          setForm({
            name: p.name || '', categoryId: p.categoryId || '', shortDescription: p.shortDescription || '', description: p.description || '',
            collectionIds: (p.collections || []).map((x) => x.collectionId || x.collection?.id).filter(Boolean),
            images: (p.images || []).map((x) => ({ url: x.url, publicId: x.publicId, altText: x.altText || '', isPrimary: x.isPrimary })),
            isActive: !!p.isActive, isFeatured: !!p.isFeatured, isBestSeller: !!p.isBestSeller, isNewArrival: !!p.isNewArrival, slug: p.slug,
            ...(from ? { name: `${p.name} (copy)`, isActive: false, isFeatured: false, isBestSeller: false, isNewArrival: false, slug: undefined } : {}),
          });
          if (from) { setCopiedName(p.name); setStepRaw(1); setSeen([]); setTried(false); setCalc({ v: '', col: '', sz: '', opt: '', disc: '' }); setDirty(true); }
          if (p.pricingSpec) {
            const now = p.formStock || {}, opened = openSpec(p.pricingSpec, now);
            setStock(from ? {} : now);
            setReadyState({});
            setSpecState(from ? copySpec(opened) : opened);
          }
          else { setLegacy(true); setSpecState(newSpec(master, 'ring')); }
        } else setSpecState(newSpec(master, 'ring'));
      } catch (e) {
        setLoadError(e.response?.data?.message || 'Could not load the product form');
      }
    })();
  }, [id, from, attempt]);

  // ---------- spec editing with side-effects ----------
  const setSpec = useCallback((path, v) => {
    setDirty(true);
    setSpecState((s) => {
      let n = setIn(s, path, v);
      if (path[0] === 'cat' && M) {
        const c = catOf(M, v), ch = chartOf(M, c), all = ch ? ch.sizes.map((x) => String(x.l)) : [];
        const kept = (n.sizes || []).filter((x) => all.includes(x));
        n = { ...n, sizes: kept.length ? kept : all, baseSize: ch ? (kept.includes(String(n.baseSize)) ? n.baseSize : ch.base) : '' };
      }
      return n;
    });
  }, [M]);
  const setFormD = useCallback((f) => { setDirty(true); setForm(f); }, []);

  // ---------- ready pieces ----------
  const readyOf = (key) => ready[key] ?? (stock[key] ? readyPieces(stock[key]) : 0);
  const setReady = (key, v) => { if (/^\d{0,4}$/.test(v)) { setDirty(true); setReadyState((r) => ({ ...r, [key]: v })); } };
  const readyTotal = (preview?.variants || []).filter((v) => !v.off).reduce((a, v) => a + (Number(readyOf(v.key)) || 0), 0);
  // sent as a change, so a piece sold while the form was open stays sold
  const readyChanges = () => Object.fromEntries(Object.entries(ready)
    .map(([key, v]) => [key, Math.min(MADE_TO_ORDER_STOCK - 1, Number(v) || 0) - (stock[key] ? readyPieces(stock[key]) : 0)]).filter(([, d]) => d));

  // ---------- live preview (server) ----------
  useEffect(() => {
    if (!spec || !M) return undefined;
    const my = ++reqId.current;
    const t = setTimeout(async () => {
      try {
        const sel = { v: calc.v, col: calc.col, sz: calc.sz, opt: calc.opt };
        const r = await pricingEngineService.preview({ kind: 'product', spec, selection: sel, discount: Number(calc.disc) ? { type: 'pct', value: Number(calc.disc) } : null });
        if (my === reqId.current) setPreview(r.data);
      } catch (e) { if (my === reqId.current) setPreview(null); }
    }, 350);
    return () => clearTimeout(t);
  }, [spec, calc, M]);

  // warn on tab close AND on in-app links (sidebar etc.) while there are unsaved edits
  useUnsavedGuard(dirty);

  // ---------- save ----------
  const save = async () => {
    setTried(true);
    if (!form.name.trim()) { setStep(1); return toast.error('Add a product name'); }
    if (!form.categoryId) { setStep(1); return toast.error('Choose a store category'); }
    const imageProblem = galleryProblem(form.images);
    if (imageProblem) { setStep(6); return toast.error(imageProblem); }
    setSaving(true);
    try {
      const body = { ...form, pricingSpec: spec, readyChanges: readyChanges() };
      const r = id ? await api.put(`/admin/products/${id}/spec`, body) : await api.post('/admin/products/spec', body);
      const warn = r.data.meta?.warnings || [];
      if (warn.length) toast(warn[0], { icon: '⚠️' }); else toast.success('Product saved');
      setDirty(false);
      setLegacy(false);
      setForm((f) => ({ ...f, isActive: r.data.data.isActive, slug: r.data.data.slug }));
      setStock(r.data.data.formStock || {});
      setReadyState({});
      setSpecState(r.data.data.pricingSpec);
      if (!id) navigate(`/admin/products/${r.data.data.id}/edit`, { replace: true });
    } catch (e) {
      toast.error(e.response?.data?.message || 'Not saved');
    }
    setSaving(false);
  };

  if (loadError) return <div className="p-6 lg:p-10"><ErrorState title="Couldn't open the product editor" message={loadError} onRetry={() => setAttempt((a) => a + 1)} /></div>;
  if (!M || !spec) return <div className="p-10"><Loader size="lg" /></div>;

  const allErrors = preview?.errors || [];
  const showStep = (n) => tried || seen.includes(n);
  const errors = allErrors.filter((e) => showStep(stepOfError(e)));
  const errCount = {};
  for (const e of allErrors) errCount[stepOfError(e)] = (errCount[stepOfError(e)] || 0) + 1;
  if (!form.name.trim() || !form.categoryId) errCount[1] = (errCount[1] || 0) + (!form.name.trim() ? 1 : 0) + (!form.categoryId ? 1 : 0);
  const pvCount = (preview?.variants || []).filter((v) => !v.off).length;
  const floor = preview?.price?.floorPct || 0;
  const priced = (preview?.variants || []).filter((v) => !v.off && !v.missing);
  const thin = priced.filter((v) => v.marginPct < floor);
  const stoneCount = (preview?.options?.stones || []).length;
  const props = { show: showStep(step), M, spec, setSpec, preview, errors, form, setForm: setFormD, categories, collections, calc, setCalc, readyOf, setReady, readyTotal, setStep };

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
        <div>
          <p className="eyebrow mb-3">Products / {id ? 'Edit' : 'New'}</p>
          <h1 className="font-serif text-3xl lg:text-4xl font-bold text-obsidian-50">{form.name || 'New product'}</h1>
        </div>
        <div className="flex flex-wrap gap-3 items-center">
          {dirty && <Tag tone="warn">Unsaved changes</Tag>}
          <button type="button" className="btn-glass !px-5 !py-3" onClick={() => (!dirty || window.confirm('Discard unsaved changes?')) && navigate('/admin/products')}>Close</button>
          {id && <button type="button" className="btn-glass !px-5 !py-3" onClick={() => (!dirty || window.confirm('Discard unsaved changes? The copy is made from the last saved version.')) && navigate(`/admin/products/new?from=${id}`)}><Copy size={14} /> Duplicate</button>}
          <button type="button" className="btn-liquid-gold" disabled={saving} onClick={save}><Save size={14} /> {saving ? 'Saving…' : 'Save product'}</button>
        </div>
      </div>

      {copiedName && <Note>Copied from &ldquo;{copiedName}&rdquo;. Change the name, photos and whatever is different, then save. It stays a draft until you publish it. The product code, ready pieces and certified stones were not copied.</Note>}

      {legacy && <Note tone="warn">This product was made with the old form. Set up its metals, weight and stones below; saving switches it to live pricing.</Note>}

      <nav className="flex flex-wrap gap-2 my-6" aria-label="Form steps">
        {STEPS.map((t, i) => (
          <button key={t} type="button" onClick={() => setStep(i + 1)} aria-current={step === i + 1 ? 'step' : undefined}
            className={`inline-flex items-center gap-2 min-h-[40px] pl-1.5 pr-4 rounded-full border text-xs font-medium transition ${step === i + 1 ? 'bg-gold-400/15 border-gold-400/60 text-gold-300' : 'border-white/10 text-obsidian-300 hover:border-white/25'}`}>
            <span className={`w-7 h-7 rounded-full inline-flex items-center justify-center font-bold ${step === i + 1 ? 'bg-gold-400 text-obsidian-900' : 'bg-white/5'}`}>{i + 1}</span>
            {t}
            {errCount[i + 1] ? <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-amber-500/80 text-obsidian-900 text-xs font-bold inline-flex items-center justify-center">{errCount[i + 1]}</span> : null}
          </button>
        ))}
      </nav>

      <div className="flex flex-col xl:flex-row gap-6 items-start">
        <div className="flex-1 min-w-0 w-full">
          {step === 1 && <StepBasics {...props} />}
          {step === 2 && <StepMetals {...props} />}
          {step === 3 && <StepSizeWeight {...props} />}
          {step === 4 && <StepStones {...props} />}
          {step === 5 && <StepPricing {...props} />}
          {step === 6 && <StepMedia {...props} />}
          <div className="flex justify-between mt-2">
            {step > 1 ? <button type="button" className="btn-glass !px-5 !py-3" onClick={() => { setStep(step - 1); window.scrollTo(0, 0); }}><ArrowLeft size={14} /> Back</button> : <span />}
            {step < 6 ? <button type="button" className="btn-liquid-gold" onClick={() => { setStep(step + 1); window.scrollTo(0, 0); }}>Next: {STEPS[step]} <ArrowRight size={14} /></button>
              : <button type="button" className="btn-liquid-gold" disabled={saving} onClick={save}><Save size={14} /> {saving ? 'Saving…' : 'Save product'}</button>}
          </div>
        </div>

        <aside className="w-full xl:w-[320px] xl:sticky xl:top-6 shrink-0">
          <section className="glass-panel p-5">
            <h2 className="font-serif text-xl text-obsidian-50 mb-3">Live summary</h2>
            {[
              ['Jewellery type', catOf(M, spec.cat).name],
              ['Physical variants', pvCount],
              ['Stone options', stoneCount],
              ['Customer choices', pvCount * Math.max(1, stoneCount)],
            ].map(([k, v]) => (<div key={k} className="flex justify-between py-2 border-b border-white/5 text-sm"><span className="text-obsidian-400">{k}</span><b className="text-obsidian-100">{v}</b></div>))}
            <div className="flex justify-between py-2 border-b border-white/5 text-sm"><span className="text-obsidian-400">Starting price</span><b className="text-gold-300 tabular-nums">{preview?.from ? inr(preview.from.total) : '—'}</b></div>
            {preview?.price && !preview.price.error && (
              <div className="flex justify-between py-2 border-b border-white/5 text-sm"><span className="text-obsidian-400">Margin (calculator)</span><b className={preview.price.belowFloor ? 'text-ruby-400' : 'text-jade-400'}>{inr(preview.price.margin)} · {preview.price.marginPct}%</b></div>
            )}
            <div className="flex justify-between py-2 text-sm"><span className="text-obsidian-400">Status</span>{form.isActive ? <Tag tone="ok">Active</Tag> : <Tag>Draft</Tag>}</div>
            {allErrors.length > 0 || !form.name.trim() || !form.categoryId ? (
              <Note tone="warn">
                <b>{allErrors.length + (!form.name.trim()) + (!form.categoryId)} item(s) left before it can go live</b>
                <ul className="list-disc ml-4 mt-1 space-y-0.5">
                  {!form.name.trim() && <li>Add a product name</li>}
                  {!form.categoryId && <li>Choose a store category</li>}
                  {allErrors.slice(0, 3).map((e) => <li key={e}><button type="button" className="underline text-left" onClick={() => setStep(stepOfError(e))}>{e}</button></li>)}
                </ul>
              </Note>
            ) : thin.length > 0 ? (
              <Note tone="warn">
                <b>Margin is below your {floor}% floor</b> on {thin.length === priced.length ? 'every variant' : `${thin.length} of ${priced.length} variants`} (lowest {Math.min(...thin.map((v) => v.marginPct))}%). You can still publish. Raise the making charge to fix it: <button type="button" className="underline" onClick={() => setStep(5)}>see step 5</button>.
              </Note>
            ) : <Note>Ready to publish.</Note>}
            {spec.sell?.mode === 'ready' && preview && readyTotal === 0 && <Note tone="warn">No ready pieces counted yet, so customers will see &ldquo;Sold out&rdquo;. <button type="button" className="underline" onClick={() => setStep(5)}>Add them in step 5</button></Note>}
            {form.slug && <a className="btn-glass !py-2 !px-4 text-xs mt-4 w-full justify-center" href={`/products/${form.slug}`} target="_blank" rel="noreferrer"><Eye size={13} /> View on store</a>}
          </section>
        </aside>
      </div>
    </div>
  );
}
