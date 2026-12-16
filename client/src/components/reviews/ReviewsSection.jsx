// Product reviews: summary with star breakdown, photo reviews, "Verified buyer" badges,
// and a review form with up to 3 photos (signed-in customers).
import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Star, MessageSquare, Camera, X, BadgeCheck, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { reviewService } from '../../services/reviewService';

const MAX_PHOTOS = 3;
const MAX_MB = 5;
const EMPTY_FORM = { rating: 5, title: '', comment: '', photos: [] };

const Stars = ({ value, size = 16 }) => (
  <span className="inline-flex gap-0.5" aria-hidden="true">
    {[1, 2, 3, 4, 5].map((s) => (
      <Star key={s} size={size} className={s <= value ? 'text-gold-400 fill-gold-400' : 'text-obsidian-600'} />
    ))}
  </span>
);

const ReviewsSection = ({ productId }) => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const [reviews, setReviews] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [onlyPhotos, setOnlyPhotos] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [lightbox, setLightbox] = useState(null);
  const fileRef = useRef(null);

  const load = async () => {
    try {
      setLoading(true);
      const r = await reviewService.getProductReviews(productId, onlyPhotos ? { photos: '1' } : {});
      if (r.success) { setReviews(r.data); setMeta(r.meta); }
    } catch {
      /* the section simply shows no reviews */
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [productId, onlyPhotos]);

  useEffect(() => {
    if (!lightbox) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setLightbox(null); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [lightbox]);

  const pickPhotos = async (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = '';
    if (!files.length) return;
    const room = MAX_PHOTOS - form.photos.length;
    if (room <= 0) { setFormError(`Up to ${MAX_PHOTOS} photos`); return; }
    const bad = files.find((f) => !/^image\/(jpeg|png|webp)$/.test(f.type) || f.size > MAX_MB * 1024 * 1024);
    if (bad) { setFormError(`Photos must be JPG, PNG or WebP and under ${MAX_MB} MB`); return; }
    setFormError('');
    setUploading(true);
    try {
      const r = await reviewService.uploadPhotos(files.slice(0, room));
      setForm((f) => ({ ...f, photos: [...f.photos, ...(r.data?.urls || [])].slice(0, MAX_PHOTOS) }));
    } catch (err) {
      setFormError(err.response?.data?.message || 'Could not upload the photos');
    } finally {
      setUploading(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (form.comment.trim().length < 10) { setFormError('Tell us a little more — at least 10 characters'); return; }
    setSubmitting(true);
    try {
      const body = { rating: form.rating, comment: form.comment.trim(), ...(form.title.trim() ? { title: form.title.trim() } : {}), ...(form.photos.length ? { photos: form.photos } : {}) };
      const r = await reviewService.createReview(productId, body);
      if (!r.success) throw new Error(r.message);
      toast.success('Thank you — your review is live');
      setShowForm(false);
      setForm(EMPTY_FORM);
      load();
    } catch (err) {
      setFormError(err.response?.data?.errors?.[0]?.message || err.response?.data?.message || err.message || 'Could not submit the review');
    } finally {
      setSubmitting(false);
    }
  };

  const total = meta?.total ?? 0;
  const avg = meta?.averageRating ?? 0;
  const counts = Object.fromEntries((meta?.ratingBreakdown || []).map((r) => [r.rating, r._count]));
  const allCount = Object.values(counts).reduce((s, n) => s + n, 0);

  return (
    <div className="mt-12">
      <div className="flex justify-between items-center mb-8 gap-4 flex-wrap">
        <h2 className="font-serif text-3xl md:text-4xl font-bold text-obsidian-50">Customer <span className="text-gradient-gold">Reviews</span></h2>
        {isAuthenticated ? (
          <button type="button" onClick={() => setShowForm((v) => !v)} aria-expanded={showForm} className="btn-glass !py-3 !px-5 !text-xs">
            <MessageSquare size={14} /> Write a review
          </button>
        ) : (
          <Link to="/login" state={{ from: location.pathname }} className="btn-glass !py-3 !px-5 !text-xs">Sign in to write a review</Link>
        )}
      </div>

      {/* Summary */}
      <div className="glass-panel p-6 md:p-8 mb-8 grid md:grid-cols-[auto_1fr] gap-8 items-center">
        <div className="text-center md:pr-8 md:border-r border-[var(--color-border)]">
          <p className="font-serif text-6xl text-gradient-gold font-bold leading-none tabular-nums">{avg.toFixed(1)}</p>
          <div className="flex justify-center mt-3"><Stars value={Math.round(avg)} /></div>
          <p className="text-xs text-obsidian-400 mt-2 tabular-nums">{allCount} {allCount === 1 ? 'review' : 'reviews'}</p>
          {meta?.verifiedCount > 0 && <p className="text-xs text-jade-400 mt-1">{meta.verifiedCount} from verified buyers</p>}
        </div>
        <ul className="space-y-2" aria-label="Ratings breakdown">
          {[5, 4, 3, 2, 1].map((s) => {
            const n = counts[s] || 0;
            const pct = allCount ? Math.round((n / allCount) * 100) : 0;
            return (
              <li key={s} className="flex items-center gap-3 text-sm">
                <span className="w-10 tabular-nums text-obsidian-300">{s} ★</span>
                <span className="flex-1 h-2 rounded-full bg-obsidian-700/40 overflow-hidden"><span className="block h-full bg-gold-400" style={{ width: `${pct}%` }} /></span>
                <span className="w-10 text-right tabular-nums text-obsidian-400">{n}</span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Form */}
      {showForm && isAuthenticated && (
        <form onSubmit={submit} className="glass-panel p-6 md:p-8 mb-8 space-y-6" noValidate>
          <h3 className="font-serif text-xl text-obsidian-50">Write your <span className="text-gradient-gold">review</span></h3>
          <fieldset>
            <legend className="block text-xs font-semibold uppercase tracking-[0.2em] text-gold-400/80 mb-3">Rating</legend>
            <div className="flex gap-1" role="radiogroup">
              {[1, 2, 3, 4, 5].map((s) => (
                <button key={s} type="button" role="radio" aria-checked={form.rating === s} aria-label={`${s} star${s > 1 ? 's' : ''}`}
                  onClick={() => setForm({ ...form, rating: s })}
                  className="w-11 h-11 inline-flex items-center justify-center rounded focus-visible:ring-2 focus-visible:ring-gold-400">
                  <Star size={26} className={s <= form.rating ? 'text-gold-400 fill-gold-400' : 'text-obsidian-600'} />
                </button>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="rv-title" className="block text-xs font-semibold uppercase tracking-[0.2em] text-gold-400/80 mb-2">Title <span className="normal-case tracking-normal text-obsidian-400 font-normal">(optional)</span></label>
            <input id="rv-title" maxLength={200} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-glass" placeholder="Sums it up in a few words" />
          </div>
          <div>
            <label htmlFor="rv-comment" className="block text-xs font-semibold uppercase tracking-[0.2em] text-gold-400/80 mb-2">Your review</label>
            <textarea id="rv-comment" rows={4} maxLength={2000} value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} className="input-glass resize-y" placeholder="How does it look and feel? How was the fit?" />
            <p className="text-xs text-obsidian-400 mt-1 text-right tabular-nums">{form.comment.length}/2000</p>
          </div>
          <div>
            <p className="block text-xs font-semibold uppercase tracking-[0.2em] text-gold-400/80 mb-3">Photos <span className="normal-case tracking-normal text-obsidian-400 font-normal">(up to {MAX_PHOTOS}, optional)</span></p>
            <div className="flex flex-wrap gap-3">
              {form.photos.map((u, i) => (
                <div key={u} className="relative w-20 h-20 overflow-hidden border border-[var(--color-border)]" style={{ borderRadius: 'var(--radius-control)' }}>
                  <img src={u} alt={`Your photo ${i + 1}`} className="w-full h-full object-cover" />
                  <button type="button" onClick={() => setForm((f) => ({ ...f, photos: f.photos.filter((x) => x !== u) }))} aria-label={`Remove photo ${i + 1}`}
                    className="media-btn absolute top-0 right-0 w-8 h-8 inline-flex items-center justify-center rounded-bl"><X size={14} /></button>
                </div>
              ))}
              {form.photos.length < MAX_PHOTOS && (
                <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}
                  className="w-20 h-20 border border-dashed border-[var(--color-border-strong)] inline-flex flex-col items-center justify-center gap-1 text-xs text-obsidian-400 hover:border-gold-400 hover:text-gold-500" style={{ borderRadius: 'var(--radius-control)' }}>
                  {uploading ? <Loader2 size={18} className="animate-spin" /> : <Camera size={18} />}
                  {uploading ? 'Uploading' : 'Add'}
                </button>
              )}
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={pickPhotos} />
            </div>
          </div>
          {formError && <p className="text-sm text-ruby-400" role="alert">{formError}</p>}
          <div className="flex gap-3">
            <button type="submit" disabled={submitting || uploading} className="btn-liquid-gold">{submitting ? 'Submitting…' : 'Submit review'}</button>
            <button type="button" onClick={() => { setShowForm(false); setFormError(''); }} className="btn-glass">Cancel</button>
          </div>
        </form>
      )}

      {/* Filter */}
      {(meta?.photoCount > 0 || onlyPhotos) && (
        <div className="flex gap-2 mb-6">
          {[[false, 'All reviews'], [true, `With photos (${meta?.photoCount ?? 0})`]].map(([v, label]) => (
            <button key={label} type="button" aria-pressed={onlyPhotos === v} onClick={() => setOnlyPhotos(v)}
              className={`min-h-[44px] px-4 rounded-full border text-sm ${onlyPhotos === v ? 'border-gold-400 text-gold-500 bg-gold-400/10' : 'border-obsidian-700/50 text-obsidian-300 hover:border-gold-400/60'}`}>
              {label}
            </button>
          ))}
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="flex justify-center py-12"><div className="w-10 h-10 rounded-full border-2 border-gold-400/20 border-t-gold-400 animate-spin" /></div>
      ) : reviews.length === 0 ? (
        <div className="text-center py-12 glass-panel">
          <MessageSquare size={24} className="text-gold-400 mx-auto mb-4" strokeWidth={1.5} />
          <p className="text-obsidian-400">{onlyPhotos ? 'No photo reviews yet.' : 'No reviews yet. Be the first to review this piece!'}</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {reviews.map((r) => (
            <li key={r.id} className="glass-card p-6">
              <div className="flex items-start justify-between mb-4 gap-4 flex-wrap">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-obsidian-50 flex items-center justify-center shrink-0">
                    <span className="font-serif text-base text-obsidian-900 font-bold">{r.user?.name?.charAt(0).toUpperCase()}</span>
                  </div>
                  <div>
                    <p className="font-medium text-obsidian-50">{r.user?.name}</p>
                    {r.verifiedPurchase && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-jade-400"><BadgeCheck size={14} /> Verified buyer</span>
                    )}
                  </div>
                </div>
                <span className="inline-flex items-center gap-2">
                  <Stars value={r.rating} size={14} />
                  <span className="sr-only">{r.rating} out of 5 stars</span>
                </span>
              </div>
              {r.title && <h4 className="font-serif text-lg text-obsidian-50 mb-2">{r.title}</h4>}
              <p className="text-obsidian-300 leading-relaxed whitespace-pre-line break-words">{r.comment}</p>
              {r.photos?.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4">
                  {r.photos.map((u, i) => (
                    <button key={u} type="button" onClick={() => setLightbox(u)} aria-label={`Open photo ${i + 1} from ${r.user?.name || 'this review'}`}
                      className="w-20 h-20 overflow-hidden border border-[var(--color-border)] hover:border-gold-400" style={{ borderRadius: 'var(--radius-control)' }}>
                      <img src={u.replace('/image/upload/', '/image/upload/w_200,h_200,c_fill,q_auto,f_auto/')} alt="" loading="lazy" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
              <p className="text-xs text-obsidian-500 mt-5 pt-4 border-t border-white/5">
                {new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </p>
            </li>
          ))}
        </ul>
      )}

      {lightbox && (
        <div className="fixed inset-0 z-[100] bg-black/85 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Review photo" onClick={() => setLightbox(null)}>
          <img src={lightbox} alt="Review photo" className="max-w-full max-h-[85vh] object-contain" onClick={(e) => e.stopPropagation()} />
          <button type="button" onClick={() => setLightbox(null)} aria-label="Close photo" className="media-btn absolute top-6 right-6 w-12 h-12 rounded-full inline-flex items-center justify-center"><X size={20} /></button>
        </div>
      )}
    </div>
  );
};

export default ReviewsSection;
