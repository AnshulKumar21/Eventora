import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../utils/axios';

const MessagesIcon = () => {
    const { user } = useContext(AuthContext);
    const socket = useSocket();
    const [unreadCount, setUnreadCount] = useState(0);

    const fetchUnreadCount = async () => {
        try {
            const { data } = await api.get('/messages/conversations');
            if (data.success && data.conversations) {
                let count = 0;
                data.conversations.forEach(conv => {
                    if (conv.host._id === user._id) {
                        count += conv.hostUnreadCount;
                    } else {
                        count += conv.userUnreadCount;
                    }
                });
                setUnreadCount(count);
            }
        } catch (error) {
            console.error('Failed to fetch messages count:', error);
        }
    };

    useEffect(() => {
        if (user) {
            fetchUnreadCount();
        }
    }, [user]);

    useEffect(() => {
        if (!socket || !user) return;

        const handleNewMessage = (data) => {
            fetchUnreadCount();
        };

        const handleMessagesRead = () => {
            fetchUnreadCount();
        };

        socket.on('new_message', handleNewMessage);
        window.addEventListener('messages_read', handleMessagesRead);

        return () => {
            socket.off('new_message', handleNewMessage);
            window.removeEventListener('messages_read', handleMessagesRead);
        };
    }, [socket, user]);

    return (
        <Link 
            to="/messages" 
            className="relative text-gray-200 hover:text-white transition cursor-pointer p-2 flex items-center justify-center"
            title="Messages"
        >
            <MessageSquare className="w-5 h-5" />
            {unreadCount > 0 && (
                <span className="absolute top-0 right-0 inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-bold leading-none text-white transform translate-x-1/4 -translate-y-1/4 bg-red-600 rounded-full">
                    {unreadCount > 99 ? '99+' : unreadCount}
                </span>
            )}
        </Link>
    );
};

export default MessagesIcon;
