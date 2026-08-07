const Review = require('../models/Review');
const Event = require('../models/Event');
const Booking = require('../models/Booking');

// Get all reviews for an event
exports.getEventReviews = async (req, res) => {
    try {
        const reviews = await Review.find({ eventId: req.params.eventId })
            .populate('userId', 'name avatar')
            .sort({ createdAt: -1 });
            
        // Calculate average rating
        const avgRating = reviews.length > 0 
            ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length 
            : 0;
            
        res.status(200).json({
            success: true,
            count: reviews.length,
            avgRating: avgRating.toFixed(1),
            reviews
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
};

// Add a review
exports.addReview = async (req, res) => {
    try {
        const { rating, comment } = req.body;
        const eventId = req.params.eventId;
        const userId = req.user._id;

        // Verify the event exists
        const event = await Event.findById(eventId);
        if (!event) {
            return res.status(404).json({ success: false, message: 'Event not found' });
        }

        // Verify the user actually attended/booked the event
        const hasBooked = await Booking.findOne({ 
            eventId, 
            userId, 
            status: 'confirmed' 
        });

        if (!hasBooked && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: 'You must attend this event before reviewing it.' });
        }

        // Check if user already reviewed
        const existingReview = await Review.findOne({ eventId, userId });
        if (existingReview) {
            return res.status(400).json({ success: false, message: 'You have already reviewed this event.' });
        }

        const review = await Review.create({
            userId,
            eventId,
            rating,
            comment
        });

        res.status(201).json({ success: true, review });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
};

// Delete a review (Admin or Review Owner)
exports.deleteReview = async (req, res) => {
    try {
        const review = await Review.findById(req.params.id);
        if (!review) {
            return res.status(404).json({ success: false, message: 'Review not found' });
        }

        if (review.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Not authorized to delete this review' });
        }

        await review.deleteOne();
        res.status(200).json({ success: true, message: 'Review deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
};
