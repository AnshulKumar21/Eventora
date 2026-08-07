import { useState, useEffect, useContext } from 'react';
import { Star, MessageSquare, Trash2 } from 'lucide-react';
import api from '../../utils/axios';
import { AuthContext } from '../../context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import Button from '../ui/Button';
import Avatar from '../ui/Avatar';
import Spinner from '../ui/Spinner';
import toast from 'react-hot-toast';

export default function ReviewsSection({ eventId }) {
  const { user } = useContext(AuthContext);
  const [reviews, setReviews] = useState([]);
  const [avgRating, setAvgRating] = useState(0);
  const [loading, setLoading] = useState(true);
  
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(false);

  useEffect(() => {
    fetchReviews();
  }, [eventId]);

  const fetchReviews = async () => {
    try {
      const { data } = await api.get(`/reviews/events/${eventId}`);
      setReviews(data.reviews);
      setAvgRating(data.avgRating);
      if (user) {
        setHasReviewed(data.reviews.some(r => r.userId?._id === user._id));
      }
    } catch (error) {
      console.error('Failed to load reviews');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.error('Please login to review');
      return;
    }
    
    setSubmitting(true);
    try {
      await api.post(`/reviews/events/${eventId}`, { rating, comment });
      toast.success('Review posted successfully');
      setComment('');
      setRating(5);
      fetchReviews(); // Refetch to show new review
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to post review');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId) => {
    if (!window.confirm('Delete this review?')) return;
    
    try {
      await api.delete(`/reviews/${reviewId}`);
      toast.success('Review deleted');
      fetchReviews();
    } catch (error) {
      toast.error('Failed to delete review');
    }
  };

  if (loading) return <Spinner />;

  return (
    <Card className="mt-8">
      <CardHeader className="border-b border-gray-200 bg-gray-50">
        <CardTitle className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-brand-500" />
          Attendee Reviews
          {reviews.length > 0 && (
            <span className="ml-4 flex items-center text-sm font-normal text-gray-500">
              <Star className="h-4 w-4 text-yellow-400 mr-1 fill-yellow-400" />
              {avgRating} ({reviews.length})
            </span>
          )}
        </CardTitle>
      </CardHeader>
      
      <CardContent className="p-6">
        
        {/* Write Review Form */}
        {user && !hasReviewed && (
          <form onSubmit={handleSubmit} className="mb-8 p-6 bg-gray-50 border border-gray-200 rounded-2xl animate-fade-in">
            <h3 className="font-semibold text-gray-900 mb-4">Leave a Review</h3>
            
            <div className="flex gap-2 mb-4">
              {[1, 2, 3, 4, 5].map(num => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setRating(num)}
                  className="focus:outline-none hover:scale-110 transition-transform"
                >
                  <Star className={`h-6 w-6 ${rating >= num ? 'text-yellow-400 fill-yellow-400' : 'text-gray-600'}`} />
                </button>
              ))}
            </div>

            <textarea
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What did you think of the event?"
              maxLength={500}
              className="w-full bg-white border border-gray-200 rounded-xl p-3 text-gray-900 placeholder:text-gray-400 focus:ring-2 focus:ring-brand-500/50 mb-4 h-24 resize-none"
            />
            
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-500">{comment.length}/500</span>
              <Button type="submit" isLoading={submitting} disabled={!comment.trim()}>
                Post Review
              </Button>
            </div>
          </form>
        )}

        {/* Reviews List */}
        {reviews.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <MessageSquare className="h-12 w-12 mx-auto mb-3 opacity-20" />
            <p>No reviews yet. Be the first to share your experience!</p>
          </div>
        ) : (
          <ul className="space-y-6">
            {reviews.map((review) => (
              <li key={review._id} className="border-b border-gray-100 pb-6 last:border-0 last:pb-0">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-3">
                    <Avatar src={review.userId?.avatar} fallback={review.userId?.name} size="sm" />
                    <div>
                      <p className="font-medium text-gray-900 text-sm">{review.userId?.name || 'Unknown User'}</p>
                      <p className="text-xs text-gray-500">{new Date(review.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <div className="flex">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className={`h-3 w-3 ${i < review.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-700'}`} />
                      ))}
                    </div>
                    {(user?._id === review.userId?._id || user?.role === 'admin') && (
                      <button onClick={() => handleDelete(review._id)} className="text-gray-500 hover:text-red-400 transition-colors">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-gray-600 text-sm leading-relaxed">{review.comment}</p>
              </li>
            ))}
          </ul>
        )}

      </CardContent>
    </Card>
  );
}
