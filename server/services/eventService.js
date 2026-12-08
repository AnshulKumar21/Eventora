/**
 * Event Service — Business logic for event operations.
 */

const Event = require('../models/Event');
const CloudinaryService = require('./cloudinaryService');
const { EVENT_STATUS, PLATFORM_FEE_PERCENTAGE } = require('../config/constants');

const getStartOfToday = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
};

/**
 * Automatically mark active events whose date/endDate has passed as completed.
 */
const syncCompletedEvents = async () => {
    const cutoff = getStartOfToday();
    await Event.updateMany(
        {
            $or: [
                { status: { $in: [EVENT_STATUS.PUBLISHED, EVENT_STATUS.REGISTRATION_OPEN, EVENT_STATUS.REGISTRATION_CLOSED] } },
                { status: { $exists: false } },
            ],
            $and: [
                {
                    $or: [
                        { endDate: { $lt: cutoff } },
                        {
                            $and: [
                                { $or: [{ endDate: { $exists: false } }, { endDate: null }] },
                                { date: { $lt: cutoff } },
                            ],
                        },
                    ],
                },
            ],
        },
        { $set: { status: EVENT_STATUS.COMPLETED } }
    );
};

/**
 * Get events with filters, search, timeframe, and pagination.
 */
const getEvents = async ({ category, search, status, timeframe, eventType, page = 1, limit = 12 }) => {
    await syncCompletedEvents();

    const conditions = [];
    const cutoff = getStartOfToday();

    // Status / timeframe filter
    if (status) {
        conditions.push({ status });
    } else if (timeframe === 'completed') {
        conditions.push({ status: EVENT_STATUS.COMPLETED });
    } else if (timeframe === 'all') {
        conditions.push({
            $or: [
                {
                    status: {
                        $in: [
                            EVENT_STATUS.PUBLISHED,
                            EVENT_STATUS.REGISTRATION_OPEN,
                            EVENT_STATUS.REGISTRATION_CLOSED,
                            EVENT_STATUS.COMPLETED,
                        ],
                    },
                },
                { status: { $exists: false } },
            ],
        });
    } else {
        // Default & timeframe === 'upcoming': only active non-expired events
        conditions.push({
            $or: [
                { status: { $in: [EVENT_STATUS.PUBLISHED, EVENT_STATUS.REGISTRATION_OPEN] } },
                { status: { $exists: false } },
            ],
        });
        conditions.push({
            $or: [
                { endDate: { $gte: cutoff } },
                {
                    $and: [
                        { $or: [{ endDate: { $exists: false } }, { endDate: null }] },
                        { date: { $gte: cutoff } },
                    ],
                },
            ],
        });
    }

    if (category) conditions.push({ category });
    if (eventType) conditions.push({ eventType });
    if (search) {
        conditions.push({
            $or: [
                { title: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } },
                { tags: { $in: [new RegExp(search, 'i')] } },
            ],
        });
    }

    const filters = conditions.length > 0 ? { $and: conditions } : {};

    const skip = (page - 1) * limit;

    const [events, total] = await Promise.all([
        Event.find(filters)
            .populate('createdBy', 'name email avatar username trustScore isOrganizerVerified')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit)),
        Event.countDocuments(filters),
    ]);

    return {
        events,
        pagination: {
            total,
            page: parseInt(page),
            pages: Math.ceil(total / limit),
            hasMore: skip + events.length < total,
        },
    };
};

/**
 * Get event by ID with view count increment.
 */
const getEventById = async (eventId, incrementView = true) => {
    await syncCompletedEvents();
    const event = await Event.findById(eventId)
        .populate('createdBy', 'name email avatar username bio trustScore isOrganizerVerified totalEventsHosted')
        .populate('coHosts.user', 'name email avatar username')
        .populate('waitlist.user', 'name avatar')
        .populate('winnerList.user', 'name avatar');

    if (!event) {
        throw { statusCode: 404, message: 'Event not found' };
    }

    // Increment view count
    if (incrementView) {
        event.viewCount = (event.viewCount || 0) + 1;
        await event.save();
    }

    return event;
};

/**
 * Create a new event. Any verified user can create.
 */
const createEvent = async (eventData, userId) => {
    // Calculate platform fees and host earnings
    const ticketPrice = eventData.ticketPrice || 0;
    const platformFees = ticketPrice > 0 ? Math.round(ticketPrice * PLATFORM_FEE_PERCENTAGE / 100) : 0;
    const hostEarnings = ticketPrice - platformFees;

    const event = await Event.create({
        ...eventData,
        availableSeats: eventData.totalSeats,
        platformFees,
        hostEarnings,
        createdBy: userId,
        // Use date as startDate if startDate not provided (backward compat)
        startDate: eventData.startDate || eventData.date,
        endDate: eventData.endDate || eventData.date,
        status: eventData.status || EVENT_STATUS.PUBLISHED,
    });

    // Increment user's hosted events count
    const User = require('../models/User');
    await User.findByIdAndUpdate(userId, { $inc: { totalEventsHosted: 1 } });

    return event;
};

/**
 * Update event — only owner, co-host, or admin can update.
 */
const updateEvent = async (eventId, updateData, userId, userRole) => {
    const event = await Event.findById(eventId);
    if (!event) {
        throw { statusCode: 404, message: 'Event not found' };
    }

    // Authorization: owner, co-host, or admin
    const isOwner = event.createdBy.toString() === userId;
    const isCoHost = event.coHosts.some(ch => ch.user.toString() === userId && ch.status === 'accepted');
    const isAdmin = userRole === 'admin';

    if (!isOwner && !isCoHost && !isAdmin) {
        throw { statusCode: 403, message: 'Not authorized to update this event' };
    }

    // Recalculate fees if price changed
    if (updateData.ticketPrice !== undefined && updateData.ticketPrice !== event.ticketPrice) {
        updateData.platformFees = updateData.ticketPrice > 0
            ? Math.round(updateData.ticketPrice * PLATFORM_FEE_PERCENTAGE / 100) : 0;
        updateData.hostEarnings = updateData.ticketPrice - updateData.platformFees;
    }

    // Delete old image if a new one is provided and differs
    if (updateData.imagePublicId && updateData.imagePublicId !== event.imagePublicId) {
        if (event.imagePublicId) {
            await CloudinaryService.deleteByPublicId(event.imagePublicId);
        } else if (event.image) {
            // Fallback for legacy events without public_id
            await CloudinaryService.deleteFileByUrl(event.image);
        }
    }

    // Enforce Capacity Rules
    if (updateData.totalSeats !== undefined && Number(updateData.totalSeats) !== event.totalSeats) {
        const Booking = require('../models/Booking');
        const confirmedRegistrations = await Booking.countDocuments({
            eventId: event._id,
            status: 'confirmed'
        });
        
        const newTotalSeats = Number(updateData.totalSeats);
        if (newTotalSeats < confirmedRegistrations) {
            throw { statusCode: 400, message: `Cannot reduce capacity below ${confirmedRegistrations} confirmed registrations.` };
        }

        const capacityDifference = newTotalSeats - event.totalSeats;
        updateData.availableSeats = event.availableSeats + capacityDifference;
        
        if (updateData.availableSeats < 0) updateData.availableSeats = 0;
    }

    const updatedEvent = await Event.findByIdAndUpdate(eventId, updateData, { new: true, runValidators: true });
    return updatedEvent;
};

/**
 * Delete event — only owner or admin.
 */
const deleteEvent = async (eventId, userId, userRole) => {
    const event = await Event.findById(eventId);
    if (!event) {
        throw { statusCode: 404, message: 'Event not found' };
    }

    const isOwner = event.createdBy.toString() === userId;
    const isAdmin = userRole === 'admin';

    if (!isOwner && !isAdmin) {
        throw { statusCode: 403, message: 'Not authorized to delete this event' };
    }

    // Delete event image from Cloudinary
    if (event.imagePublicId) {
        await CloudinaryService.deleteByPublicId(event.imagePublicId);
    } else if (event.image) {
        // Fallback for legacy events
        await CloudinaryService.deleteFileByUrl(event.image);
    }

    await Event.findByIdAndDelete(eventId);
    return true;
};

/**
 * Update event status.
 */
const updateEventStatus = async (eventId, newStatus, userId, userRole) => {
    const event = await Event.findById(eventId);
    if (!event) {
        throw { statusCode: 404, message: 'Event not found' };
    }

    const isOwner = event.createdBy.toString() === userId;
    const isAdmin = userRole === 'admin';

    if (!isOwner && !isAdmin) {
        throw { statusCode: 403, message: 'Not authorized to change event status' };
    }

    event.status = newStatus;
    await event.save();
    return event;
};

/**
 * Get events created by a specific user (for host dashboard).
 */
const getEventsByHost = async (userId) => {
    await syncCompletedEvents();
    const events = await Event.find({ createdBy: userId })
        .sort({ createdAt: -1 });
    return events;
};

/**
 * Get trending events (most views + bookmarks in recent time).
 */
const getTrendingEvents = async (limit = 6) => {
    await syncCompletedEvents();
    const events = await Event.find({
        $or: [
            { status: { $in: [EVENT_STATUS.PUBLISHED, EVENT_STATUS.REGISTRATION_OPEN] } },
            { status: { $exists: false } },
        ],
        date: { $gte: getStartOfToday() },
    })
        .populate('createdBy', 'name avatar username')
        .sort({ viewCount: -1, bookmarkCount: -1 })
        .limit(limit);
    return events;
};

/**
 * Get latest events.
 */
const getLatestEvents = async (limit = 6) => {
    await syncCompletedEvents();
    const events = await Event.find({
        $or: [
            { status: { $in: [EVENT_STATUS.PUBLISHED, EVENT_STATUS.REGISTRATION_OPEN] } },
            { status: { $exists: false } },
        ],
        date: { $gte: getStartOfToday() },
    })
        .populate('createdBy', 'name avatar username')
        .sort({ createdAt: -1 })
        .limit(limit);
    return events;
};

module.exports = {
    getEvents,
    getEventById,
    createEvent,
    updateEvent,
    deleteEvent,
    updateEventStatus,
    getEventsByHost,
    getTrendingEvents,
    getLatestEvents,
};
