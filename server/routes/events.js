const express = require('express');
const router = express.Router();
const {
    getEvents, getEventById, createEvent,
    updateEvent, deleteEvent, updateEventStatus,
    getTrendingEvents, getLatestEvents, getMyEvents,
    getRecommendedEvents
} = require('../controllers/eventController');
const { protect, admin, verifiedOnly } = require('../middleware/auth');
const { validateCreateEvent, validateMongoId } = require('../middleware/validate');

// Public routes
router.get('/', getEvents);
router.get('/trending', getTrendingEvents);
router.get('/latest', getLatestEvents);
router.get('/recommended', protect, getRecommendedEvents);

// Protected routes — any verified user can create events
router.post('/', protect, verifiedOnly, validateCreateEvent, createEvent);
router.get('/user/my-events', protect, getMyEvents);

// Parameterized routes AFTER specific paths
router.get('/:id', getEventById);
router.put('/:id', protect, updateEvent);
router.delete('/:id', protect, deleteEvent);
router.patch('/:id/status', protect, updateEventStatus);

module.exports = router;
