import React, { useState, useEffect, useContext } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FaBell } from 'react-icons/fa';
import api from '../utils/axios';
import { AuthContext } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

const NotificationIcon = () => {
    const { user } = useContext(AuthContext);
    const socket = useSocket();
    const location = useLocation();
    const [unreadCount, setUnreadCount] = useState(0);

    const fetchUnreadCount = async () => {
        try {
            const res = await api.get(`/notifications/unread-count?t=${new Date().getTime()}`);
            if (res.data.success) {
                setUnreadCount(res.data.count);
            }
        } catch (error) {
            console.error('Error fetching unread count:', error);
        }
    };

    useEffect(() => {
        if (user) {
            fetchUnreadCount();
        }
    }, [user, location.pathname]); // Re-fetch when route changes (e.g. they visited notifications page)

    useEffect(() => {
        if (!user) return;
        const interval = setInterval(fetchUnreadCount, 30000);
        return () => clearInterval(interval);
    }, [user]);

    // Custom event listener for when notifications are marked as read on the Notifications page
    useEffect(() => {
        const handleNotificationsRead = () => {
            fetchUnreadCount();
        };
        window.addEventListener('notifications_read', handleNotificationsRead);
        return () => window.removeEventListener('notifications_read', handleNotificationsRead);
    }, []);

    return (
        <Link 
            to="/notifications" 
            className="relative p-2 text-gray-200 hover:text-white transition flex items-center justify-center cursor-pointer"
            title="Notifications"
        >
            <FaBell className="w-5 h-5" />
            {unreadCount > 0 && (
                <span className="absolute top-0 right-0 inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-bold leading-none text-white transform translate-x-1/4 -translate-y-1/4 bg-red-600 rounded-full">
                    {unreadCount > 99 ? '99+' : unreadCount}
                </span>
            )}
        </Link>
    );
};

export default NotificationIcon;
