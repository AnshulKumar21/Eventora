import React, { useState, useEffect, useContext, useRef } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../utils/axios';
import { Send, ArrowLeft, Clock, Trash2, CheckCheck, Sparkles } from 'lucide-react';
import Spinner from '../components/ui/Spinner';
import Badge from '../components/ui/Badge';

export default function Messages() {
    const { user } = useContext(AuthContext);
    const socket = useSocket();
    const location = useLocation();
    const navigate = useNavigate();

    // Query params for initial conversation (e.g. redirected from Event Detail)
    const queryParams = new URLSearchParams(location.search);
    const initialConversationId = queryParams.get('id');

    const [conversations, setConversations] = useState([]);
    const [activeConversation, setActiveConversation] = useState(null);
    const [messages, setMessages] = useState([]);
    const [text, setText] = useState('');
    const [loadingConversations, setLoadingConversations] = useState(true);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const [isMobileList, setIsMobileList] = useState(true); // For responsive view
    const [suggestedReply, setSuggestedReply] = useState(''); // Store current suggested reply

    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    // 1. Fetch Conversations
    useEffect(() => {
        const fetchConversations = async () => {
            try {
                const { data } = await api.get('/messages/conversations');
                setConversations(data.conversations);

                if (initialConversationId) {
                    const found = data.conversations.find(c => c._id === initialConversationId);
                    if (found) {
                        handleSelectConversation(found);
                    } else {
                        // If we are passing an ID but it's not in the list (rare, but handle just in case)
                        fetchSingleConversationAndSelect(initialConversationId);
                    }
                } else if (data.conversations.length > 0) {
                    // Optionally auto-select first
                }
            } catch (err) {
                console.error('Failed to load conversations:', err);
            } finally {
                setLoadingConversations(false);
            }
        };

        if (user) {
            fetchConversations();
        }
    }, [user, initialConversationId]);

    const fetchSingleConversationAndSelect = async (id) => {
        // Implementation fallback if needed
    };

    // 2. Fetch Messages when Active Conversation changes
    const fetchMessages = async (conversation) => {
        setLoadingMessages(true);
        try {
            const { data } = await api.get(`/messages/${conversation._id}`);
            setMessages(data.messages);
            scrollToBottom();
            
            // Mark as read API
            await api.put(`/messages/${conversation._id}/read`);
            
            // Update local unread counts
            setConversations(prev => prev.map(c => {
                if (c._id === conversation._id) {
                    const role = c.host._id === user._id ? 'host' : 'user';
                    return {
                        ...c,
                        hostUnreadCount: role === 'host' ? 0 : c.hostUnreadCount,
                        userUnreadCount: role === 'user' ? 0 : c.userUnreadCount,
                    };
                }
                return c;
            }));

            window.dispatchEvent(new Event('messages_read'));

        } catch (err) {
            console.error('Failed to load messages:', err);
        } finally {
            setLoadingMessages(false);
        }
    };

    const handleSelectConversation = (conversation) => {
        setActiveConversation(conversation);
        setSuggestedReply(conversation.suggestedReply || '');
        setIsMobileList(false);
        // Change URL cleanly without full reload
        navigate(`/messages?id=${conversation._id}`, { replace: true });
        fetchMessages(conversation);
    };

    // 3. Socket Event Listeners
    useEffect(() => {
        if (!socket || !user) return;

        const handleNewMessage = (data) => {
            const { conversationId, message, conversation: updatedConv } = data;

            // Update conversations list (move to top, update last message)
            setConversations(prev => {
                const exists = prev.find(c => c._id === conversationId);
                let newList = prev.filter(c => c._id !== conversationId);
                
                if (exists) {
                    const updatedExists = {
                        ...exists,
                        lastMessage: updatedConv.lastMessage,
                        lastMessageAt: updatedConv.lastMessageAt,
                        userUnreadCount: updatedConv.userUnreadCount,
                        hostUnreadCount: updatedConv.hostUnreadCount,
                        suggestedReply: updatedConv.suggestedReply || ''
                    };
                    // If we are currently viewing this conversation, mark it read instantly
                    if (activeConversation && activeConversation._id === conversationId) {
                        const role = updatedExists.host._id === user._id ? 'host' : 'user';
                        if (role === 'host') updatedExists.hostUnreadCount = 0;
                        if (role === 'user') updatedExists.userUnreadCount = 0;
                        
                        // Fire background API call to mark read
                        api.put(`/messages/${conversationId}/read`).then(() => {
                            window.dispatchEvent(new Event('messages_read'));
                        }).catch(console.error);
                    }
                    newList.unshift(updatedExists);
                } else {
                    newList.unshift(updatedConv);
                }
                return newList;
            });

            // Update active messages if this is the active conversation
            if (activeConversation && activeConversation._id === conversationId) {
                setMessages(prev => {
                    // Prevent duplicates (just in case socket fires same event twice or sender receives their own)
                    if (prev.some(m => m._id === message._id)) return prev;
                    return [...prev, message];
                });
                setTimeout(scrollToBottom, 100);
            }
        };

        const handleMessagesSeen = (data) => {
            if (data.conversationId) {
                // Update messages to isRead = true
                setMessages(prev => prev.map(m => {
                    if (m.conversation === data.conversationId || m.conversation?._id === data.conversationId) {
                        return { ...m, isRead: true };
                    }
                    return m;
                }));
            }
        };

        const handleSuggestedReplyReady = (data) => {
            const { conversationId, suggestedReply: newReply } = data;
            
            // Update in conversations list
            setConversations(prev => prev.map(c => {
                if (c._id === conversationId) {
                    return { ...c, suggestedReply: newReply };
                }
                return c;
            }));

            // If active, update state directly
            if (activeConversation && activeConversation._id === conversationId) {
                setSuggestedReply(newReply);
                setActiveConversation(prev => ({ ...prev, suggestedReply: newReply }));
            }
        };

        socket.on('new_message', handleNewMessage);
        socket.on('messages_seen', handleMessagesSeen);
        socket.on('suggested_reply_ready', handleSuggestedReplyReady);

        return () => {
            socket.off('new_message', handleNewMessage);
            socket.off('messages_seen', handleMessagesSeen);
            socket.off('suggested_reply_ready', handleSuggestedReplyReady);
        };
    }, [socket, activeConversation, user]);

    const handleDeleteConversation = async (conversationId) => {
        if (!window.confirm('Are you sure you want to delete this conversation? This cannot be undone.')) return;
        try {
            await api.delete(`/messages/${conversationId}`);
            setConversations(prev => prev.filter(c => c._id !== conversationId));
            if (activeConversation && activeConversation._id === conversationId) {
                setActiveConversation(null);
                setIsMobileList(true);
                navigate('/messages', { replace: true });
            }
        } catch (err) {
            console.error('Error deleting conversation:', err);
        }
    };

    // 4. Send Message
    const handleSend = async (e) => {
        e.preventDefault();
        if (!text.trim() || !activeConversation) return;

        const sendingText = text;
        setText(''); // optimistic clear

        try {
            await api.post(`/messages/${activeConversation._id}`, { text: sendingText, type: 'text' });
            // The socket will broadcast the message back to us, so we don't need to manually push to `messages` here
        } catch (err) {
            console.error('Failed to send message:', err);
            setText(sendingText); // revert on failure
        }
    };

    const handleQuickSend = async (quickText) => {
        if (!activeConversation) return;
        try {
            await api.post(`/messages/${activeConversation._id}`, { text: quickText, type: 'quick_question' });
        } catch (err) {
            console.error('Failed to send quick message:', err);
        }
    };

    const onKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend(e);
        }
    };

    const QUICK_QUESTIONS = [
        "What is the exact venue?",
        "Is parking available?",
        "Do I need to bring anything?",
        "What is the event schedule?",
        "Are there still seats available?"
    ];

    if (!user) return null;

    return (
        <div className="max-w-6xl mx-auto h-[calc(100vh-8rem)] bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden flex">
            {/* Left Sidebar - Conversations List */}
            <div className={`w-full md:w-1/3 border-r border-gray-200 flex flex-col h-full ${!isMobileList ? 'hidden md:flex' : 'flex'}`}>
                <div className="p-4 border-b border-gray-200 bg-gray-50 shrink-0">
                    <h2 className="text-xl font-bold text-gray-900">Messages</h2>
                </div>
                
                <div className="flex-1 overflow-y-auto">
                    {loadingConversations ? (
                        <div className="p-8 flex justify-center"><Spinner /></div>
                    ) : conversations.length === 0 ? (
                        <div className="p-8 text-center text-gray-500">
                            No conversations yet.<br/>
                            <span className="text-sm">Find an event and click "Message Host" to start a chat.</span>
                        </div>
                    ) : (
                        <div className="divide-y divide-gray-100">
                            {conversations.map(conv => {
                                const role = conv.host._id === user._id ? 'host' : 'user';
                                const otherUser = role === 'host' ? conv.user : conv.host;
                                const unread = role === 'host' ? conv.hostUnreadCount : conv.userUnreadCount;
                                const isUnread = unread > 0;

                                return (
                                    <div
                                        key={conv._id}
                                        onClick={() => handleSelectConversation(conv)}
                                        className={`relative p-4 cursor-pointer hover:bg-gray-50 border-b border-gray-100 transition-colors group ${
                                            activeConversation?._id === conv._id ? 'bg-blue-50 border-blue-200' : ''
                                        }`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="relative">
                                                <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center font-bold text-gray-500">
                                                    {otherUser?.name?.charAt(0) || '?'}
                                                </div>
                                                {isUnread && (
                                                    <span className="absolute top-0 right-0 w-3 h-3 bg-blue-500 border-2 border-white rounded-full"></span>
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex justify-between items-baseline mb-0.5">
                                                    <h4 className={`text-sm truncate pr-2 ${isUnread ? 'font-bold text-gray-900' : 'font-medium text-gray-800'}`}>
                                                        {conv.event?.title || 'Unknown Event'}
                                                    </h4>
                                                    
                                                    {conv.needsHostReply && user._id === conv.host._id && (
                                                        <span className="px-2 py-0.5 bg-red-100 text-red-700 text-[10px] font-bold rounded flex items-center gap-1 shrink-0">
                                                            <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse"></span> Needs Reply
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <p className={`text-xs truncate ${isUnread ? 'font-medium text-gray-800' : 'text-gray-500'}`}>
                                                        <span className="font-medium">{otherUser?.name}:</span> {conv.lastMessage || 'Started conversation'}
                                                    </p>
                                                    <span className="text-xs text-gray-400 shrink-0 ml-2">
                                                        {new Date(conv.lastMessageAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); handleDeleteConversation(conv._id); }}
                                            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                            title="Delete Conversation"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* Right Side - Chat Area */}
            <div className={`w-full md:w-2/3 flex flex-col h-full bg-slate-50 ${isMobileList ? 'hidden md:flex' : 'flex'}`}>
                {activeConversation ? (
                    <>
                        {/* Chat Header */}
                        <div className="p-4 bg-white border-b border-gray-200 flex items-center shrink-0">
                            <button 
                                onClick={() => setIsMobileList(true)}
                                className="mr-3 md:hidden p-2 text-gray-500 hover:text-gray-700 bg-gray-100 rounded-full"
                            >
                                <ArrowLeft className="w-5 h-5" />
                            </button>
                            
                            <div className="flex-1 min-w-0">
                                <h3 className="font-bold text-lg text-gray-900 truncate">
                                    {activeConversation.event?.title || 'Unknown Event'}
                                </h3>
                                <div className="text-sm text-gray-500">
                                    Chat with {activeConversation.host?._id === user?._id ? activeConversation.user?.name : activeConversation.host?.name}
                                </div>
                            </div>
                            
                            {activeConversation.event && (
                                <Link 
                                    to={`/events/${activeConversation.event._id}`}
                                    className="ml-4 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition shrink-0"
                                >
                                    View Event
                                </Link>
                            )}
                        </div>

                        {/* Chat Messages */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                            {loadingMessages ? (
                                <div className="h-full flex items-center justify-center"><Spinner /></div>
                            ) : messages.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-gray-500 space-y-4">
                                    <p>No messages yet. Send a message to start the conversation!</p>
                                    {activeConversation.host?._id !== user?._id && (
                                        <div className="flex flex-wrap justify-center gap-2 max-w-lg mt-4">
                                            {QUICK_QUESTIONS.map((q, idx) => (
                                                <button 
                                                    key={idx}
                                                    onClick={() => handleQuickSend(q)}
                                                    className="px-3 py-1.5 bg-blue-100 text-blue-700 rounded-full text-sm hover:bg-blue-200 transition"
                                                >
                                                    {q}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <>
                                    {messages.map((msg, index) => {
                                        const isMine = msg.sender?._id === user?._id || msg.sender === user?._id;
                                        const isSystem = msg.type === 'system';
                                        const isAutoReply = msg.type === 'auto_reply';

                                        if (isSystem) {
                                            return (
                                                <div key={msg._id} className="flex justify-center my-4">
                                                    <div className="bg-gray-200 text-gray-600 px-4 py-1.5 rounded-full text-xs">
                                                        {msg.text}
                                                    </div>
                                                </div>
                                            );
                                        }

                                        return (
                                            <div key={msg._id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                                                <div className={`max-w-[80%] md:max-w-[70%] rounded-2xl px-4 py-2 shadow-sm ${
                                                    isMine ? 'bg-blue-600 text-white rounded-br-sm' : 'bg-white border border-gray-200 text-gray-800 rounded-bl-sm'
                                                }`}>
                                                    {isAutoReply && !isMine && (
                                                        <div className="text-xs text-brand-600 font-bold mb-1.5 flex items-center gap-1">
                                                            <Sparkles className="w-3.5 h-3.5" /> ✨ Event AI
                                                        </div>
                                                    )}
                                                    <p className="whitespace-pre-wrap break-words text-sm md:text-base">{msg.text}</p>
                                                    
                                                    {msg.quickActions && msg.quickActions.length > 0 && !isMine && (
                                                        <div className="mt-3 flex flex-wrap gap-2">
                                                            {msg.quickActions.map((action, idx) => (
                                                                <button
                                                                    key={idx}
                                                                    onClick={() => handleQuickSend(action)}
                                                                    className="px-3 py-1.5 bg-gray-100 text-gray-700 text-xs font-medium rounded-full hover:bg-brand-50 hover:text-brand-700 hover:border-brand-200 border border-transparent transition-all shadow-sm"
                                                                >
                                                                    {action}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-1 mt-1 mx-1">
                                                    <span className="text-[10px] text-gray-400">
                                                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                    {isMine && (
                                                        <CheckCheck className={`w-3 h-3 ${msg.isRead ? 'text-blue-500' : 'text-gray-400'}`} />
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                    <div ref={messagesEndRef} />
                                </>
                            )}
                        </div>

                        {/* Suggested Reply Panel */}
                        {suggestedReply && activeConversation.host?._id === user?._id && (
                            <div className="mx-4 p-4 mb-2 bg-indigo-50 border border-indigo-100 rounded-xl flex flex-col gap-3 shrink-0 shadow-sm relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500"></div>
                                <div className="flex items-center gap-2">
                                    <Sparkles className="w-4 h-4 text-indigo-500" />
                                    <h4 className="text-sm font-semibold text-indigo-900">AI Suggested Reply</h4>
                                </div>
                                <p className="text-sm text-indigo-800 bg-white/60 p-3 rounded-lg border border-indigo-100/50 whitespace-pre-wrap">
                                    {suggestedReply}
                                </p>
                                <div className="flex justify-end gap-2 mt-1">
                                    <button
                                        onClick={async () => {
                                            const discarding = suggestedReply;
                                            setSuggestedReply('');
                                            try {
                                                await api.delete(`/messages/${activeConversation._id}/suggested-reply`);
                                            } catch (err) {
                                                console.error(err);
                                                setSuggestedReply(discarding);
                                            }
                                        }}
                                        className="px-4 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-100 rounded-lg transition"
                                    >
                                        Discard
                                    </button>
                                    <button
                                        onClick={() => {
                                            setText(suggestedReply);
                                            setSuggestedReply('');
                                            // Optional: tell backend to discard it so it doesn't pop up again
                                            api.delete(`/messages/${activeConversation._id}/suggested-reply`).catch(console.error);
                                        }}
                                        className="px-4 py-1.5 text-xs font-medium text-indigo-600 bg-indigo-100 hover:bg-indigo-200 rounded-lg transition"
                                    >
                                        Edit
                                    </button>
                                    <button
                                        onClick={async () => {
                                            const sending = suggestedReply;
                                            setSuggestedReply('');
                                            try {
                                                await api.post(`/messages/${activeConversation._id}`, { text: sending, type: 'text' });
                                                api.delete(`/messages/${activeConversation._id}/suggested-reply`).catch(console.error);
                                            } catch (err) {
                                                console.error(err);
                                                toast.error('Failed to send AI reply');
                                                setSuggestedReply(sending);
                                            }
                                        }}
                                        className="px-4 py-1.5 text-xs font-medium text-white bg-indigo-500 hover:bg-indigo-600 rounded-lg transition shadow-sm"
                                    >
                                        Send
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Chat Input */}
                        <div className="p-4 bg-white border-t border-gray-200 shrink-0">
                            <form onSubmit={handleSend} className="flex items-end gap-2">
                                <textarea
                                    value={text}
                                    onChange={(e) => setText(e.target.value)}
                                    onKeyDown={onKeyDown}
                                    placeholder="Type a message..."
                                    className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                                    rows="1"
                                    style={{ minHeight: '44px', maxHeight: '120px' }}
                                />
                                <button 
                                    type="submit"
                                    disabled={!text.trim()}
                                    className="p-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed shrink-0 flex items-center justify-center h-[44px] w-[44px]"
                                >
                                    <Send className="w-5 h-5 ml-1" />
                                </button>
                            </form>
                        </div>
                    </>
                ) : (
                    <div className="h-full flex flex-col items-center justify-center text-gray-400 p-8 text-center">
                        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                            <span className="text-4xl">💬</span>
                        </div>
                        <h3 className="text-xl font-semibold text-gray-700 mb-2">Your Messages</h3>
                        <p>Select a conversation from the left to start chatting.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
