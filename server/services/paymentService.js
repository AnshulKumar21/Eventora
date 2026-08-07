/**
 * Payment Service — Business logic for Cashfree payments.
 */

const axios = require('axios');
const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const Event = require('../models/Event');
const Notification = require('../models/Notification');
const { PAYMENT_STATUS, BOOKING_STATUS } = require('../config/constants');
const { sendPaymentSuccessEmail, sendPaymentFailureEmail } = require('../utils/email');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

const CASHFREE_BASE_URL = "https://sandbox.cashfree.com/pg/orders";

// =========================
// PHONE VALIDATION HELPER
// =========================
const validatePhone = (phone) => {
    if (!phone) return "9999999999";
    phone = phone.toString().trim();
    if (/^[6-9]\d{9}$/.test(phone)) return phone;
    if (/^\+\d{10,15}$/.test(phone)) return phone;
    return "9999999999";
};

/**
 * Create a payment order (Cashfree Order Creation using Axios)
 */
const createOrder = async ({ userId, eventId, bookingId }) => {
    const booking = await Booking.findById(bookingId).populate('userId');
    if (!booking) {
        throw { statusCode: 404, message: 'Booking not found' };
    }
    if (booking.userId._id.toString() !== userId.toString()) {
        throw { statusCode: 403, message: 'Not authorized for this booking' };
    }

    const event = await Event.findById(eventId);
    if (!event) throw { statusCode: 404, message: 'Event not found' };
    if (event.ticketPrice === 0) throw { statusCode: 400, message: 'Event is free, no payment required' };
    if (event.createdBy.toString() === userId.toString()) {
        throw { statusCode: 400, message: 'Host cannot book their own event' };
    }

    if (booking.status === BOOKING_STATUS.CANCELLED || booking.status === BOOKING_STATUS.REJECTED) {
        throw { statusCode: 400, message: 'Booking is cancelled or rejected' };
    }
    if (booking.paymentStatus === PAYMENT_STATUS.PAID || booking.status === BOOKING_STATUS.CONFIRMED) {
        throw { statusCode: 400, message: 'Booking is already paid or confirmed' };
    }
    if (booking.status !== BOOKING_STATUS.APPROVED && booking.status !== BOOKING_STATUS.PAYMENT_PENDING) {
        throw { statusCode: 400, message: 'Booking is not approved for payment' };
    }

    const orderId = `eventora_${bookingId}_${Date.now()}`;

    const orderData = {
        order_id: orderId,
        order_amount: Number(booking.amount),
        order_currency: "INR",
        customer_details: {
            customer_id: booking.userId._id.toString(),
            customer_email: booking.userId?.email || "test@example.com",
            customer_phone: validatePhone(booking.userId?.phone),
            customer_name: booking.userId?.name || "Test User"
        },
        order_meta: {
            return_url: "http://localhost:5173/payment-status?order_id={order_id}"
        }
    };

    console.log("Creating Cashfree order:", orderId);

    const headers = {
        "Content-Type": "application/json",
        "x-client-id": process.env.CASHFREE_APP_ID,
        "x-client-secret": process.env.CASHFREE_SECRET_KEY,
        "x-api-version": "2023-08-01"
    };

    let paymentSessionId = null;

    try {
        const response = await axios.post(
            CASHFREE_BASE_URL,
            orderData,
            { headers }
        );
        
        paymentSessionId = response.data.payment_session_id;

    } catch (error) {
        if (error.response?.status === 500 && error.response?.data?.code === "request_failed") {
            console.warn("Cashfree POST returned 500; checking whether order was created:", orderId);
            
            let recovered = false;
            let attempts = 0;
            const maxAttempts = 2;
            let waitTime = 700;

            while (attempts < maxAttempts && !recovered) {
                await delay(waitTime);
                attempts++;
                try {
                    const recoveryResponse = await axios.get(`${CASHFREE_BASE_URL}/${orderId}`, { headers });
                    if (recoveryResponse.status === 200 && recoveryResponse.data.order_id === orderId && recoveryResponse.data.payment_session_id) {
                        paymentSessionId = recoveryResponse.data.payment_session_id;
                        recovered = true;
                        console.log("Cashfree order recovered successfully:", orderId);
                        console.log("Payment session recovered:", !!paymentSessionId);
                    }
                } catch (recoveryError) {
                    if (recoveryError.response?.status >= 500) {
                        waitTime = 1000;
                        continue;
                    } else {
                        break;
                    }
                }
            }

            if (!recovered) {
                throw { statusCode: 500, message: "Unable to initialize payment. Please try again." };
            }
        } else {
            console.error("Cashfree HTTP Status:", error.response?.status);
            console.error("Cashfree Error Message:", error.message);
            throw { statusCode: 500, message: "Failed to initialize payment gateway" };
        }
    }

    if (!paymentSessionId) {
        throw { statusCode: 500, message: "Unable to initialize payment. Please try again." };
    }

    await Payment.findOneAndUpdate(
        { orderId },
        {
            userId,
            eventId,
            bookingId,
            orderId,
            paymentSessionId,
            amount: booking.amount,
            platformFee: 0,
            hostEarnings: booking.amount,
            status: 'pending'
        },
        { upsert: true, new: true }
    );

    return {
        success: true,
        orderId,
        paymentSessionId,
        amount: Number(booking.amount),
        currency: "INR"
    };
};

/**
 * Verify payment (Server-side verification with Cashfree)
 */
const verifyPayment = async ({ orderId }) => {
    const payment = await Payment.findOne({ orderId });
    if (!payment) {
        throw { statusCode: 404, message: 'Payment order not found' };
    }

    if (payment.status === PAYMENT_STATUS.PAID) {
        return { success: true, message: 'Payment is already processed successfully', payment };
    }

    try {
        // Fetch order from Cashfree using Axios
        const response = await axios.get(`${CASHFREE_BASE_URL}/${orderId}`, {
            headers: {
                "x-client-id": process.env.CASHFREE_APP_ID,
                "x-client-secret": process.env.CASHFREE_SECRET_KEY,
                "x-api-version": "2023-08-01"
            }
        });
        
        const orderStatus = response.data.order_status;
        
        if (orderStatus === 'PAID') {
            // Payment Success
            payment.status = PAYMENT_STATUS.PAID;
            // The payments fetch API in v3 usually returns a list if queried at /payments, but /orders/:orderId gives status
            // CF doesn't provide cf_payment_id at the root level of GET /orders/:order_id, but it's enough to mark PAID.
            payment.transactionId = orderId; 
            payment.paidAt = new Date();
            payment.paymentMessage = 'Transaction Successful';
            await payment.save();

            // Handle Atomic Capacity & Booking Update
            // Atomic check to prevent double-processing on concurrent webhook/verification calls
            const booking = await Booking.findOneAndUpdate(
                { _id: payment.bookingId, paymentStatus: { $ne: PAYMENT_STATUS.PAID } },
                { paymentStatus: PAYMENT_STATUS.PAID, transactionId: payment.transactionId },
                { new: true }
            );

            if (booking) {
                // ATOMIC SEAT CHECK & DECREMENT
                const updatedEvent = await Event.findOneAndUpdate(
                    { _id: booking.eventId, availableSeats: { $gte: 1 } },
                    { $inc: { availableSeats: -1 } },
                    { new: true }
                );

                if (updatedEvent) {
                    // Seat secured!
                    booking.status = BOOKING_STATUS.CONFIRMED;
                    
                    if (!booking.ticketId) {
                        booking.ticketId = 'EVT-' + Math.random().toString(36).substring(2, 10).toUpperCase();
                    }
                    
                    await booking.save();

                    // Notification to User
                    await Notification.create({
                        recipient: booking.userId,
                        type: 'PAYMENT_SUCCESS_USER',
                        title: 'Seat Confirmed 🎟️',
                        message: `Your payment for ${updatedEvent.title} was successful. Your seat is confirmed and your ticket is ready.`,
                        event: updatedEvent._id,
                        booking: booking._id,
                        actionType: 'VIEW_TICKET',
                        actionUrl: `/dashboard/bookings/${booking._id}/ticket`
                    });

                    // Notification to Host
                    const User = require('../models/User');
                    const userObj = await User.findById(booking.userId).select('name');
                    await Notification.create({
                        recipient: updatedEvent.createdBy,
                        type: 'PAYMENT_RECEIVED_HOST',
                        title: 'Payment Received 💰',
                        message: `${userObj?.name || 'A user'} completed payment of ₹${booking.amount} for ${updatedEvent.title}.`,
                        event: updatedEvent._id,
                        booking: booking._id,
                        actionType: 'VIEW_DASHBOARD',
                        actionUrl: `/host`
                    });
                } else {
                    // Edge Case: Paid, but Event Sold Out
                    booking.status = BOOKING_STATUS.WAITLISTED; // Waitlisted
                    await booking.save();

                    // We need to notify user about the refund requirement
                    await Notification.create({
                        recipient: booking.userId,
                        type: 'general',
                        title: 'Waitlist Update',
                        message: `Payment successful, but ${booking.eventId.title || 'the event'} is currently sold out. You have been waitlisted.`,
                        booking: booking._id,
                        actionType: 'VIEW_BOOKING',
                        actionUrl: `/dashboard/bookings/${booking._id}`
                    });
                }
            }

            return { success: true, message: 'Payment successful', payment, bookingStatus: booking?.status };

        } else if (orderStatus === 'ACTIVE') {
            return { success: false, message: 'Payment is pending or incomplete.', status: 'ACTIVE', payment };
        } else {
            // Failed
            payment.status = PAYMENT_STATUS.FAILED;
            payment.paymentMessage = 'Transaction Failed';
            await payment.save();

            await Booking.findByIdAndUpdate(payment.bookingId, {
                paymentStatus: PAYMENT_STATUS.FAILED,
            });

            return { success: false, message: 'Payment failed', payment };
        }

    } catch (error) {
        console.error("Error verifying Cashfree payment:", error.response?.data || error.message);
        throw { statusCode: 500, message: 'Failed to verify payment with Cashfree' };
    }
};

/**
 * Get payment history for a user
 */
const getPaymentHistory = async (userId) => {
    const payments = await Payment.find({ userId })
        .populate('eventId', 'title image date')
        .sort({ createdAt: -1 });
    return payments;
};

module.exports = {
    createOrder,
    verifyPayment,
    getPaymentHistory,
};
