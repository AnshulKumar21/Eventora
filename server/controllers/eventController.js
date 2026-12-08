/**
 * Event Controller — Thin controller delegating to eventService.
 */

const eventService = require('../services/eventService');
const recommendationService = require('../services/recommendationService');

/**
 * GET /api/events
 */
exports.getEvents = async (req, res, next) => {
    try {
        const { category, search, status, timeframe, eventType, page, limit } = req.query;
        const result = await eventService.getEvents({ category, search, status, timeframe, eventType, page, limit });

        // Backward compatible: return array directly if no pagination params
        if (!page && !limit) {
            return res.json(result.events);
        }

        res.json({
            success: true,
            ...result,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/events/trending
 */
exports.getTrendingEvents = async (req, res, next) => {
    try {
        const events = await eventService.getTrendingEvents(parseInt(req.query.limit) || 6);
        res.json({ success: true, events });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/events/latest
 */
exports.getLatestEvents = async (req, res, next) => {
    try {
        const events = await eventService.getLatestEvents(parseInt(req.query.limit) || 6);
        res.json({ success: true, events });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/events/recommended
 */
exports.getRecommendedEvents = async (req, res, next) => {
    try {
        const recommendations = await recommendationService.getRecommendations(req.user.id);
        res.json({ success: true, events: recommendations });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/events/my-events (host dashboard)
 */
exports.getMyEvents = async (req, res, next) => {
    try {
        const events = await eventService.getEventsByHost(req.user.id);
        res.json({ success: true, events });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/events/:id
 */
exports.getEventById = async (req, res, next) => {
    try {
        const event = await eventService.getEventById(req.params.id);
        res.json(event);
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message });
        }
        next(error);
    }
};

/**
 * POST /api/events — Any verified user can create.
 */
exports.createEvent = async (req, res, next) => {
    try {
        const event = await eventService.createEvent(req.body, req.user.id);
        res.status(201).json({ success: true, event });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message });
        }
        next(error);
    }
};

/**
 * PUT /api/events/:id
 */
exports.updateEvent = async (req, res, next) => {
    try {
        const event = await eventService.updateEvent(
            req.params.id,
            req.body,
            req.user.id,
            req.user.role
        );
        res.json({ success: true, event });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message });
        }
        next(error);
    }
};

/**
 * DELETE /api/events/:id
 */
exports.deleteEvent = async (req, res, next) => {
    try {
        await eventService.deleteEvent(req.params.id, req.user.id, req.user.role);
        res.json({ success: true, message: 'Event deleted successfully' });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message });
        }
        next(error);
    }
};

/**
 * PATCH /api/events/:id/status
 */
exports.updateEventStatus = async (req, res, next) => {
    try {
        const { status } = req.body;
        const event = await eventService.updateEventStatus(
            req.params.id,
            status,
            req.user.id,
            req.user.role
        );
        res.json({ success: true, event });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message });
        }
        next(error);
    }
};
