import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Save, ArrowLeft, ArrowRight, Eye } from 'lucide-react';
import Loader from '../../../components/common/Loader';
import { useUnsavedGuard } from '../../../hooks/useUnsavedGuard';
import ErrorState from '../../../components/common/ErrorState';
import api from '../../../services/api';
import { adminService } from '../../../services/adminService';
import pricingEngineService, { inr } from '../../../services/pricingEngineService';
import { setIn, Note, Tag } from '../../../components/admin/pricing/ui';
import { StepMetals } from '../../../components/admin/pricing/product/ProductSteps';
import { SetBasics, SetComponents, SetStones, SetTry, SetMedia, template } from '../../../components/admin/pricing/set/SetSteps';
import { galleryProblem } from '@luxe/shared/images';

const STEPS = ['Basics', 'Metal & colour', 'Components', 'Stone choice', 'Try it & price', 'Media & publish'];
const stepOfError = (e) => (/metal and purity/i.test(e) ? 2 : 3);
const emptySpec = () => ({ metals: {}, stones: { offer: {} }, components: [], complexity: 'Standard', extras: [], lab: '', gstOv: '', sections: [], occasions: [] });

export default function SetEditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [M, setM] = useState(null);
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState([]);
  const [form, setForm] = useState({ name: '', kitType: 'HATH_PHOOL', categoryId: '', description: '', collectionIds: [], images: [], isActive: false, isFeatured: false });
  const [spec, setSpecState] = useState(null);
  const [legacy, setLegacy] = useState(false);
  const [step, setStepRaw] = useState(1);
  const [seen, setSeen] = useState([]); // steps the admin has moved on from
  const [tried, setTried] = useState(false); // save was pressed
  const setStep = (n) => { setSeen((s) => (s.includes(step) ? s : [...s, step])); setStepRaw(n); };
  const [preview, setPreview] = useState(null);
  const [sel, setSel] = useState({ comps: {} });
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const reqId = useRef(0);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    (async () => {
      setLoadError('');
      try {
        const [m, cats, cols] = await Promise.all([pricingEngineService.getMaster(), adminService.getCategories(), adminService.getCollections()]);
        setM(m.data.data);
        setCategories(cats.data?.categories || cats.data || []);
        setCollections(cols.data?.collections || cols.data || []);
        if (id) {
          const r = await api.get(`/kits/admin/${id}`);
          const k = r.data.data;
          setForm({
            name: k.name || '', kitType: k.kitType || 'CUSTOM_BUNDLE', categoryId: k.categoryId || '', description: k.description || '',
            collectionIds: (k.collections || []).map((x) => x.collectionId || x.collection?.id).filter(Boolean),
            images: (k.images || []).map((x) => ({ url: x.url, publicId: x.publicId, altText: x.altText || '', isPrimary: x.isPrimary })),
            isActive: !!k.isActive, isFeatured: !!k.isFeatured, slug: k.slug,
          });
          if (k.setSpec) setSpecState(k.setSpec); else { setLegacy(true); setSpecState(emptySpec()); }
        } else setSpecState(emptySpec());
      } catch (e) { setLoadError(e.response?.data?.message || 'Could not load the set form'); }
    })();
  }, [id, attempt]);

  const setSpec = useCallback((path, v) => { setDirty(true); setSpecState((s) => setIn(s, path, v)); }, []);
  const setFormD = useCallback((f) => { setDirty(true); setForm(f); }, []);
  const applyTemplate = useCallback((kind) => { setDirty(true); setSpecState((s) => ({ ...s, components: template(M, kind) })); setSel({ comps: {} }); }, [M]);

  useEffect(() => {
    if (!spec || !M) return undefined;
    const my = ++reqId.current;
    const t = setTimeout(async () => {
      try {
        const r = await pricingEngineService.preview({ kind: 'set', spec, selection: sel });
        if (my === reqId.current) setPreview(r.data);
      } catch { if (my === reqId.current) setPreview(null); }
    }, 350);
    return () => clearTimeout(t);
  }, [spec, sel, M]);

  // warn on tab close AND on in-app links (sidebar etc.) while there are unsaved edits
  useUnsavedGuard(dirty);

  const save = async () => {
    setTried(true);
    if (!form.name.trim()) { setStep(1); return toast.error('Add a set name'); }
    const imageProblem = galleryProblem(form.images);
    if (imageProblem) { setStep(6); return toast.error(imageProblem); }
    setSaving(true);
    try {
      const body = { ...form, setSpec: spec };
      const r = id ? await api.put(`/kits/${id}/spec`, body) : await api.post('/kits/spec', body);
      const warn = r.data.meta?.warnings || [];
      if (warn.length) toast(warn[0], { icon: '⚠️' }); else toast.success('Set saved');
      setDirty(false); setLegacy(false);
      setForm((f) => ({ ...f, isActive: r.data.data.isActive, slug: r.data.data.slug }));
      if (!id) navigate(`/admin/kits/${r.data.data.id}/edit`, { replace: true });
    } catch (e) { toast.error(e.response?.data?.message || 'Not saved'); }
    setSaving(false);
  };

  if (loadError) return <div className="p-6 lg:p-10"><ErrorState title="Couldn't open the set editor" message={loadError} onRetry={() => setAttempt((a) => a + 1)} /></div>;
  if (!M || !spec) return <div className="p-10"><Loader size="lg" /></div>;
  const allErrors = preview?.errors || [];
  const showStep = (n) => tried || seen.includes(n);
  const errors = allErrors.filter((e) => showStep(stepOfError(e)));
  const errCount = {};
  for (const e of allErrors) errCount[stepOfError(e)] = (errCount[stepOfError(e)] || 0) + 1;
  if (!form.name.trim()) errCount[1] = 1;
  const props = { show: showStep(step), M, spec, setSpec, preview, errors, form, setForm: setFormD, categories, collections, applyTemplate, kitType: form.kitType, sel, setSel };

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
        <div>
          <p className="eyebrow mb-3">Sets / {id ? 'Edit' : 'New'}</p>
          <h1 className="font-serif text-3xl lg:text-4xl font-bold text-obsidian-50">{form.name || 'New set'}</h1>
        </div>
        <div className="flex flex-wrap gap-3 items-center">
          {dirty && <Tag tone="warn">Unsaved changes</Tag>}
          <button type="button" className="btn-glass !px-5 !py-3" onClick={() => (!dirty || window.confirm('Discard unsaved changes?')) && navigate('/admin/kits')}>Close</button>
          <button type="button" className="btn-liquid-gold" disabled={saving} onClick={save}><Save size={14} /> {saving ? 'Saving…' : 'Save set'}</button>
        </div>
      </div>
      {legacy && <Note tone="warn">This set was made with the old form. Pick a layout in Step 3 and enter weights; saving switches it to live pricing.</Note>}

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
          {step === 1 && <SetBasics {...props} />}
          {step === 2 && <StepMetals M={M} spec={spec} setSpec={setSpec} errors={errors} show={showStep(2)} />}
          {step === 3 && <SetComponents {...props} />}
          {step === 4 && <SetStones {...props} />}
          {step === 5 && <SetTry {...props} />}
          {step === 6 && <SetMedia {...props} />}
          <div className="flex justify-between mt-2">
            {step > 1 ? <button type="button" className="btn-glass !px-5 !py-3" onClick={() => { setStep(step - 1); window.scrollTo(0, 0); }}><ArrowLeft size={14} /> Back</button> : <span />}
            {step < 6 ? <button type="button" className="btn-liquid-gold" onClick={() => { setStep(step + 1); window.scrollTo(0, 0); }}>Next: {STEPS[step]} <ArrowRight size={14} /></button>
              : <button type="button" className="btn-liquid-gold" disabled={saving} onClick={save}><Save size={14} /> {saving ? "Saving…" : "Save set"}</button>}
          </div>
        </div>

        <aside className="w-full xl:w-[320px] xl:sticky xl:top-6 shrink-0">
          <section className="glass-panel p-5">
            <h2 className="font-serif text-xl text-obsidian-50 mb-3">Live summary</h2>
            {[
              ['Components', spec.components.length],
              ['Optional parts', spec.components.filter((c) => c.optional).length],
              ['Metal choices', (preview?.options?.metals || []).length],
              ['Stone choices', (preview?.options?.stones || []).length],
            ].map(([k, v]) => (<div key={k} className="flex justify-between py-2 border-b border-white/5 text-sm"><span className="text-obsidian-400">{k}</span><b className="text-obsidian-100">{v}</b></div>))}
            <div className="flex justify-between py-2 border-b border-white/5 text-sm"><span className="text-obsidian-400">Starting price</span><b className="text-gold-300 tabular-nums">{preview?.from ? inr(preview.from.total) : '—'}</b></div>
            <div className="flex justify-between py-2 border-b border-white/5 text-sm"><span className="text-obsidian-400">Price as configured</span><b className="tabular-nums text-obsidian-100">{preview?.price && !preview.price.error ? inr(preview.price.total) : '—'}</b></div>
            <div className="flex justify-between py-2 text-sm"><span className="text-obsidian-400">Status</span>{form.isActive ? <Tag tone="ok">Active</Tag> : <Tag>Draft</Tag>}</div>
            {allErrors.length || !form.name.trim() ? (
              <Note tone="warn">
                <b>{allErrors.length + (!form.name.trim() ? 1 : 0)} item(s) left before it can go live</b>
                <ul className="list-disc ml-4 mt-1 space-y-0.5">
                  {!form.name.trim() && <li>Add a set name</li>}
                  {allErrors.slice(0, 3).map((e) => <li key={e}><button type="button" className="underline text-left" onClick={() => setStep(stepOfError(e))}>{e}</button></li>)}
                </ul>
              </Note>
            ) : <Note>Ready to publish.</Note>}
            {form.slug && <a className="btn-glass !py-2 !px-4 text-xs mt-4 w-full justify-center" href={`/kits/${form.slug}`} target="_blank" rel="noreferrer"><Eye size={13} /> View on store</a>}
          </section>
        </aside>
      </div>
    </div>
  );
}
