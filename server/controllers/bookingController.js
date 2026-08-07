/**
 * Booking Controller — Thin controller delegating to bookingService.
 */

const bookingService = require('../services/bookingService');
const { sendBookingEmail, sendOTPEmail } = require('../utils/email');

/**
 * POST /api/bookings/send-otp
 */
exports.sendBookingOTP = async (req, res, next) => {
    try {
        const otp = await bookingService.sendBookingOTP(req.user.email);
        await sendOTPEmail(req.user.email, otp, 'event_booking');
        res.json({ success: true, message: 'OTP sent successfully' });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/bookings
 */
exports.bookEvent = async (req, res, next) => {
    try {
        const { eventId } = req.body;
        const { booking, isWaitlisted } = await bookingService.bookEvent({
            userId: req.user.id,
            userEmail: req.user.email,
            eventId
        });

        const message = isWaitlisted
            ? 'Event is full. You have been added to the waiting list.'
            : 'Booking request submitted';

        res.status(201).json({ success: true, message, booking });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message });
        }
        next(error);
    }
};

/**
 * PUT /api/bookings/:id/approve
 */
exports.approveBooking = async (req, res, next) => {
    try {
        const booking = await bookingService.approveBooking(req.params.id, req.user.id);
        res.json({ success: true, message: 'Booking approved successfully', booking });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message });
        }
        next(error);
    }
};

/**
 * PUT /api/bookings/:id/reject
 */
exports.rejectBooking = async (req, res, next) => {
    try {
        const { reason } = req.body || {};
        await bookingService.rejectBooking(
            req.params.id,
            req.user.id,
            reason
        );
        res.json({ success: true, message: 'Booking rejected successfully' });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message });
        }
        next(error);
    }
};

/**
 * PUT /api/bookings/:id/confirm
 */
exports.confirmBooking = async (req, res, next) => {
    try {
        const { paymentStatus } = req.body;
        const booking = await bookingService.confirmBooking(req.params.id, paymentStatus);

        // Send confirmation email
        if (booking.userId && booking.eventId) {
            await sendBookingEmail(
                booking.userId.email,
                booking.userId.name,
                booking.eventId.title
            );
        }

        res.json({ success: true, message: 'Booking confirmed successfully', booking });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message });
        }
        next(error);
    }
};

/**
 * GET /api/bookings/my
 */
exports.getMyBookings = async (req, res, next) => {
    try {
        let bookings;
        if (req.user.role === 'admin') {
            bookings = await bookingService.getAllBookings();
        } else {
            bookings = await bookingService.getUserBookings(req.user.id);
        }
        res.json(bookings);
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/bookings/event/:eventId
 */
exports.getEventBookings = async (req, res, next) => {
    try {
        const bookings = await bookingService.getEventBookings(req.params.eventId, req.user.id, req.user.role);
        res.json({ success: true, bookings });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/bookings/host-requests
 */
exports.getHostRequests = async (req, res, next) => {
    try {
        const Booking = require('../models/Booking');
        const Event = require('../models/Event');
        
        // Find all events owned by this host
        const hostEvents = await Event.find({ createdBy: req.user.id }).select('_id');
        const hostEventIds = hostEvents.map(e => e._id);
        
        // Find all bookings for these events
        const bookings = await Booking.find({ eventId: { $in: hostEventIds } })
            .populate('eventId', 'title')
            .populate('userId', 'name email avatar')
            .sort({ createdAt: -1 });
            
        res.json(bookings);
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/bookings/me/:eventId
 */
exports.getMyBookingForEvent = async (req, res, next) => {
    try {
        const Booking = require('../models/Booking');
        const booking = await Booking.findOne({
            userId: req.user.id,
            eventId: req.params.eventId,
            status: { $ne: 'cancelled' }
        }).sort({ createdAt: -1 });
        
        res.json({ success: true, booking });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/bookings/:id
 */
exports.getBookingById = async (req, res, next) => {
    try {
        const Booking = require('../models/Booking');
        const booking = await Booking.findById(req.params.id)
            .populate({
                path: 'eventId',
                populate: {
                    path: 'createdBy',
                    select: 'name username avatar isVerified',
                },
            });
            
        if (!booking) {
            return res.status(404).json({ success: false, message: 'Booking not found' });
        }
        
        // Ensure user owns this booking
        if (booking.userId.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Not authorized to view this booking' });
        }
        
        res.json({ success: true, booking });
    } catch (error) {
        next(error);
    }
};

/**
 * DELETE /api/bookings/:id
 */
exports.cancelBooking = async (req, res, next) => {
    try {
        const { reason } = req.body || {};
        await bookingService.cancelBooking(
            req.params.id,
            req.user.id,
            req.user.role,
            reason
        );
        res.json({ success: true, message: 'Booking cancelled successfully' });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message });
        }
        next(error);
    }
};

/**
 * GET /api/bookings/:id/ticket
 */
exports.getTicket = async (req, res, next) => {
    try {
        const Booking = require('../models/Booking');
        const booking = await Booking.findById(req.params.id)
            .populate({
                path: 'eventId',
                populate: {
                    path: 'createdBy',
                    select: 'name username avatar isVerified',
                },
            })
            .populate('userId', 'name email');
            
        if (!booking) {
            return res.status(404).json({ success: false, message: 'Booking not found' });
        }
        
        // Ensure user owns this booking or is the host/admin
        const isOwner = booking.userId._id.toString() === req.user.id;
        const isHost = booking.eventId.createdBy._id.toString() === req.user.id;
        const isAdmin = req.user.role === 'admin';
        
        if (!isOwner && !isHost && !isAdmin) {
            return res.status(403).json({ success: false, message: 'Not authorized to view this ticket' });
        }

        if (booking.paymentStatus !== 'paid' || booking.status !== 'confirmed') {
            return res.status(400).json({ success: false, message: 'Ticket is not available yet' });
        }
        
        res.json({
            success: true,
            ticket: {
                ticketId: booking.ticketId,
                bookingId: booking._id,
                event: {
                    title: booking.eventId.title,
                    category: booking.eventId.category,
                    date: booking.eventId.date,
                    startTime: booking.eventId.startDate ? new Date(booking.eventId.startDate).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }) : null,
                    endTime: booking.eventId.endDate ? new Date(booking.eventId.endDate).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }) : null,
                    location: booking.eventId.venue?.name || booking.eventId.location,
                    address: [booking.eventId.venue?.addressLine1, booking.eventId.venue?.locality].filter(Boolean).join(', '),
                    city: [booking.eventId.venue?.city, booking.eventId.venue?.state].filter(Boolean).join(', ')
                },
                attendee: {
                    name: booking.userId.name,
                    email: booking.userId.email
                },
                host: {
                    name: booking.eventId.createdBy.name,
                    username: booking.eventId.createdBy.username
                },
                payment: {
                    amount: booking.amount,
                    status: booking.paymentStatus,
                    orderId: booking.transactionId
                }
            }
        });
    } catch (error) {
        next(error);
    }
};
