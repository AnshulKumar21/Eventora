const express = require('express');
const router = express.Router();
const {
    initConversation,
    getConversations,
    getMessages,
    sendMessage,
    markAsRead,
    deleteConversation,
    discardSuggestedReply
} = require('../controllers/messageController');
const { protect } = require('../middleware/auth');

// All messaging routes require authentication
router.use(protect);

// Initialize or get a conversation for an event
router.post('/init', initConversation);

// Get all conversations for the user
router.get('/conversations', getConversations);

// Get messages for a conversation
router.get('/:conversationId', getMessages);

// Send a message
router.post('/:conversationId', sendMessage);

// Mark conversation as read
router.put('/:conversationId/read', markAsRead);

// Discard suggested reply
router.delete('/:conversationId/suggested-reply', discardSuggestedReply);

// Delete conversation
router.delete('/:conversationId', deleteConversation);

module.exports = router;
