import { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import { formatDate } from '../../utils/format';
import {
  Star, Trash2, MessageSquare, Search, CheckCircle, ChevronLeft, ChevronRight,
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminReviews = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    const t = setTimeout(() => { setQuery(search.trim()); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    loadReviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, ratingFilter, page]);

  const loadReviews = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await adminService.getReviews({ page, limit: 12, search: query || undefined, rating: ratingFilter || undefined });
      if (response.success) { setReviews(response.data); setMeta(response.meta || {}); }
      else setError(response.message || 'Could not load reviews');
    } catch (e) {
      setError(e.response?.data?.message || 'Could not load reviews');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this review? It will disappear from the product page. This cannot be undone.')) return;
    try {
      const response = await adminService.deleteReview(id);
      if (response.success) {
        toast.success('Review deleted');
        loadReviews();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete');
    }
  };

  const filtered = reviews;
  const stats = meta.stats || {};
  const avgRating = (stats.avgRating || 0).toFixed(1);
  const verifiedCount = stats.verified || 0;

  if (loading && reviews.length === 0 && !error) {
    return (
      <div className="flex justify-center items-center min-h-[70vh]">
        <Loader size="lg" />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="mb-10">
        <p className="eyebrow mb-3">Customer Voice</p>
        <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
          Rev<span className="text-gradient-gold italic font-normal">iews</span>
        </h1>
        <p className="text-obsidian-400 mt-2 tabular-nums">
          {stats.total ?? 0} {stats.total === 1 ? 'review' : 'reviews'} in total
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="glass-card p-6">
          <div className="flex items-center gap-3 mb-3">
            <Star size={20} className="text-gold-400" strokeWidth={1.75} />
            <span className="text-[10px] uppercase tracking-[0.24em] text-gold-400/80">
              Average Rating
            </span>
          </div>
          <p className="font-serif text-3xl text-gradient-gold tabular-nums">{avgRating}</p>
        </div>
        <div className="glass-card p-6">
          <div className="flex items-center gap-3 mb-3">
            <CheckCircle size={20} className="text-jade-400" strokeWidth={1.75} />
            <span className="text-[10px] uppercase tracking-[0.24em] text-gold-400/80">
              Verified Purchases
            </span>
          </div>
          <p className="font-serif text-3xl text-jade-400 tabular-nums">{verifiedCount}</p>
        </div>
        <div className="glass-card p-6">
          <div className="flex items-center gap-3 mb-3">
            <MessageSquare size={20} className="text-gold-400" strokeWidth={1.75} />
            <span className="text-[10px] uppercase tracking-[0.24em] text-gold-400/80">
              Total Reviews
            </span>
          </div>
          <p className="font-serif text-3xl text-obsidian-50 tabular-nums">
            {stats.total ?? 0}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-panel p-5 mb-6">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-obsidian-500" size={16} />
            <label htmlFor="review-search" className="sr-only">Search reviews</label>
            <input
              id="review-search"
              type="search"
              placeholder="Search by customer, product, or comment..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-glass pl-11"
            />
          </div>
          <select
            value={ratingFilter}
            onChange={(e) => { setRatingFilter(e.target.value); setPage(1); }}
            aria-label="Filter by rating"
            className="input-glass !w-auto cursor-pointer md:min-w-[160px]"
          >
            <option value="" className="bg-obsidian-800">All Ratings</option>
            <option value="5" className="bg-obsidian-800">5 Stars</option>
            <option value="4" className="bg-obsidian-800">4 Stars</option>
            <option value="3" className="bg-obsidian-800">3 Stars</option>
            <option value="2" className="bg-obsidian-800">2 Stars</option>
            <option value="1" className="bg-obsidian-800">1 Star</option>
          </select>
        </div>
      </div>

      {/* List */}
      {error ? (
        <ErrorState title="Couldn't load reviews" message={error} onRetry={loadReviews} />
      ) : filtered.length === 0 ? (
        <div className="glass-panel p-16 text-center">
          <div className="relative mb-6 inline-block">
            <div className="absolute inset-0 rounded-full bg-gold-400/20 blur-2xl" />
            <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-gold-500/15 to-gold-700/5 border border-gold-400/25 flex items-center justify-center shadow-gold-glow">
              <MessageSquare size={32} className="text-gold-400" strokeWidth={1.5} />
            </div>
          </div>
          <h2 className="font-serif text-2xl text-obsidian-50 mb-3">No reviews found</h2>
          <p className="text-obsidian-400">
            Reviews will appear here as customers share feedback.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((review) => (
            <div key={review.id} className="glass-card p-6">
              {/* Header */}
              <div className="flex items-start justify-between mb-4 gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-gradient-to-br from-gold-300 to-gold-600 flex items-center justify-center shadow-gold-glow flex-shrink-0">
                    <span className="font-serif text-[#1A1410] font-bold">
                      {review.user?.name?.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-obsidian-50">
                      {review.user?.name}
                    </p>
                    {review.verifiedPurchase && (
                      <span className="badge-jade !py-0.5 mt-1">
                        <CheckCircle size={10} />
                        Verified
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex gap-0.5 flex-shrink-0">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      size={13}
                      className={
                        s <= review.rating
                          ? 'fill-gold-400 text-gold-400'
                          : 'text-obsidian-600'
                      }
                    />
                  ))}
                </div>
              </div>

              {/* Product */}
              <p className="text-[10px] uppercase tracking-[0.24em] text-gold-400/80 mb-2">
                {review.product?.name || 'Product'}
              </p>

              {/* Content */}
              {review.title && (
                <p className="font-serif text-base text-obsidian-50 mb-2">
                  {review.title}
                </p>
              )}
              <p className="text-sm text-obsidian-300 leading-relaxed mb-4">
                {review.comment}
              </p>

              {/* Footer */}
              <div className="flex items-center justify-between pt-4 border-t border-white/5">
                <span className="text-[10px] uppercase tracking-[0.2em] text-obsidian-500">
                  {formatDate(review.createdAt)}
                </span>
                <button
                  type="button"
                  aria-label={`Delete review by ${review.user?.name || 'customer'}`}
                  onClick={() => handleDelete(review.id)}
                  className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] font-semibold text-obsidian-400 hover:text-ruby-400 transition-colors"
                >
                  <Trash2 size={11} />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {(meta.totalPages || 1) > 1 && !error && (
        <nav className="flex items-center justify-between mt-8" aria-label="Pages">
          <p className="text-xs text-obsidian-400 tabular-nums">Page {page} of {meta.totalPages} · {meta.total} matching</p>
          <div className="flex gap-2">
            <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="p-2.5 rounded-lg border border-white/10 hover:bg-white/5 text-obsidian-200 disabled:opacity-30"><ChevronLeft size={14} /></button>
            <button type="button" aria-label="Next page" disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)} className="p-2.5 rounded-lg border border-white/10 hover:bg-white/5 text-obsidian-200 disabled:opacity-30"><ChevronRight size={14} /></button>
          </div>
        </nav>
      )}
    </div>
  );
};

export default AdminReviews;