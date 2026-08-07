const express = require('express');
const router = express.Router();
const {
    bookEvent, confirmBooking, getMyBookings,
    cancelBooking, sendBookingOTP, getEventBookings,
    approveBooking, rejectBooking, getHostRequests,
    getMyBookingForEvent, getBookingById, getTicket
} = require('../controllers/bookingController');
const { protect, admin } = require('../middleware/auth');
const { otpLimiter } = require('../middleware/rateLimiter');
const { validateBooking } = require('../middleware/validate');

// Protected routes
router.post('/send-otp', protect, otpLimiter, sendBookingOTP);
router.post('/', protect, validateBooking, bookEvent);
router.put('/:id/approve', protect, approveBooking);
router.put('/:id/reject', protect, rejectBooking);
router.put('/:id/confirm', protect, admin, confirmBooking);
router.get('/my', protect, getMyBookings);
router.get('/host-requests', protect, getHostRequests);
router.get('/me/:eventId', protect, getMyBookingForEvent);
router.get('/event/:eventId', protect, getEventBookings);
router.get('/:id', protect, getBookingById);
router.get('/:id/ticket', protect, getTicket);
router.delete('/:id', protect, cancelBooking);

module.exports = router;
