/**
 * AI Routes — All AI-powered endpoints.
 */

const express = require('express');
const router = express.Router();
const { protect, optionalAuth } = require('../middleware/auth');
const aiController = require('../controllers/aiController');

// Chatbot — available to all (optional auth for personalization)
router.post('/chatbot', optionalAuth, aiController.chatbot);

// Smart search — available to all
router.post('/smart-search', optionalAuth, aiController.smartSearch);

// Event creation AI tools — require auth
router.post('/generate-description', protect, aiController.generateDescription);
router.post('/generate-agenda', protect, aiController.generateAgenda);
router.post('/generate-faqs', protect, aiController.generateFAQs);
router.post('/event-planner', protect, aiController.planEvent);
router.post('/event-marketing', protect, aiController.generateEventMarketing);
router.post('/generate-event-instructions', protect, aiController.generateEventInstructions);

// Review summary — available to all
router.post('/review-summary/:eventId', optionalAuth, aiController.summarizeReviews);

module.exports = router;
