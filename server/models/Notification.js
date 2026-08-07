const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
    recipient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    type: {
        type: String,
        enum: [
            'JOIN_REQUEST',
            'REQUEST_APPROVED',
            'REQUEST_REJECTED',
            'PAYMENT_SUCCESS_USER',
            'PAYMENT_RECEIVED_HOST',
            'TICKET_READY',
            'EVENT_REMINDER',
            'EVENT_UPDATED',
            'EVENT_CANCELLED',
            'SYSTEM',
            'general'
        ],
        required: true
    },
    title: {
        type: String,
        required: true
    },
    message: {
        type: String,
        required: true
    },
    event: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Event'
    },
    booking: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Booking'
    },
    isRead: {
        type: Boolean,
        default: false
    },
    actionType: {
        type: String
    },
    actionUrl: {
        type: String
    }
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);
