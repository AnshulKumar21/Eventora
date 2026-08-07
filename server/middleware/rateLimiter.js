/**
 * Rate limiting middleware for Eventora.
 * Prevents abuse and brute-force attacks on sensitive endpoints.
 */

const rateLimit = require('express-rate-limit');

// General API rate limiter — 2000 requests per 15 minutes
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 2000,
    message: {
        success: false,
        message: 'Too many requests from this IP, please try again after 15 minutes.',
    },
    standardHeaders: true,
    legacyHeaders: false,
});

// Auth rate limiter — stricter: 10 attempts per 15 minutes
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10,
    message: {
        success: false,
        message: 'Too many authentication attempts. Please try again after 15 minutes.',
    },
    standardHeaders: true,
    legacyHeaders: false,
});

// OTP rate limiter — 5 OTP requests per 10 minutes
const otpLimiter = rateLimit({
    windowMs: 10 * 60 * 1000, // 10 minutes
    max: 5,
    message: {
        success: false,
        message: 'Too many OTP requests. Please wait 10 minutes before trying again.',
    },
    standardHeaders: true,
    legacyHeaders: false,
});

// Payment rate limiter — 10 payment attempts per 30 minutes
const paymentLimiter = rateLimit({
    windowMs: 30 * 60 * 1000, // 30 minutes
    max: 10,
    message: {
        success: false,
        message: 'Too many payment attempts. Please try again later.',
    },
    standardHeaders: true,
    legacyHeaders: false,
});

module.exports = { apiLimiter, authLimiter, otpLimiter, paymentLimiter };
