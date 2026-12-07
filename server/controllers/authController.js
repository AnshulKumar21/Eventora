/**
 * Auth Controller — Thin controller delegating to authService.
 * Handles HTTP request/response, delegates business logic to service.
 */

const authService = require('../services/authService');
const { sendOTPEmail, sendPasswordResetEmail, sendWelcomeEmail } = require('../utils/email');

/**
 * POST /api/auth/register
 */
exports.register = async (req, res, next) => {
    try {
        const { name, email, password } = req.body;
        const { user, otp } = await authService.registerUser({ name, email, password });

        await sendOTPEmail(email, otp, 'account_verification');

        res.status(201).json({
            success: true,
            message: 'OTP sent to email. Please verify.',
            email: user.email,
        });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message });
        }
        next(error);
    }
};

/**
 * POST /api/auth/login
 */
exports.login = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const result = await authService.loginUser({ email, password });

        if (result.needsVerification) {
            await sendOTPEmail(result.email, result.otp, 'account_verification');
            return res.status(403).json({
                success: false,
                message: 'Account not verified',
                needsVerification: true,
                email: result.email,
            });
        }

        res.json({
            success: true,
            _id: result.user._id,
            name: result.user.name,
            email: result.user.email,
            role: result.user.role,
            avatar: result.user.avatar,
            username: result.user.username,
            token: result.token,
        });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message });
        }
        next(error);
    }
};

/**
 * POST /api/auth/verify-otp
 */
exports.verifyOTP = async (req, res, next) => {
    try {
        const { email, otp } = req.body;
        const result = await authService.verifyAccountOTP({ email, otp });

        res.json({
            success: true,
            _id: result.user._id,
            name: result.user.name,
            email: result.user.email,
            role: result.user.role,
            avatar: result.user.avatar,
            username: result.user.username,
            token: result.token,
        });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message });
        }
        next(error);
    }
};

/**
 * POST /api/auth/forgot-password
 */
exports.forgotPassword = async (req, res, next) => {
    try {
        const { email } = req.body;
        const { otp, user } = await authService.forgotPassword({ email });

        const emailSent = await sendPasswordResetEmail(email, otp);
        if (!emailSent) {
            return res.status(502).json({
                success: false,
                message: 'Failed to send OTP email. Please verify email server credentials.',
            });
        }

        res.json({
            success: true,
            message: 'Password reset OTP sent to your email',
            email,
        });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message });
        }
        next(error);
    }
};

/**
 * POST /api/auth/reset-password
 */
exports.resetPassword = async (req, res, next) => {
    try {
        const { email, otp, newPassword } = req.body;
        const result = await authService.resetPassword({ email, otp, newPassword });

        res.json({
            success: true,
            message: 'Password has been reset successfully.',
            _id: result.user._id,
            name: result.user.name,
            email: result.user.email,
            role: result.user.role,
            avatar: result.user.avatar,
            username: result.user.username,
            token: result.token,
        });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message });
        }
        next(error);
    }
};

/**
 * PUT /api/auth/change-password (authenticated)
 */
exports.changePassword = async (req, res, next) => {
    try {
        const { currentPassword, newPassword } = req.body;
        await authService.changePassword({
            userId: req.user.id,
            currentPassword,
            newPassword,
        });

        res.json({
            success: true,
            message: 'Password changed successfully',
        });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message });
        }
        next(error);
    }
};

/**
 * DELETE /api/auth/delete-account (authenticated)
 */
exports.deleteAccount = async (req, res, next) => {
    try {
        const { password } = req.body;
        await authService.deleteAccount({ userId: req.user.id, password });

        res.json({
            success: true,
            message: 'Account deleted successfully',
        });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message });
        }
        next(error);
    }
};

/**
 * POST /api/auth/resend-otp
 */
exports.resendOTP = async (req, res, next) => {
    try {
        const { email } = req.body;
        const { otp } = await authService.resendOTP({ email });

        const emailSent = await sendOTPEmail(email, otp, 'account_verification');
        if (!emailSent) {
            return res.status(502).json({
                success: false,
                message: 'Failed to send OTP email. Please verify email server credentials.',
            });
        }

        res.json({
            success: true,
            message: 'OTP resent to your email',
        });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message });
        }
        next(error);
    }
};

/**
 * GET /api/auth/me (authenticated) — Get current user
 */
exports.getMe = async (req, res, next) => {
    try {
        res.json({
            success: true,
            user: {
                _id: req.user._id,
                name: req.user.name,
                email: req.user.email,
                role: req.user.role,
                avatar: req.user.avatar,
                username: req.user.username,
                bio: req.user.bio,
                location: req.user.location,
                interests: req.user.interests,
                isVerified: req.user.isVerified,
                isOrganizerVerified: req.user.isOrganizerVerified,
                trustScore: req.user.trustScore,
                badges: req.user.badges,
                totalEventsHosted: req.user.totalEventsHosted,
                totalEventsJoined: req.user.totalEventsJoined,
            },
        });
    } catch (error) {
        next(error);
    }
};
