/**
 * Booking Service — Business logic for booking operations.
 */

const Booking = require('../models/Booking');
const Event = require('../models/Event');
const OTP = require('../models/OTP');
const Notification = require('../models/Notification');
const { BOOKING_STATUS, PAYMENT_STATUS, OTP_ACTIONS, PLATFORM_FEE_PERCENTAGE } = require('../config/constants');

const generateInvoiceNumber = () => `INV-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

/**
 * Send booking OTP.
 */
const sendBookingOTP = async (email) => {
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    await OTP.findOneAndDelete({ email, action: OTP_ACTIONS.EVENT_BOOKING });
    await OTP.create({ email, otp, action: OTP_ACTIONS.EVENT_BOOKING });
    return otp;
};

/**
 * Book an event — handles capacity check, duplicate check, waitlist.
 */
const bookEvent = async ({ userId, userEmail, eventId }) => {

    const event = await Event.findById(eventId);
    if (!event) {
        throw { statusCode: 404, message: 'Event not found' };
    }

    if (event.createdBy.toString() === userId.toString()) {
        throw { statusCode: 403, message: 'You cannot register for your own event.' };
    }

    const existingBooking = await Booking.findOne({
        userId,
        eventId,
        status: { $in: [BOOKING_STATUS.PENDING, BOOKING_STATUS.APPROVED, BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.WAITLISTED] },
    });
    if (existingBooking) {
        throw { statusCode: 400, message: 'You already have an active booking for this event' };
    }

    // Calculate financial details
    const platformFee = event.ticketPrice > 0
        ? Math.round(event.ticketPrice * PLATFORM_FEE_PERCENTAGE / 100) : 0;
    const hostEarnings = event.ticketPrice - platformFee;

    let booking;

    if (event.availableSeats <= 0) {
        // Auto-waitlist
        const waitlistPosition = await Booking.countDocuments({
            eventId,
            status: BOOKING_STATUS.WAITLISTED,
        }) + 1;

        booking = await Booking.create({
            userId,
            eventId,
            status: BOOKING_STATUS.WAITLISTED,
            paymentStatus: event.ticketPrice > 0 ? PAYMENT_STATUS.PENDING : PAYMENT_STATUS.NOT_REQUIRED,
            amount: event.ticketPrice,
            platformFee,
            hostEarnings,
            waitlistPosition,
            invoiceNumber: generateInvoiceNumber(),
        });

        // Add to event waitlist
        event.waitlist.push({ user: userId, joinedAt: new Date() });
        await event.save();
    } else {
        // Normal booking
        booking = await Booking.create({
            userId,
            eventId,
            status: BOOKING_STATUS.PENDING,
            paymentStatus: event.ticketPrice > 0 ? PAYMENT_STATUS.PENDING : PAYMENT_STATUS.NOT_REQUIRED,
            amount: event.ticketPrice,
            platformFee,
            hostEarnings,
            invoiceNumber: generateInvoiceNumber(),
        });
    }

    // Notification to Host for New Join Request
    const User = require('../models/User');
    const userObj = await User.findById(userId).select('name');
    await Notification.create({
        recipient: event.createdBy,
        type: 'JOIN_REQUEST',
        title: 'New Join Request',
        message: `${userObj?.name || 'A user'} requested to join ${event.title}.`,
        event: event._id,
        booking: booking._id,
        actionType: 'REVIEW_REQUEST',
        actionUrl: `/host`
    });

    return { booking, isWaitlisted: event.availableSeats <= 0 };
};

/**
 * Approve booking — host approves a pending booking.
 */
const approveBooking = async (bookingId, hostId) => {
    const booking = await Booking.findById(bookingId).populate('eventId');
    if (!booking) {
        throw { statusCode: 404, message: 'Booking not found' };
    }

    if (booking.eventId.createdBy.toString() !== hostId.toString()) {
        throw { statusCode: 403, message: 'Only the host can approve bookings' };
    }

    if (booking.status !== BOOKING_STATUS.PENDING) {
        // Idempotency: If already approved/confirmed, return safely instead of throwing error
        if (booking.status === BOOKING_STATUS.PAYMENT_PENDING || booking.status === BOOKING_STATUS.CONFIRMED) {
            return booking;
        }
        throw { statusCode: 400, message: 'Only pending bookings can be approved' };
    }

    const event = booking.eventId;
    
    // If it's a free event, auto-confirm it
    if (event.ticketPrice === 0) {
        if (event.availableSeats <= 0) {
            throw { statusCode: 400, message: 'No seats available' };
        }
        
        // Atomically decrement seats
        const updatedEvent = await Event.findOneAndUpdate(
            { _id: event._id, availableSeats: { $gte: 1 } },
            { $inc: { availableSeats: -1 } },
            { new: true }
        );

        if (!updatedEvent) {
            throw { statusCode: 400, message: 'Event sold out while confirming the booking' };
        }

        booking.status = BOOKING_STATUS.CONFIRMED;
        booking.paymentStatus = PAYMENT_STATUS.NOT_REQUIRED;
        
        await Notification.create({
            recipient: booking.userId,
            type: 'REQUEST_APPROVED',
            title: 'Request Approved 🎉',
            message: `Your request to join ${event.title} has been approved. Your registration is confirmed.`,
            event: event._id,
            booking: booking._id,
            actionType: 'VIEW_TICKET',
            actionUrl: `/dashboard/bookings/${booking._id}/ticket`
        });
    } else {
        // Paid event, user needs to pay. DO NOT DECREMENT SEATS YET.
        booking.status = BOOKING_STATUS.PAYMENT_PENDING;
        booking.paymentStatus = PAYMENT_STATUS.PENDING;

        await Notification.create({
            recipient: booking.userId,
            type: 'REQUEST_APPROVED',
            title: 'Request Approved 🎉',
            message: `Your request to join ${event.title} has been approved. Complete payment to confirm your seat.`,
            event: event._id,
            booking: booking._id,
            actionType: 'PAY_NOW',
            actionUrl: `/dashboard/bookings/${booking._id}`
        });
    }
    
    await booking.save();
    return booking;
};

/**
 * Reject booking — host rejects a pending booking.
 */
const rejectBooking = async (bookingId, hostId, reason = 'Host rejected the booking request') => {
    const booking = await Booking.findById(bookingId).populate('eventId');
    if (!booking) {
        throw { statusCode: 404, message: 'Booking not found' };
    }

    if (booking.eventId.createdBy.toString() !== hostId.toString()) {
        throw { statusCode: 403, message: 'Only the host can reject bookings' };
    }

    if (booking.status !== BOOKING_STATUS.PENDING) {
        throw { statusCode: 400, message: 'Only pending bookings can be rejected' };
    }

    booking.status = BOOKING_STATUS.REJECTED;
    booking.cancellationReason = reason;
    await booking.save();

    await Notification.create({
        recipient: booking.userId,
        type: 'REQUEST_REJECTED',
        title: 'Join Request Update',
        message: `Your request to join ${booking.eventId.title} was not approved.`,
        event: booking.eventId._id,
        booking: booking._id,
        actionType: 'VIEW_EVENT',
        actionUrl: `/events/${booking.eventId._id}`
    });

    return booking;
};

/**
 * Confirm booking — admin or host confirms.
 */
const confirmBooking = async (bookingId, paymentStatus) => {
    const booking = await Booking.findById(bookingId)
        .populate('userId')
        .populate('eventId');

    if (!booking) {
        throw { statusCode: 404, message: 'Booking not found' };
    }

    if (booking.status === BOOKING_STATUS.CONFIRMED) {
        throw { statusCode: 400, message: 'Booking is already confirmed' };
    }

    const event = await Event.findById(booking.eventId._id);
    if (event.availableSeats <= 0) {
        throw { statusCode: 400, message: 'No seats available to confirm this booking' };
    }

    // Atomically decrement seats to prevent race conditions
    const updatedEvent = await Event.findOneAndUpdate(
        { _id: booking.eventId._id, availableSeats: { $gte: 1 } },
        { $inc: { availableSeats: -1 } },
        { new: true }
    );

    if (!updatedEvent) {
        throw { statusCode: 400, message: 'Event sold out while confirming the booking. Capacity exhausted.' };
    }

    booking.status = BOOKING_STATUS.CONFIRMED;
    if (paymentStatus) {
        booking.paymentStatus = paymentStatus;
    }
    await booking.save();

    // Update user's joined events count
    const User = require('../models/User');
    await User.findByIdAndUpdate(booking.userId._id, { $inc: { totalEventsJoined: 1 } });

    // Create Notification
    await Notification.create({
        recipient: booking.userId._id,
        type: 'REQUEST_APPROVED',
        title: 'Booking Confirmed 🎉',
        message: `Your booking for ${event.title} has been manually confirmed.`,
        event: event._id,
        booking: booking._id,
        actionType: 'VIEW_TICKET',
        actionUrl: `/dashboard/bookings/${booking._id}/ticket`
    });

    return booking;
};

/**
 * Cancel booking — user or admin cancels.
 */
const cancelBooking = async (bookingId, userId, userRole, reason = '') => {
    const booking = await Booking.findById(bookingId);
    if (!booking) {
        throw { statusCode: 404, message: 'Booking not found' };
    }

    if (booking.userId.toString() !== userId && userRole !== 'admin') {
        throw { statusCode: 403, message: 'Not authorized' };
    }

    if (booking.status === BOOKING_STATUS.CANCELLED) {
        throw { statusCode: 400, message: 'Already cancelled' };
    }

    const wasConfirmed = booking.status === BOOKING_STATUS.CONFIRMED;
    const wasWaitlisted = booking.status === BOOKING_STATUS.WAITLISTED;

    booking.status = BOOKING_STATUS.CANCELLED;
    booking.cancelledAt = new Date();
    booking.cancellationReason = reason;
    await booking.save();

    // Restore seat if was confirmed
    if (wasConfirmed) {
        const event = await Event.findById(booking.eventId);
        if (event) {
            event.availableSeats += 1;
            await event.save();

            // Auto-promote first waitlisted user
            await promoteFromWaitlist(booking.eventId);
        }
    }

    // Remove from waitlist if was waitlisted
    if (wasWaitlisted) {
        await Event.findByIdAndUpdate(booking.eventId, {
            $pull: { waitlist: { user: booking.userId } },
        });
    }

    const event = await Event.findById(booking.eventId);
    
    // Create Notification if admin/host cancelled
    if (userRole === 'admin' || userRole === 'host') {
        await Notification.create({
            recipient: booking.userId,
            type: 'SYSTEM',
            title: 'Booking Cancelled',
            message: `Your booking for "${event?.title || 'an event'}" was cancelled.`,
            event: event?._id,
            booking: booking._id,
            actionType: 'VIEW_TICKET',
            actionUrl: `/dashboard/bookings/${booking._id}/ticket`
        });
    } else {
        // User cancelled, notify the host
        if (event) {
            await Notification.create({
                recipient: event.createdBy,
                type: 'SYSTEM',
                title: 'User Cancelled Booking',
                message: `A user has cancelled their booking for "${event.title}".`,
                event: event._id,
                booking: booking._id,
                actionType: 'VIEW_DASHBOARD',
                actionUrl: `/host`
            });
        }
    }

    return booking;
};

/**
 * Auto-promote first user from waitlist when a spot opens.
 */
const promoteFromWaitlist = async (eventId) => {
    const nextInLine = await Booking.findOne({
        eventId,
        status: BOOKING_STATUS.WAITLISTED,
    }).sort({ waitlistPosition: 1 });

    if (nextInLine) {
        nextInLine.status = BOOKING_STATUS.PENDING;
        nextInLine.promotedFromWaitlist = true;
        nextInLine.promotedAt = new Date();
        nextInLine.waitlistPosition = 0;
        await nextInLine.save();

        // Remove from event waitlist
        await Event.findByIdAndUpdate(eventId, {
            $pull: { waitlist: { user: nextInLine.userId } },
        });

        // Notify promoted user
        const event = await Event.findById(eventId);
        await Notification.create({
            recipient: nextInLine.userId,
            type: 'SYSTEM',
            title: 'Waitlist Promoted!',
            message: `Good news! A spot opened up for "${event.title}". Your waitlist status is now pending.`,
            event: event._id,
            booking: nextInLine._id,
            actionType: 'VIEW_TICKET',
            actionUrl: `/dashboard/bookings/${nextInLine._id}/ticket`
        });

        return nextInLine;
    }
    return null;
};

/**
 * Get bookings for a user.
 */
const getUserBookings = async (userId) => {
    return Booking.find({ userId })
        .populate('eventId')
        .sort({ createdAt: -1 });
};

/**
 * Get all bookings (admin).
 */
const getAllBookings = async () => {
    return Booking.find()
        .populate('eventId')
        .populate('userId', 'name email avatar')
        .sort({ createdAt: -1 });
};

/**
 * Get bookings for a specific event (host dashboard).
 */
const getEventBookings = async (eventId, userId, userRole) => {
    const event = await Event.findById(eventId);
    if (!event) {
        throw { statusCode: 404, message: 'Event not found' };
    }

    if (event.createdBy.toString() !== userId && userRole !== 'admin') {
        throw { statusCode: 403, message: 'Not authorized to view bookings for this event' };
    }

    return Booking.find({ eventId })
        .populate('userId', 'name email avatar')
        .sort({ createdAt: -1 });
};

module.exports = {
    sendBookingOTP,
    bookEvent,
    approveBooking,
    rejectBooking,
    confirmBooking,
    cancelBooking,
    promoteFromWaitlist,
    getUserBookings,
    getAllBookings,
    getEventBookings,
};
