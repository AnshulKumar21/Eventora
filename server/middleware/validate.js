/**
 * Input validation middleware using express-validator.
 * Provides reusable validation chains for all API endpoints.
 */

const { body, param, query, validationResult } = require('express-validator');

/**
 * Middleware to check validation results and return errors.
 */
const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: 'Validation failed',
            errors: errors.array().map(err => ({
                field: err.path,
                message: err.msg,
            })),
        });
    }
    next();
};

// ===================== AUTH VALIDATIONS =====================

const validateRegister = [
    body('name')
        .trim()
        .notEmpty().withMessage('Name is required')
        .isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters'),
    body('email')
        .trim()
        .notEmpty().withMessage('Email is required')
        .isEmail().withMessage('Please provide a valid email')
        .normalizeEmail(),
    body('password')
        .notEmpty().withMessage('Password is required')
        .isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
        .matches(/\d/).withMessage('Password must contain at least one number'),
    handleValidationErrors,
];

const validateLogin = [
    body('email')
        .trim()
        .notEmpty().withMessage('Email is required')
        .isEmail().withMessage('Please provide a valid email')
        .normalizeEmail(),
    body('password')
        .notEmpty().withMessage('Password is required'),
    handleValidationErrors,
];

const validateOTP = [
    body('email')
        .trim()
        .notEmpty().withMessage('Email is required')
        .isEmail().withMessage('Please provide a valid email')
        .normalizeEmail(),
    body('otp')
        .trim()
        .notEmpty().withMessage('OTP is required')
        .isLength({ min: 6, max: 6 }).withMessage('OTP must be exactly 6 digits')
        .isNumeric().withMessage('OTP must contain only numbers'),
    handleValidationErrors,
];

const validateForgotPassword = [
    body('email')
        .trim()
        .notEmpty().withMessage('Email is required')
        .isEmail().withMessage('Please provide a valid email')
        .normalizeEmail(),
    handleValidationErrors,
];

const validateResetPassword = [
    body('email')
        .trim()
        .notEmpty().withMessage('Email is required')
        .isEmail().withMessage('Please provide a valid email')
        .normalizeEmail(),
    body('otp')
        .trim()
        .notEmpty().withMessage('OTP is required')
        .isLength({ min: 6, max: 6 }).withMessage('OTP must be exactly 6 digits'),
    body('newPassword')
        .notEmpty().withMessage('New password is required')
        .isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
        .matches(/\d/).withMessage('Password must contain at least one number'),
    handleValidationErrors,
];

const validateChangePassword = [
    body('currentPassword')
        .notEmpty().withMessage('Current password is required'),
    body('newPassword')
        .notEmpty().withMessage('New password is required')
        .isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
        .matches(/\d/).withMessage('Password must contain at least one number'),
    handleValidationErrors,
];

// ===================== EVENT VALIDATIONS =====================

const validateCreateEvent = [
    body('title')
        .trim()
        .notEmpty().withMessage('Title is required')
        .isLength({ min: 3, max: 150 }).withMessage('Title must be 3-150 characters'),
    body('description')
        .trim()
        .notEmpty().withMessage('Description is required')
        .isLength({ min: 10, max: 5000 }).withMessage('Description must be 10-5000 characters'),
    body('category')
        .trim()
        .notEmpty().withMessage('Category is required'),
    body('startDate')
        .notEmpty().withMessage('Start date is required')
        .isISO8601().withMessage('Invalid start date format'),
    body('endDate')
        .notEmpty().withMessage('End date is required')
        .isISO8601().withMessage('Invalid end date format')
        .custom((value, { req }) => {
            if (new Date(value) < new Date(req.body.startDate)) {
                throw new Error('End time cannot be before start time');
            }
            return true;
        }),
    body('registrationDeadline')
        .notEmpty().withMessage('Registration deadline is required')
        .isISO8601().withMessage('Invalid registration deadline format')
        .custom((value, { req }) => {
            if (new Date(value) > new Date(req.body.startDate)) {
                throw new Error('Registration deadline cannot be after event start');
            }
            return true;
        }),
    body('eventType')
        .notEmpty().withMessage('Event type is required')
        .isIn(['online', 'offline']).withMessage('Invalid event type'),
    body('venue.name')
        .if(body('eventType').equals('offline'))
        .trim().notEmpty().withMessage('Venue / Place Name is required for offline events'),
    body('venue.addressLine1')
        .if(body('eventType').equals('offline'))
        .trim().notEmpty().withMessage('Address Line 1 is required for offline events'),
    body('venue.locality')
        .if(body('eventType').equals('offline'))
        .trim().notEmpty().withMessage('Area / Locality is required for offline events'),
    body('venue.city')
        .if(body('eventType').equals('offline'))
        .trim().notEmpty().withMessage('City is required for offline events'),
    body('venue.state')
        .if(body('eventType').equals('offline'))
        .trim().notEmpty().withMessage('State is required for offline events'),
    body('venue.country')
        .if(body('eventType').equals('offline'))
        .trim().notEmpty().withMessage('Country is required for offline events'),
    body('venue.zipCode')
        .if(body('eventType').equals('offline'))
        .trim().notEmpty().withMessage('PIN / Postal Code is required for offline events'),
    body('totalSeats')
        .notEmpty().withMessage('Total seats is required')
        .isInt({ min: 1, max: 100000 }).withMessage('Total seats must be greater than 0'),
    body('ticketPrice')
        .notEmpty().withMessage('Ticket price is required')
        .isFloat({ min: 0 }).withMessage('Ticket price cannot be negative'),
    handleValidationErrors,
];

// ===================== BOOKING VALIDATIONS =====================

const validateBooking = [
    body('eventId')
        .notEmpty().withMessage('Event ID is required')
        .isMongoId().withMessage('Invalid event ID'),
    handleValidationErrors,
];

// ===================== PROFILE VALIDATIONS =====================

const validateProfileUpdate = [
    body('name')
        .optional()
        .trim()
        .isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters'),
    body('username')
        .optional()
        .trim()
        .isLength({ min: 3, max: 30 }).withMessage('Username must be 3-30 characters')
        .matches(/^[a-zA-Z0-9_]+$/).withMessage('Username can only contain letters, numbers, and underscores'),
    body('bio')
        .optional()
        .trim()
        .isLength({ max: 500 }).withMessage('Bio must be under 500 characters'),
    body('location')
        .optional()
        .trim()
        .isLength({ max: 100 }).withMessage('Location must be under 100 characters'),
    body('website')
        .optional()
        .trim()
        .isURL().withMessage('Please provide a valid URL'),
    handleValidationErrors,
];

// ===================== PARAM VALIDATIONS =====================

const validateMongoId = [
    param('id')
        .isMongoId().withMessage('Invalid ID format'),
    handleValidationErrors,
];

module.exports = {
    handleValidationErrors,
    validateRegister,
    validateLogin,
    validateOTP,
    validateForgotPassword,
    validateResetPassword,
    validateChangePassword,
    validateCreateEvent,
    validateBooking,
    validateProfileUpdate,
    validateMongoId,
};
