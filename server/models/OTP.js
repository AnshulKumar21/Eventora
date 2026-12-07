const mongoose = require('mongoose');

const otpSchema = new mongoose.Schema({
    email: { type: String, required: true, trim: true, lowercase: true },
    otp: { type: String, required: true, trim: true },
    action: { type: String, enum: ['account_verification', 'event_booking', 'password_reset'], required: true },
    createdAt: { type: Date, default: Date.now, expires: 240 } // OTP expires in 4 minutes
});

module.exports = mongoose.model('OTP', otpSchema);
