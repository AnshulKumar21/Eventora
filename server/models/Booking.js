const mongoose = require('mongoose');
const { BOOKING_STATUS, PAYMENT_STATUS } = require('../config/constants');

const bookingSchema = new mongoose.Schema({
    // ===== Core Fields (existing, preserved) =====
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    status: {
        type: String,
        enum: Object.values(BOOKING_STATUS),
        default: BOOKING_STATUS.PENDING,
    },
    paymentStatus: {
        type: String,
        enum: Object.values(PAYMENT_STATUS),
        default: PAYMENT_STATUS.NOT_PAID,
    },
    amount: { type: Number, required: true, min: 0 },
    bookedAt: { type: Date, default: Date.now },

    // ===== New SaaS Fields =====
    // Payment details
    transactionId: { type: String, default: '' },
    ticketId: { type: String, unique: true, sparse: true },
    invoiceNumber: { type: String, default: '' },
    platformFee: { type: Number, default: 0 },
    hostEarnings: { type: Number, default: 0 },
    paymentMethod: { type: String, default: '' },
    upiId: { type: String, default: '' },

    // Refund
    refundStatus: {
        type: String,
        enum: ['none', 'requested', 'processing', 'refunded', 'declined'],
        default: 'none',
    },
    refundAmount: { type: Number, default: 0 },
    refundedAt: { type: Date },

    // Waitlist
    waitlistPosition: { type: Number, default: 0 },
    promotedFromWaitlist: { type: Boolean, default: false },
    promotedAt: { type: Date },

    // Attendance
    attended: { type: Boolean, default: false },
    checkedInAt: { type: Date },

    // Cancellation
    cancelledAt: { type: Date },
    cancellationReason: { type: String, default: '' },
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});

// Compound index to prevent duplicate active bookings
bookingSchema.index({ userId: 1, eventId: 1 });
bookingSchema.index({ eventId: 1, status: 1 });
bookingSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
