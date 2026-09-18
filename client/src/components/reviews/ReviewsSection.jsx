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
    comment: ''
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

  const renderStars = (rating) => {
    return [1, 2, 3, 4, 5].map((star) => (
      <Star
        key={star}
        size={16}
        className={`${
          star <= rating ? 'text-gold-500 fill-gold-500' : 'text-gray-300'
        }`}
      />
    ));
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-gold-500"></div>
      </div>
    );
  }

  return (
    <div className="mt-12 border-t pt-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-serif font-bold text-charcoal-800">Customer Reviews</h2>
        <button
          onClick={() => setShowReviewForm(!showReviewForm)}
          className="flex items-center px-4 py-2 border border-gold-500 text-gold-600 rounded-lg hover:bg-gold-50 transition-colors"
        >
          <MessageSquare size={16} className="mr-2" />
          Write a Review
        </button>
      </div>

      {/* Rating Summary */}
      <div className="bg-gray-50 rounded-xl p-6 mb-8">
        <div className="flex items-center space-x-6">
          <div className="text-center">
            <p className="text-5xl font-bold text-charcoal-800">{averageRating.toFixed(1)}</p>
            <div className="flex mt-2">
              {renderStars(Math.round(averageRating))}
            </div>
            <p className="text-sm text-gray-500 mt-1">{totalReviews} reviews</p>
          </div>
          <div className="flex-1">
            <p className="text-sm text-gray-600">
              Based on {totalReviews} verified reviews
            </p>
          </div>
        </div>
      </div>

      {/* Review Form */}
      {showReviewForm && (
        <form onSubmit={handleSubmitReview} className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <h3 className="text-lg font-semibold text-charcoal-800 mb-4">Write Your Review</h3>
          
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Rating</label>
            <div className="flex space-x-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setFormData({ ...formData, rating: star })}
                  className="focus:outline-none"
                >
                  <Star
                    size={24}
                    className={`${
                      star <= formData.rating ? 'text-gold-500 fill-gold-500' : 'text-gray-300'
                    } hover:text-gold-400 transition-colors`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Title</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-gold-500"
              placeholder="Review title"
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Your Review</label>
            <textarea
              value={formData.comment}
              onChange={(e) => setFormData({ ...formData, comment: e.target.value })}
              rows={4}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-gold-500"
              placeholder="Share your experience with this product..."
              required
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2 bg-gold-500 text-white rounded-lg hover:bg-gold-600 transition-colors disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit Review'}
          </button>
        </form>
      )}

      {/* Reviews List */}
      {reviews.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-500">No reviews yet. Be the first to review this product!</p>
        </div>
      ) : (
        <div className="space-y-6">
          {reviews.map((review) => (
            <div key={review.id} className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gold-100 rounded-full flex items-center justify-center">
                      <span className="text-gold-600 font-bold">
                        {review.user?.name?.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="font-semibold text-charcoal-800">{review.user?.name}</p>
                      {review.verifiedPurchase && (
                        <span className="text-xs text-green-600 font-semibold">
                          ✓ Verified Purchase
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex">
                  {renderStars(review.rating)}
                </div>
              </div>

              {review.title && (
                <h4 className="font-semibold text-charcoal-800 mb-2">{review.title}</h4>
              )}
              
              <p className="text-gray-600">{review.comment}</p>

              <div className="flex items-center justify-between mt-4">
                <div className="flex space-x-4">
                  <button className="flex items-center text-sm text-gray-500 hover:text-gold-600">
                    <ThumbsUp size={16} className="mr-1" />
                    Helpful
                  </button>
                </div>
                <span className="text-sm text-gray-400">
                  {new Date(review.createdAt).toLocaleDateString()}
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