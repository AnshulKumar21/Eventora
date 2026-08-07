/**
 * Payment Controller
 */

const paymentService = require('../services/paymentService');

/**
 * POST /api/payments/create-order
 */
exports.createOrder = async (req, res, next) => {
    try {
        const { eventId, bookingId, amount, platformFee, hostEarnings } = req.body;
        const result = await paymentService.createOrder({
            userId: req.user.id,
            eventId,
            bookingId,
            amount,
            platformFee: platformFee || 0,
            hostEarnings: hostEarnings || amount,
        });

        res.status(201).json({ success: true, ...result });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message });
        }
        next(error);
    }
};

/**
 * POST /api/payments/verify
 */
exports.verifyPayment = async (req, res, next) => {
    try {
        const { orderId } = req.body;
        
        if (!orderId) {
            return res.status(400).json({ success: false, message: 'Order ID is required' });
        }

        const result = await paymentService.verifyPayment({ orderId });

        res.json(result);
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message });
        }
        next(error);
    }
};

/**
 * GET /api/payments/history
 */
exports.getPaymentHistory = async (req, res, next) => {
    try {
        const payments = await paymentService.getPaymentHistory(req.user.id);
        res.json({ success: true, payments });
    } catch (error) {
        next(error);
    }
};
