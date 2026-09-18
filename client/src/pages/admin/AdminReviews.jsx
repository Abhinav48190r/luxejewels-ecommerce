import { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import {
  Star, Trash2, MessageSquare, Search, CheckCircle, ThumbsUp
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminReviews = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState('');

  useEffect(() => { loadReviews(); }, []);

  const loadReviews = async () => {
    try {
      setLoading(true);
      const response = await adminService.getReviews();
      if (response.success) setReviews(response.data);
    } catch (error) {
      toast.error('Failed to load reviews');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this review?')) return;
    try {
      const response = await adminService.deleteReview(id);
      if (response.success) {
        toast.success('Review deleted');
        loadReviews();
      }
    } catch (error) {
      toast.error('Failed to delete');
    }
  };

  const filtered = reviews.filter((r) => {
    const matchesSearch = !search
      || r.user?.name?.toLowerCase().includes(search.toLowerCase())
      || r.product?.name?.toLowerCase().includes(search.toLowerCase())
      || r.comment?.toLowerCase().includes(search.toLowerCase());
    const matchesRating = !ratingFilter || r.rating === parseInt(ratingFilter);
    return matchesSearch && matchesRating;
  });

  const avgRating = reviews.length > 0
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : 0;

  const verifiedCount = reviews.filter((r) => r.verifiedPurchase).length;

  if (loading) {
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
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-500 mb-3">
          Customer Voice
        </p>
        <h1 className="font-serif text-4xl lg:text-5xl font-bold text-ink-900">
          Reviews
        </h1>
        <p className="text-taupe-500 mt-2">
          {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'} total
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-white p-6">
          <div className="flex items-center gap-3 mb-3">
            <Star size={20} className="text-gold-500" strokeWidth={1.75} />
            <span className="text-[10px] uppercase tracking-[0.2em] text-taupe-500">
              Average Rating
            </span>
          </div>
          <p className="font-serif text-3xl text-ink-900">{avgRating}</p>
        </div>
        <div className="bg-white p-6">
          <div className="flex items-center gap-3 mb-3">
            <CheckCircle size={20} className="text-sage-500" strokeWidth={1.75} />
            <span className="text-[10px] uppercase tracking-[0.2em] text-taupe-500">
              Verified Purchases
            </span>
          </div>
          <p className="font-serif text-3xl text-ink-900">{verifiedCount}</p>
        </div>
        <div className="bg-white p-6">
          <div className="flex items-center gap-3 mb-3">
            <MessageSquare size={20} className="text-gold-500" strokeWidth={1.75} />
            <span className="text-[10px] uppercase tracking-[0.2em] text-taupe-500">
              Total Reviews
            </span>
          </div>
          <p className="font-serif text-3xl text-ink-900">{reviews.length}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-5 mb-6">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-taupe-400" size={16} />
            <input
              type="text"
              placeholder="Search by customer, product, or comment..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-ivory-100 border border-taupe-200 text-sm
                         focus:outline-none focus:border-gold-500 transition-colors"
            />
          </div>
          <select
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value)}
            className="px-4 py-3 border border-taupe-200 text-sm bg-white focus:outline-none focus:border-gold-500 cursor-pointer"
          >
            <option value="">All Ratings</option>
            <option value="5">5 Stars</option>
            <option value="4">4 Stars</option>
            <option value="3">3 Stars</option>
            <option value="2">2 Stars</option>
            <option value="1">1 Star</option>
          </select>
        </div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="bg-white p-16 text-center">
          <MessageSquare size={48} className="text-taupe-300 mx-auto mb-6" strokeWidth={1.5} />
          <h2 className="font-serif text-2xl text-ink-900 mb-3">No reviews found</h2>
          <p className="text-taupe-500">Reviews will appear here as customers share feedback.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((review) => (
            <div key={review.id} className="bg-white p-6">
              {/* Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 bg-gold-500 flex items-center justify-center flex-shrink-0">
                    <span className="font-serif text-white">
                      {review.user?.name?.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-ink-900">{review.user?.name}</p>
                    {review.verifiedPurchase && (
                      <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.15em] font-semibold text-sage-600 mt-0.5">
                        <CheckCircle size={10} />
                        Verified
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex gap-0.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      size={13}
                      className={s <= review.rating ? 'fill-gold-400 text-gold-400' : 'text-taupe-200'}
                    />
                  ))}
                </div>
              </div>

              {/* Product */}
              <p className="text-[10px] uppercase tracking-[0.15em] text-taupe-500 mb-2">
                {review.product?.name || 'Product'}
              </p>

              {/* Content */}
              {review.title && (
                <p className="font-medium text-ink-900 mb-2 text-sm">{review.title}</p>
              )}
              <p className="text-sm text-taupe-600 leading-relaxed mb-4">
                {review.comment}
              </p>

              {/* Footer */}
              <div className="flex items-center justify-between pt-4 border-t border-taupe-100">
                <span className="text-[10px] uppercase tracking-[0.15em] text-taupe-400">
                  {new Date(review.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric', month: 'short', year: 'numeric'
                  })}
                </span>
                <button
                  onClick={() => handleDelete(review.id)}
                  className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.15em] font-semibold text-taupe-500 hover:text-blush-500 transition-colors"
                >
                  <Trash2 size={11} />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminReviews;