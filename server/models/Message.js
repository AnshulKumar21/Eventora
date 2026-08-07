const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
    conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    receiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    
    text: { type: String, required: true },
    
    type: {
        type: String,
        enum: ['text', 'quick_question', 'auto_reply', 'system'],
        default: 'text'
    },
    
    quickActions: [{ type: String }],
    
    isRead: { type: Boolean, default: false }
}, {
    timestamps: true
});

// For loading messages of a conversation quickly
messageSchema.index({ conversation: 1, createdAt: 1 });

module.exports = mongoose.model('Message', messageSchema);
