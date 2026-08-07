const express = require('express');
const router = express.Router();
const { getEventReviews, addReview, deleteReview } = require('../controllers/reviewController');
const { protect } = require('../middleware/auth');

router.get('/events/:eventId', getEventReviews);
router.post('/events/:eventId', protect, addReview);
router.delete('/:id', protect, deleteReview);

module.exports = router;
