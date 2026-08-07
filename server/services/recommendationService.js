const Booking = require('../models/Booking');
const User = require('../models/User');
const Event = require('../models/Event');
const { BOOKING_STATUS, EVENT_STATUS } = require('../config/constants');

/**
 * Get personalized event recommendations for a user based on their history
 * This is a deterministic scoring system that does NOT rely on Gemini
 */
const getRecommendations = async (userId) => {
    // 1. Fetch user data (bookmarks and interests)
    const user = await User.findById(userId).populate('bookmarks', 'category eventType tags title');
    
    // 2. Fetch user's confirmed bookings
    const bookings = await Booking.find({
        userId,
        status: { $in: [BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.APPROVED] }
    }).populate('eventId', 'category eventType tags title');

    // Compile user history events
    const historyEvents = [];
    
    if (user && user.bookmarks) {
        user.bookmarks.forEach(event => historyEvents.push(event));
    }
    
    if (bookings) {
        bookings.forEach(booking => {
            if (booking.eventId) {
                historyEvents.push(booking.eventId);
            }
        });
    }

    // Extract preferred signals
    const categoryCounts = {};
    const eventTypeCounts = {};
    const tagCounts = {};
    const bookedEventIds = new Set();
    
    // Always exclude events the user already booked
    bookings.forEach(booking => {
        if (booking.eventId) {
            bookedEventIds.add(booking.eventId._id.toString());
        }
    });

    historyEvents.forEach(event => {
        if (event.category) {
            categoryCounts[event.category] = (categoryCounts[event.category] || 0) + 1;
        }
        if (event.eventType) {
            eventTypeCounts[event.eventType] = (eventTypeCounts[event.eventType] || 0) + 1;
        }
        if (event.tags && Array.isArray(event.tags)) {
            event.tags.forEach(tag => {
                tagCounts[tag] = (tagCounts[tag] || 0) + 1;
            });
        }
    });

    // Sort to find top preferences from history
    const topCategories = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1]).map(e => e[0]);
    const topEventType = Object.entries(eventTypeCounts).sort((a, b) => b[1] - a[1]).map(e => e[0])[0]; // Most frequent type

    // User's explicit interests (from profile)
    const userInterests = (user && user.interests) ? user.interests : [];

    // Query available upcoming events
    // Must not be created by the current user, must be published, available seats > 0, date > now
    const now = new Date();
    
    const availableEvents = await Event.find({
        createdBy: { $ne: userId },
        status: EVENT_STATUS.PUBLISHED,
        availableSeats: { $gt: 0 },
        $or: [
            { date: { $gt: now } },
            { startDate: { $gt: now } }
        ]
    })
    .populate('createdBy', 'name username avatar')
    .lean();

    // If no history (Cold Start) or just in general, we need a fallback/baseline score
    // Fallback: simply sort by availableSeats, or date closest to now
    let scoredEvents = availableEvents.map(event => {
        let score = 0;
        let reason = "Popular upcoming event";

        // Exclude already booked
        if (bookedEventIds.has(event._id.toString())) {
            return { event, score: -1, reason: "" }; // Will filter out
        }

        const isColdStart = historyEvents.length === 0 && userInterests.length === 0;

        if (!isColdStart) {
            let matchedCategory = false;
            let matchedType = false;
            let matchedTags = 0;

            // Score User Interests (Strongest Signal)
            if (userInterests.includes(event.category)) {
                score += 100; // Very high priority for explicit interests
                matchedCategory = true;
                reason = `Matches your interest in ${event.category}`;
            }

            // Score Category from History (Strong Signal)
            if (!matchedCategory && topCategories.includes(event.category)) {
                // Higher score if it's their #1 category
                if (event.category === topCategories[0]) {
                    score += 50;
                } else {
                    score += 30;
                }
                matchedCategory = true;
                reason = `Because you like ${event.category} events`;
            }

            // Score Event Type (Medium Signal)
            if (topEventType && event.eventType === topEventType) {
                score += 20;
                matchedType = true;
                if (!matchedCategory) {
                    reason = `Based on your preference for ${event.eventType} events`;
                }
            }

            // Score Tags (Weak Signal)
            if (event.tags && Array.isArray(event.tags)) {
                event.tags.forEach(tag => {
                    if (tagCounts[tag]) {
                        score += (tagCounts[tag] * 5); // +5 per frequency count
                        matchedTags++;
                    }
                });
                if (!matchedCategory && !matchedType && matchedTags > 0) {
                    reason = "Similar to events you saved";
                }
            }
        }

        // Add a tiny time-based boost (sooner events rank slightly higher among tied scores)
        const daysAway = (new Date(event.date) - now) / (1000 * 60 * 60 * 24);
        if (daysAway < 7) {
            score += 5;
        }

        return { event, score, reason };
    });

    // Filter out excluded (-1)
    scoredEvents = scoredEvents.filter(se => se.score >= 0);

    // Sort by score descending, then by date ascending (closest first)
    scoredEvents.sort((a, b) => {
        if (b.score !== a.score) {
            return b.score - a.score;
        }
        return new Date(a.event.date) - new Date(b.event.date);
    });

    // Return top 6
    const top6 = scoredEvents.slice(0, 6);

    // Format response
    return top6.map(se => ({
        ...se.event,
        recommendationReason: se.reason
    }));
};

module.exports = {
    getRecommendations
};
