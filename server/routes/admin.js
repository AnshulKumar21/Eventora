const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const { protect } = require('../middleware/auth');

// Middleware to check for admin
const adminOnly = (req, res, next) => {
    if (req.user && req.user.role === 'admin') {
        next();
    } else {
        res.status(403).json({ success: false, message: 'Not authorized as admin' });
    }
};

// @route   GET /api/admin/stats
// @desc    Get dashboard overview stats
// @access  Private/Admin
router.get('/stats', protect, adminOnly, async (req, res) => {
    try {
        const totalUsers = await User.countDocuments({});
        const totalEvents = await Event.countDocuments({});
        const totalBookings = await Booking.countDocuments({});
        
        // Calculate total revenue
        const bookings = await Booking.find({ paymentStatus: 'paid', status: 'confirmed' });
        const totalRevenue = bookings.reduce((sum, booking) => sum + booking.amount, 0);

        // Get 5 most recent bookings
        const recentBookings = await Booking.find({})
            .sort({ createdAt: -1 })
            .limit(5)
            .populate('userId', 'name email avatar')
            .populate('eventId', 'title');

        res.json({
            totalUsers,
            totalEvents,
            totalBookings,
            totalRevenue,
            recentBookings
        });
    } catch (error) {
        console.error('Stats Error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @route   GET /api/admin/users
// @desc    Get all users
// @access  Private/Admin
router.get('/users', protect, adminOnly, async (req, res) => {
    try {
        const users = await User.find({}).select('-password').sort({ createdAt: -1 });
        res.json(users);
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @route   PUT /api/admin/users/:id/status
// @desc    Update user status (suspend/activate)
// @access  Private/Admin
router.put('/users/:id/status', protect, adminOnly, async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ success: false, message: 'User not found' });
        
        user.status = req.body.status; // 'active' or 'suspended'
        await user.save();
        res.json({ success: true, message: 'User status updated', user });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @route   DELETE /api/admin/users/:id
// @desc    Delete user
// @access  Private/Admin
router.delete('/users/:id', protect, adminOnly, async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (user) {
            await user.deleteOne();
            res.json({ success: true, message: 'User removed' });
        } else {
            res.status(404).json({ success: false, message: 'User not found' });
        }
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @route   GET /api/admin/events
// @desc    Get all events
// @access  Private/Admin
router.get('/events', protect, adminOnly, async (req, res) => {
    try {
        const events = await Event.find({})
            .populate('createdBy', 'name email')
            .sort({ createdAt: -1 });
        res.json(events);
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @route   DELETE /api/admin/events/:id
// @desc    Delete event
// @access  Private/Admin
router.delete('/events/:id', protect, adminOnly, async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);
        if (event) {
            await event.deleteOne();
            res.json({ success: true, message: 'Event removed' });
        } else {
            res.status(404).json({ success: false, message: 'Event not found' });
        }
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @route   GET /api/admin/bookings
// @desc    Get all bookings globally
// @access  Private/Admin
router.get('/bookings', protect, adminOnly, async (req, res) => {
    try {
        const bookings = await Booking.find({})
            .populate('userId', 'name email avatar')
            .populate('eventId', 'title date image availableSeats totalSeats')
            .sort({ createdAt: -1 });
        res.json(bookings);
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
