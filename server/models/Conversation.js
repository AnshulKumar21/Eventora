const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    
    lastMessage: { type: String, default: '' },
    lastMessageAt: { type: Date, default: Date.now },
    
    userUnreadCount: { type: Number, default: 0 },
    hostUnreadCount: { type: Number, default: 0 },
    
    suggestedReply: { type: String, default: '' },
    
    needsHostReply: { type: Boolean, default: false }
}, {
    timestamps: true
});

// Ensure a user and host only have one conversation per event
conversationSchema.index({ event: 1, user: 1, host: 1 }, { unique: true });
// For sorting conversations in the inbox
conversationSchema.index({ lastMessageAt: -1 });
// For quickly finding a user's or host's conversations
conversationSchema.index({ user: 1, lastMessageAt: -1 });
conversationSchema.index({ host: 1, lastMessageAt: -1 });

module.exports = mongoose.model('Conversation', conversationSchema);
