import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { reviewService } from '../../services/reviewService';
import { Star, MessageSquare, ThumbsUp } from 'lucide-react';
import toast from 'react-hot-toast';

const ReviewsSection = ({ productId }) => {
  const { isAuthenticated } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [formData, setFormData] = useState({
    rating: 5,
    title: '',
    comment: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);

  useEffect(() => {
    loadReviews();
  }, [productId]);

  const loadReviews = async () => {
    try {
      setLoading(true);
      const response = await reviewService.getProductReviews(productId);
      if (response.success) {
        setReviews(response.data);
        setAverageRating(response.meta.averageRating);
        setTotalReviews(response.meta.total);
      }
    } catch (error) {
      console.error('Failed to load reviews:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error('Please login to write a review');
      return;
    }

    setSubmitting(true);
    try {
      const response = await reviewService.createReview(productId, formData);
      if (response.success) {
        toast.success('Review submitted!');
        setShowReviewForm(false);
        setFormData({ rating: 5, title: '', comment: '' });
        loadReviews();
      } else {
        toast.error(response.message);
      }
    } catch (error) {
      toast.error('Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  const renderStars = (rating, size = 16) =>
    [1, 2, 3, 4, 5].map((star) => (
      <Star
        key={star}
        size={size}
        className={
          star <= rating
            ? 'text-gold-400 fill-gold-400'
            : 'text-obsidian-600'
        }
      />
    ));

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="w-10 h-10 rounded-full border-2 border-gold-400/20 border-t-gold-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="mt-12">
      {/* Header */}
      <div className="flex justify-between items-center mb-8 gap-4 flex-wrap">
        <h2 className="font-serif text-3xl md:text-4xl font-bold text-obsidian-50">
          Customer <span className="text-gradient-gold italic font-normal">Reviews</span>
        </h2>
        <button
          onClick={() => setShowReviewForm(!showReviewForm)}
          className="btn-glass flex items-center !py-3 !px-5 !text-xs"
        >
          <MessageSquare size={14} className="mr-2" />
          Write a Review
        </button>
      </div>

      {/* Rating Summary — glass */}
      <div className="glass-panel p-6 md:p-8 mb-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />

        <div className="flex items-center gap-8 flex-wrap">
          <div className="text-center">
            <p className="font-serif text-6xl text-gradient-gold font-bold leading-none tabular-nums">
              {averageRating.toFixed(1)}
            </p>
            <div className="flex justify-center mt-3 gap-0.5">
              {renderStars(Math.round(averageRating), 16)}
            </div>
            <p className="text-xs text-obsidian-400 mt-2 tabular-nums">
              {totalReviews} {totalReviews === 1 ? 'review' : 'reviews'}
            </p>
          </div>

          <div className="hidden md:block w-px h-24 bg-white/10" />

          <div className="flex-1">
            <p className="text-sm text-obsidian-300 leading-relaxed">
              Based on <span className="text-gold-300 font-semibold">{totalReviews}</span>{' '}
              verified {totalReviews === 1 ? 'review' : 'reviews'} from our clients.
            </p>
            <div className="flex items-center gap-2 mt-3">
              <span className="badge-jade">
                Verified purchases only
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Review Form */}
      {showReviewForm && (
        <form onSubmit={handleSubmitReview} className="glass-panel p-6 md:p-8 mb-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />

          <h3 className="font-serif text-xl text-obsidian-50 mb-6">
            Write Your <span className="text-gradient-gold italic font-normal">Review</span>
          </h3>

          <div className="space-y-6">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-3">
                Rating
              </label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setFormData({ ...formData, rating: star })}
                    className="rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 transition-transform hover:scale-110"
                  >
                    <Star
                      size={28}
                      className={
                        star <= formData.rating
                          ? 'text-gold-400 fill-gold-400 drop-shadow-[0_0_8px_rgba(212,175,55,0.5)]'
                          : 'text-obsidian-600'
                      }
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-2">
                Title
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="input-glass"
                placeholder="Review title"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-2">
                Your Review
              </label>
              <textarea
                value={formData.comment}
                onChange={(e) => setFormData({ ...formData, comment: e.target.value })}
                rows={4}
                className="input-glass resize-none"
                placeholder="Share your experience with this product..."
                required
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={submitting} className="btn-liquid-gold">
                {submitting ? 'Submitting...' : 'Submit Review'}
              </button>
              <button
                type="button"
                onClick={() => setShowReviewForm(false)}
                className="btn-glass"
              >
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Reviews List */}
      {reviews.length === 0 ? (
        <div className="text-center py-12 glass-panel">
          <div className="w-16 h-16 rounded-full bg-gold-400/10 border border-gold-400/30 flex items-center justify-center mx-auto mb-4">
            <MessageSquare size={24} className="text-gold-400" strokeWidth={1.5} />
          </div>
          <p className="text-obsidian-400">
            No reviews yet. Be the first to review this product!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <div key={review.id} className="glass-card p-6">
              <div className="flex items-start justify-between mb-4 gap-4 flex-wrap">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-gradient-to-br from-gold-300 to-gold-600 flex items-center justify-center shadow-gold-glow flex-shrink-0">
                    <span className="font-serif text-base text-obsidian-900 font-bold">
                      {review.user?.name?.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium text-obsidian-50">{review.user?.name}</p>
                    {review.verifiedPurchase && (
                      <span className="badge-jade !py-0.5 mt-1">
                        ✓ Verified Purchase
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex gap-0.5">
                  {renderStars(review.rating, 14)}
                </div>
              </div>

              {review.title && (
                <h4 className="font-serif text-lg text-obsidian-50 mb-2">
                  {review.title}
                </h4>
              )}

              <p className="text-obsidian-300 leading-relaxed">{review.comment}</p>

              <div className="flex items-center justify-between mt-5 pt-4 border-t border-white/5">
                <button className="flex items-center gap-1.5 text-xs text-obsidian-400 hover:text-gold-300 transition-colors">
                  <ThumbsUp size={14} />
                  Helpful
                </button>
                <span className="text-xs text-obsidian-500">
                  {new Date(review.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ReviewsSection;