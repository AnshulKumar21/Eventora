/**
 * AI Controller — Handles all AI-powered endpoint requests.
 */

const aiService = require('../services/aiService');
const Review = require('../models/Review');

/**
 * POST /api/ai/chatbot
 * Conversational AI assistant
 */
const chatbot = async (req, res) => {
    try {
        const { message, history } = req.body;

        if (!message || !message.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Message is required',
            });
        }

        const reply = await aiService.chatbot(message, history || []);

        res.json({
            success: true,
            reply,
        });
    } catch (error) {
        console.error('AI Chatbot error:', error);
        
        // Detect Gemini Rate Limit (429)
        if (error.status === 429 || error.message?.includes('429')) {
            return res.status(429).json({
                success: false,
                message: 'AI is receiving too many requests right now. Please wait a moment and try again.',
            });
        }

        // Detect Network/Fetch errors
        if (error.message?.includes('fetch failed') || error.cause?.code === 'UND_ERR_CONNECT_TIMEOUT') {
            return res.status(503).json({
                success: false,
                message: 'AI service is unreachable due to a network error. Please try again later.',
            });
        }

        res.status(500).json({
            success: false,
            message: 'AI service temporarily unavailable. Please try again.',
        });
    }
};

/**
 * POST /api/ai/generate-description
 * Generate event description from basic details
 */
const generateDescription = async (req, res) => {
    try {
        const { title, category, eventType, location } = req.body;

        if (!title) {
            return res.status(400).json({
                success: false,
                message: 'Event title is required',
            });
        }

        const description = await aiService.generateDescription({
            title,
            category,
            eventType,
            location,
        });

        res.json({
            success: true,
            description,
        });
    } catch (error) {
        console.error('AI Generate Description error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to generate description. Please try again.',
        });
    }
};

/**
 * POST /api/ai/generate-agenda
 * Generate event agenda/schedule
 */
const generateAgenda = async (req, res) => {
    try {
        const { title, category, description, duration } = req.body;

        if (!title) {
            return res.status(400).json({
                success: false,
                message: 'Event title is required',
            });
        }

        const agenda = await aiService.generateAgenda({
            title,
            category,
            description,
            duration,
        });

        res.json({
            success: true,
            agenda,
        });
    } catch (error) {
        console.error('AI Generate Agenda error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to generate agenda. Please try again.',
        });
    }
};

/**
 * POST /api/ai/generate-faqs
 * Generate event FAQs
 */
const generateFAQs = async (req, res) => {
    try {
        const { title, category, description, ticketPrice, eventType, location } = req.body;

        if (!title) {
            return res.status(400).json({
                success: false,
                message: 'Event title is required',
            });
        }

        const faqs = await aiService.generateFAQs({
            title,
            category,
            description,
            ticketPrice,
            eventType,
            location,
        });

        res.json({
            success: true,
            faqs,
        });
    } catch (error) {
        console.error('AI Generate FAQs error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to generate FAQs. Please try again.',
        });
    }
};

/**
 * POST /api/ai/smart-search
 * Convert natural language to search filters
 */
const smartSearch = async (req, res) => {
    try {
        const { query } = req.body;

        if (!query || !query.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Search query is required',
            });
        }

        const filters = await aiService.smartSearch(query);

        res.json({
            success: true,
            filters,
            originalQuery: query,
        });
    } catch (error) {
        console.error('AI Smart Search error:', error);
        res.status(500).json({
            success: false,
            message: 'Smart search failed. Please try a regular search.',
        });
    }
};

/**
 * POST /api/ai/review-summary/:eventId
 * Summarize reviews for an event
 */
const summarizeReviews = async (req, res) => {
    try {
        const { eventId } = req.params;

        const reviews = await Review.find({ eventId })
            .populate('userId', 'name')
            .sort({ createdAt: -1 })
            .limit(50);

        if (reviews.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'No reviews found for this event',
            });
        }

        const summary = await aiService.summarizeReviews(
            reviews.map(r => ({
                rating: r.rating,
                comment: r.comment,
                userName: r.userId?.name || 'Anonymous',
            }))
        );

        res.json({
            success: true,
            summary,
            totalReviews: reviews.length,
        });
    } catch (error) {
        console.error('AI Review Summary error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to summarize reviews. Please try again.',
        });
    }
};

/**
 * POST /api/ai/event-planner
 * Generate a complete event draft from a high-level idea
 */
const planEvent = async (req, res) => {
    try {
        const { idea } = req.body;

        if (!idea || !idea.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Please describe your event idea',
            });
        }

        const eventDraft = await aiService.planEvent(idea);

        res.json({
            success: true,
            eventDraft,
        });
    } catch (error) {
        console.error(
            "AI Event Planner detailed error:",
            error.response?.data || error.stack || error
        );
        
        if (error.status === 429 || error.message?.includes('429')) {
            return res.status(429).json({
                success: false,
                message: 'AI is currently overloaded or rate-limited. Please wait a moment and try again.',
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'Failed to plan event. Please try again.',
        });
    }
};

/**
 * POST /api/ai/event-marketing
 * Generate promotional content for an event
 */
const generateEventMarketing = async (req, res) => {
    try {
        const { eventId, platform, tone } = req.body;
        
        if (!eventId || !platform || !tone) {
            return res.status(400).json({ success: false, message: 'eventId, platform, and tone are required' });
        }

        const validPlatforms = ['instagram', 'linkedin', 'whatsapp', 'email'];
        if (!validPlatforms.includes(platform.toLowerCase())) {
            return res.status(400).json({ success: false, message: 'Invalid platform' });
        }

        const Event = require('../models/Event');
        const event = await Event.findById(eventId);
        if (!event) {
            return res.status(404).json({ success: false, message: 'Event not found' });
        }

        // Verify ownership (only the host can generate marketing content for their event)
        const creatorId = event.createdBy._id ? event.createdBy._id.toString() : event.createdBy.toString();
        if (creatorId !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Not authorized to manage this event' });
        }

        const content = await aiService.generateEventMarketing(event, platform, tone);

        res.json({
            success: true,
            content
        });
    } catch (error) {
        console.error('AI Generate Event Marketing error:', error);
        
        if (error.status === 429) {
            return res.status(429).json({
                success: false,
                message: 'Unable to generate promotional content right now (rate limited). Please try again in a minute.',
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'Unable to generate promotional content right now. Please try again.',
        });
    }
};

/**
 * POST /api/ai/generate-event-instructions
 * Generate AI Instructions from structured knowledge builder data
 */
const generateEventInstructions = async (req, res) => {
    try {
        const structuredData = req.body;
        
        if (!structuredData || Object.keys(structuredData).length === 0) {
            return res.status(400).json({ success: false, message: 'Structured data is required' });
        }

        const promptText = await aiService.generateEventInstructions(structuredData);

        res.json({
            success: true,
            instructions: promptText
        });
    } catch (error) {
        console.error('AI Generate Event Instructions error:', error);
        res.status(500).json({ success: false, message: 'Failed to generate instructions' });
    }
};

module.exports = {
    chatbot,
    generateDescription,
    generateAgenda,
    generateFAQs,
    smartSearch,
    summarizeReviews,
    planEvent,
    generateEventMarketing,
    generateEventInstructions
};
