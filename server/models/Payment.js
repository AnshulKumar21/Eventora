const mongoose = require('mongoose');
const { PAYMENT_STATUS } = require('../config/constants');

const paymentSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
    
    orderId: { type: String, required: true, unique: true }, // Cashfree Order ID
    transactionId: { type: String }, // Cashfree Transaction ID (generated on success)
    
    amount: { type: Number, required: true, min: 0 },
    platformFee: { type: Number, default: 0 },
    hostEarnings: { type: Number, default: 0 },
    
    status: {
        type: String,
        enum: Object.values(PAYMENT_STATUS),
        default: PAYMENT_STATUS.PENDING,
    },
    
    paymentMethod: { type: String, default: 'UPI' },
    upiId: { type: String },
    
    // Cashfree specific fields (simulated)
    cfPaymentId: { type: String },
    paymentCurrency: { type: String, default: 'INR' },
    paymentMessage: { type: String },
    
    paidAt: { type: Date },
}, {
    timestamps: true,
});

paymentSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model('Payment', paymentSchema);

