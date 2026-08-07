const express = require('express');
const router = express.Router();
const {
    register, login, verifyOTP,
    forgotPassword, resetPassword, changePassword,
    deleteAccount, resendOTP, getMe
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { validateRegister, validateLogin, validateOTP, validateForgotPassword, validateResetPassword, validateChangePassword } = require('../middleware/validate');
const { authLimiter, otpLimiter } = require('../middleware/rateLimiter');

// Public routes
router.post('/register', authLimiter, validateRegister, register);
router.post('/login', authLimiter, validateLogin, login);
router.post('/verify-otp', otpLimiter, validateOTP, verifyOTP);
router.post('/forgot-password', otpLimiter, validateForgotPassword, forgotPassword);
router.post('/reset-password', authLimiter, validateResetPassword, resetPassword);
router.post('/resend-otp', otpLimiter, resendOTP);

// Protected routes
router.get('/me', protect, getMe);
router.put('/change-password', protect, validateChangePassword, changePassword);
router.delete('/delete-account', protect, deleteAccount);

module.exports = router;
