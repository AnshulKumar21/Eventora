const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Event = require('../models/Event');
const { getIO } = require('../socket');
const aiService = require('../services/aiService');
const Notification = require('../models/Notification');
const User = require('../models/User');

// Helper to determine if user is host or regular user in a conversation
const getRole = (conversation, userId) => {
    return conversation.host.toString() === userId.toString() ? 'host' : 'user';
};

/**
 * Initializes or retrieves a conversation for a specific event between the current user and the host.
 */
exports.initConversation = async (req, res) => {
    try {
        const { eventId } = req.body;
        const userId = req.user._id;

        const event = await Event.findById(eventId);
        if (!event) {
            return res.status(404).json({ success: false, message: 'Event not found' });
        }

        if (event.messagingSettings && event.messagingSettings.allowMessaging === false) {
            return res.status(403).json({ success: false, message: 'Messaging is disabled for this event' });
        }

        const hostId = event.createdBy;

        // A host cannot initiate a conversation with themselves in this context
        if (hostId.toString() === userId.toString()) {
            return res.status(400).json({ success: false, message: 'Host cannot message themselves' });
        }

        // Check if conversation exists
        let conversation = await Conversation.findOne({
            event: eventId,
            user: userId,
            host: hostId
        }).populate('host', 'name avatar').populate('user', 'name avatar').populate('event', 'title image');

        if (!conversation) {
            // Create new conversation
            conversation = await Conversation.create({
                event: eventId,
                user: userId,
                host: hostId
            });
            // Re-fetch to populate
            conversation = await Conversation.findById(conversation._id)
                .populate('host', 'name avatar')
                .populate('user', 'name avatar')
                .populate('event', 'title image');
        }

        res.status(200).json({ success: true, conversation });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
};

/**
 * Get all conversations for the current user (either as host or user)
 */
exports.getConversations = async (req, res) => {
    try {
        const userId = req.user._id;

        const conversations = await Conversation.find({
            $or: [{ user: userId }, { host: userId }]
        })
        .populate('host', 'name avatar')
        .populate('user', 'name avatar')
        .populate('event', 'title image')
        .sort({ lastMessageAt: -1 })
        .limit(50);

        res.status(200).json({ success: true, conversations });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
};

/**
 * Get messages for a specific conversation
 */
exports.getMessages = async (req, res) => {
    try {
        const { conversationId } = req.params;
        const { skip = 0, limit = 50 } = req.query;
        const userId = req.user._id;

        const conversation = await Conversation.findById(conversationId);
        if (!conversation) {
            return res.status(404).json({ success: false, message: 'Conversation not found' });
        }

        if (conversation.user.toString() !== userId.toString() && conversation.host.toString() !== userId.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized' });
        }

        const messages = await Message.find({ conversation: conversationId })
            .populate('sender', 'name avatar')
            .sort({ createdAt: -1 })
            .skip(parseInt(skip))
            .limit(parseInt(limit));

        // Mark as read when fetching
        const role = getRole(conversation, userId);
        if (role === 'host' && conversation.hostUnreadCount > 0) {
            conversation.hostUnreadCount = 0;
            await conversation.save();
        } else if (role === 'user' && conversation.userUnreadCount > 0) {
            conversation.userUnreadCount = 0;
            await conversation.save();
        }

        res.status(200).json({ success: true, messages: messages.reverse() });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
};

/**
 * Send a message via REST
 */
exports.sendMessage = async (req, res) => {
    try {
        const { conversationId } = req.params;
        const { text, type = 'text' } = req.body;
        const senderId = req.user._id;

        const conversation = await Conversation.findById(conversationId).populate('event');
        if (!conversation) {
            return res.status(404).json({ success: false, message: 'Conversation not found' });
        }

        if (conversation.user.toString() !== senderId.toString() && conversation.host.toString() !== senderId.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized' });
        }

        const role = getRole(conversation, senderId);
        const receiverId = role === 'host' ? conversation.user : conversation.host;

        // Check if this is the very first message in the conversation to trigger auto-reply
        const isFirstMessage = (await Message.countDocuments({ conversation: conversationId })) === 0;

        const message = await Message.create({
            conversation: conversationId,
            sender: senderId,
            receiver: receiverId,
            text,
            type
        });

        const populatedMessage = await Message.findById(message._id).populate('sender', 'name avatar');

        // Update conversation
        conversation.lastMessage = text;
        conversation.lastMessageAt = Date.now();
        if (role === 'host') {
            conversation.userUnreadCount += 1;
            conversation.needsHostReply = false;
        } else {
            conversation.hostUnreadCount += 1;
        }
        await conversation.save();

        // Emit via socket
        const io = getIO();
        if (io) {
            io.to(`user_${receiverId.toString()}`).emit('new_message', {
                conversationId,
                message: populatedMessage,
                conversation
            });
            // Also emit back to sender to confirm across multiple devices
            io.to(`user_${senderId.toString()}`).emit('new_message', {
                conversationId,
                message: populatedMessage,
                conversation
            });
        }

        // Auto Reply Logic (Only if user sends the first message)
        if (isFirstMessage && role === 'user' && conversation.event && conversation.event.messagingSettings?.autoReply) {
            const autoReplyText = conversation.event.messagingSettings.autoReplyMessage || 'Thank you for your message. We will get back to you soon.';
            
            const autoReplyMessage = await Message.create({
                conversation: conversationId,
                sender: conversation.host, // sent by host
                receiver: conversation.user, // to user
                text: autoReplyText,
                type: 'auto_reply'
            });

            const popAutoReply = await Message.findById(autoReplyMessage._id).populate('sender', 'name avatar');

            conversation.lastMessage = autoReplyText;
            conversation.lastMessageAt = Date.now();
            conversation.userUnreadCount += 1;
            await conversation.save();

            if (io) {
                io.to(`user_${conversation.user.toString()}`).emit('new_message', {
                    conversationId,
                    message: popAutoReply,
                    conversation
                });
            }
        }

        // ==========================================
        // AI Host Assistant Logic (Auto Reply Engine)
        // ==========================================
        if (role === 'user') {
            console.log("User message received");
            console.log("Loading Event");
            
            if (conversation.event && conversation.event.aiSettings?.aiRepliesEnabled) {
                console.log("AI Replies Enabled");
                
                if (conversation.event.aiSettings?.replyMode === 'auto') {
                    console.log("Reply Mode");
                    
                    // Run asynchronously so manual chat is never blocked
                    (async () => {
                        try {
                            console.log("Loading Instructions");
                            const aiSettings = conversation.event.aiSettings;
                            const ev = conversation.event;
                            
                            // Fetch recent messages for context
                            const recentMessages = await Message.find({ conversation: conversationId })
                                .sort({ createdAt: -1 })
                                .limit(10)
                                .populate('sender', 'name');
                            
                            const chatHistory = recentMessages.reverse().map(m => `${m.sender?.name || 'Unknown'}: ${m.text}`).join('\n');
                            
                            // Build Event Context (combining info + instructions)
                            const contextParts = [
                                `Event Title: ${ev.title}`,
                                `Description: ${ev.description}`,
                                `Category: ${ev.category || 'Event'}`,
                                `Location: ${ev.location || 'Online'}`,
                            ];
                            
                            if (aiSettings.aiInstructions) {
                                contextParts.push(`Generated Event Instructions:\n${aiSettings.aiInstructions}`);
                            }
                            
                            const context = contextParts.join('\n\n') + '\n\nRecent Chat History:\n' + chatHistory;
                            
                            const kb = aiSettings.knowledgeBuilder || {};
                            const availableChips = Object.keys(kb);
                            let finalReplyText = '';
                            let finalQuickActions = [];
                            
                            // 1. Instant Reply (Bypass Gemini for quick actions)
                            if (kb[text]) {
                                console.log("Bypassing Gemini - direct match found");
                                finalReplyText = kb[text];
                            } else {
                                console.log("Calling Gemini");
                                const aiReplyText = await aiService.generateHostAssistantReply(context, text);
                                console.log("AI response generated");
                                
                            if (aiReplyText && aiReplyText.trim() === 'UNKNOWN') {
                                    // 2. Fallback Generation
                                    const chatUser = await User.findById(conversation.user).select('name');
                                    const hostUser = await User.findById(conversation.host).select('name');
                                    const chatUserName = chatUser ? chatUser.name : 'User';
                                    const hostUserName = hostUser ? hostUser.name : 'Host';
                                    
                                    finalReplyText = `I couldn't find this information in the event details provided by the host.\n\nHost **${hostUserName}** will personally reply to this question.\n\nMeanwhile I can still help you with:`;
                                    finalQuickActions = availableChips;
                                    
                                    // 3. Mark Needs Reply & Notify Host
                                    const updatedConv = await Conversation.findById(conversationId);
                                    updatedConv.needsHostReply = true;
                                    await updatedConv.save();
                                    
                                    await Notification.create({
                                        recipient: conversation.host,
                                        type: 'general',
                                        title: 'Question Needs Your Reply',
                                        message: `${chatUserName} asked a question that AI could not answer.\nEvent: ${ev.title}\nQuestion: ${text}`,
                                        event: ev._id,
                                        actionUrl: `/messages?id=${conversation._id}`
                                    });
                                } else if (aiReplyText) {
                                    finalReplyText = aiReplyText;
                                }
                            }
                            
                            if (finalReplyText) {
                                console.log("Saving AI Message");
                                const autoMsg = await Message.create({
                                    conversation: conversationId,
                                    sender: conversation.host,
                                    receiver: conversation.user,
                                    text: finalReplyText,
                                    type: 'auto_reply',
                                    quickActions: finalQuickActions
                                });
                                
                                const popAutoMsg = await Message.findById(autoMsg._id).populate('sender', 'name avatar');
                                
                                // Update conversation last message
                                const updatedConv = await Conversation.findById(conversationId);
                                updatedConv.lastMessage = finalReplyText;
                                updatedConv.lastMessageAt = Date.now();
                                updatedConv.userUnreadCount += 1;
                                await updatedConv.save();
                                
                                if (io) {
                                    console.log("Socket emitted");
                                    io.to(`user_${conversation.user.toString()}`).emit('new_message', {
                                        conversationId,
                                        message: popAutoMsg,
                                        conversation: updatedConv
                                    });
                                    io.to(`user_${conversation.host.toString()}`).emit('new_message', {
                                        conversationId,
                                        message: popAutoMsg,
                                        conversation: updatedConv
                                    });
                                }
                                console.log("Completed");
                            }
                        } catch (aiError) {
                            console.error('AI Host Assistant Error:', aiError);
                            // Do nothing else, skip AI reply. Manual chat continues.
                        }
                    })();
                }
            }
        }
        res.status(201).json({ success: true, message: populatedMessage });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
};

/**
 * Mark conversation as read
 */
exports.markAsRead = async (req, res) => {
    try {
        const { conversationId } = req.params;
        const userId = req.user._id;

        const conversation = await Conversation.findById(conversationId);
        if (!conversation) {
            return res.status(404).json({ success: false, message: 'Conversation not found' });
        }

        if (conversation.user.toString() !== userId.toString() && conversation.host.toString() !== userId.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized' });
        }

        const role = getRole(conversation, userId);
        if (role === 'host') {
            conversation.hostUnreadCount = 0;
        } else {
            conversation.userUnreadCount = 0;
        }
        await conversation.save();

        const Message = require('../models/Message');
        await Message.updateMany(
            { conversation: conversationId, receiver: userId, isRead: false },
            { $set: { isRead: true } }
        );

        const io = getIO();
        if (io) {
            const otherUserId = role === 'host' ? conversation.user : conversation.host;
            io.to(`user_${otherUserId.toString()}`).emit('messages_seen', {
                conversationId
            });
        }

        res.status(200).json({ success: true });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
};

/**
 * Delete conversation
 */
exports.deleteConversation = async (req, res) => {
    try {
        const { conversationId } = req.params;
        const userId = req.user._id;

        const Conversation = require('../models/Conversation');
        const conversation = await Conversation.findById(conversationId);
        if (!conversation) {
            return res.status(404).json({ success: false, message: 'Conversation not found' });
        }

        if (conversation.user.toString() !== userId.toString() && conversation.host.toString() !== userId.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized' });
        }

        const Message = require('../models/Message');
        await Message.deleteMany({ conversation: conversationId });
        await Conversation.findByIdAndDelete(conversationId);

        res.status(200).json({ success: true, message: 'Conversation deleted' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
};

/**
 * Discard suggested reply
 */
exports.discardSuggestedReply = async (req, res) => {
    try {
        const { conversationId } = req.params;
        const userId = req.user._id;

        const conversation = await Conversation.findById(conversationId);
        if (!conversation) {
            return res.status(404).json({ success: false, message: 'Conversation not found' });
        }

        // Only the host can discard the suggested reply
        if (conversation.host.toString() !== userId.toString()) {
            return res.status(403).json({ success: false, message: 'Only the host can discard suggested replies' });
        }

        conversation.suggestedReply = '';
        await conversation.save();

        res.status(200).json({ success: true, message: 'Suggested reply discarded' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
};
