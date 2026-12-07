/**
 * Auth Service — Business logic for authentication operations.
 * Controllers delegate to this service to keep them thin.
 */

const User = require('../models/User');
const OTP = require('../models/OTP');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { OTP_ACTIONS } = require('../config/constants');

const OTP_TTL_MS = 4 * 60 * 1000; // 4 minutes

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

const generateToken = (id, role) => {
    return jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

const generateInvoiceNumber = () => {
    return `EVT-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
};

/**
 * Register a new user.
 */
const registerUser = async ({ name, email, password }) => {
    const cleanEmail = normalizeEmail(email);
    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
        throw { statusCode: 400, message: 'User already exists with this email' };
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
        name,
        email: cleanEmail,
        password: hashedPassword,
        role: 'user',
        isVerified: false,
    });

    const otp = generateOTP();
    await OTP.findOneAndDelete({ email: cleanEmail, action: OTP_ACTIONS.ACCOUNT_VERIFICATION });
    await OTP.create({ email: cleanEmail, otp, action: OTP_ACTIONS.ACCOUNT_VERIFICATION });

    return { user, otp };
};

/**
 * Login user.
 */
const loginUser = async ({ email, password }) => {
    const cleanEmail = normalizeEmail(email);
    const user = await User.findOne({ email: cleanEmail }).select('+password');
    if (!user) {
        throw { statusCode: 400, message: 'Invalid credentials' };
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
        throw { statusCode: 400, message: 'Invalid credentials' };
    }

    if (!user.isVerified && user.role !== 'admin') {
        const otp = generateOTP();
        await OTP.findOneAndDelete({ email: user.email, action: OTP_ACTIONS.ACCOUNT_VERIFICATION });
        await OTP.create({ email: user.email, otp, action: OTP_ACTIONS.ACCOUNT_VERIFICATION });
        return { needsVerification: true, email: user.email, otp };
    }

    // Update last active
    user.lastActive = new Date();
    await user.save();

    return {
        user: {
            _id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            avatar: user.avatar,
            username: user.username,
        },
        token: generateToken(user.id, user.role),
    };
};

/**
 * Verify OTP for account verification.
 */
const verifyAccountOTP = async ({ email, otp }) => {
    const cleanEmail = normalizeEmail(email);
    const validOTP = await OTP.findOne({
        email: cleanEmail,
        otp: String(otp || '').trim(),
        action: OTP_ACTIONS.ACCOUNT_VERIFICATION,
    });
    if (!validOTP || Date.now() - new Date(validOTP.createdAt).getTime() > OTP_TTL_MS) {
        if (validOTP) await OTP.deleteOne({ _id: validOTP._id });
        throw { statusCode: 400, message: 'Invalid or expired OTP' };
    }

    const user = await User.findOneAndUpdate({ email: cleanEmail }, { isVerified: true }, { new: true });
    await OTP.deleteOne({ _id: validOTP._id });

    return {
        user: {
            _id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            avatar: user.avatar,
            username: user.username,
        },
        token: generateToken(user.id, user.role),
    };
};

/**
 * Forgot password — generates OTP for password reset.
 */
const forgotPassword = async ({ email }) => {
    const cleanEmail = normalizeEmail(email);
    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
        throw { statusCode: 404, message: 'No account found with that email address' };
    }

    const otp = generateOTP();
    await OTP.findOneAndDelete({ email: cleanEmail, action: OTP_ACTIONS.PASSWORD_RESET });
    await OTP.create({ email: cleanEmail, otp, action: OTP_ACTIONS.PASSWORD_RESET });

    return { otp, user };
};

/**
 * Reset password using OTP, mark email verified, and return auth session for direct login.
 */
const resetPassword = async ({ email, otp, newPassword }) => {
    const cleanEmail = normalizeEmail(email);
    const validOTP = await OTP.findOne({
        email: cleanEmail,
        otp: String(otp || '').trim(),
        action: OTP_ACTIONS.PASSWORD_RESET,
    });
    if (!validOTP || Date.now() - new Date(validOTP.createdAt).getTime() > OTP_TTL_MS) {
        if (validOTP) await OTP.deleteOne({ _id: validOTP._id });
        throw { statusCode: 400, message: 'Invalid or expired OTP' };
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    const user = await User.findOneAndUpdate(
        { email: cleanEmail },
        { password: hashedPassword, isVerified: true, lastActive: new Date() },
        { new: true }
    );
    await OTP.deleteOne({ _id: validOTP._id });

    return {
        user: {
            _id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            avatar: user.avatar,
            username: user.username,
        },
        token: generateToken(user.id, user.role),
    };
};

/**
 * Change password (authenticated).
 */
const changePassword = async ({ userId, currentPassword, newPassword }) => {
    const user = await User.findById(userId).select('+password');
    if (!user) {
        throw { statusCode: 404, message: 'User not found' };
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
        throw { statusCode: 400, message: 'Current password is incorrect' };
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    return true;
};

/**
 * Delete account (authenticated).
 */
const deleteAccount = async ({ userId, password }) => {
    const user = await User.findById(userId).select('+password');
    if (!user) {
        throw { statusCode: 404, message: 'User not found' };
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
        throw { statusCode: 400, message: 'Password is incorrect' };
    }

    await User.findByIdAndDelete(userId);
    return true;
};

/**
 * Resend OTP for account verification.
 */
const resendOTP = async ({ email }) => {
    const cleanEmail = normalizeEmail(email);
    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
        throw { statusCode: 404, message: 'No account found with that email' };
    }
    if (user.isVerified) {
        throw { statusCode: 400, message: 'Account is already verified' };
    }

    const otp = generateOTP();
    await OTP.findOneAndDelete({ email: cleanEmail, action: OTP_ACTIONS.ACCOUNT_VERIFICATION });
    await OTP.create({ email: cleanEmail, otp, action: OTP_ACTIONS.ACCOUNT_VERIFICATION });

    return { otp };
};

module.exports = {
    generateOTP,
    generateToken,
    generateInvoiceNumber,
    registerUser,
    loginUser,
    verifyAccountOTP,
    forgotPassword,
    resetPassword,
    changePassword,
    deleteAccount,
    resendOTP,
};
