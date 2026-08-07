const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { USER_ROLES } = require('../config/constants');

/**
 * Protect routes — verifies JWT token and attaches user to request.
 */
const protect = async (req, res, next) => {
    let token = req.headers.authorization;
    if (token && token.startsWith('Bearer')) {
        try {
            token = token.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            req.user = await User.findById(decoded.id).select('-password');
            if (!req.user) {
                return res.status(401).json({ success: false, message: 'Not authorized, user not found' });
            }
            next();
        } catch (error) {
            if (error.name === 'TokenExpiredError') {
                return res.status(401).json({ success: false, message: 'Token expired. Please log in again.' });
            }
            res.status(401).json({ success: false, message: 'Not authorized, token failed' });
        }
    } else {
        res.status(401).json({ success: false, message: 'Not authorized, no token' });
    }
};

/**
 * Admin-only middleware (backward compatible with existing code).
 */
const admin = (req, res, next) => {
    if (req.user && req.user.role === USER_ROLES.ADMIN) {
        next();
    } else {
        res.status(403).json({ success: false, message: 'Not authorized as an admin' });
    }
};

/**
 * Role-based authorization — accepts multiple roles.
 * Usage: authorize('admin', 'user')
 */
const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Not authorized' });
        }
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: `Role '${req.user.role}' is not authorized to access this resource`,
            });
        }
        next();
    };
};

/**
 * Optional auth — attaches user if token exists, but doesn't block if absent.
 * Useful for endpoints that behave differently for logged-in vs anonymous users.
 */
const optionalAuth = async (req, res, next) => {
    let token = req.headers.authorization;
    if (token && token.startsWith('Bearer')) {
        try {
            token = token.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            req.user = await User.findById(decoded.id).select('-password');
        } catch (error) {
            // Token invalid/expired — proceed without user
            req.user = null;
        }
    }
    next();
};

/**
 * Verified-only middleware — ensures user's email is verified.
 */
const verifiedOnly = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ success: false, message: 'Not authorized' });
    }
    if (!req.user.isVerified) {
        return res.status(403).json({ success: false, message: 'Please verify your email before performing this action' });
    }
    next();
};

module.exports = { protect, admin, authorize, optionalAuth, verifiedOnly };
