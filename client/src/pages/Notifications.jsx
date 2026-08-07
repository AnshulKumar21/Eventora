import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../utils/axios';
import { Trash2, Bell, CheckCircle } from 'lucide-react';
import Spinner from '../components/ui/Spinner';
import { toast } from 'react-hot-toast';

export default function Notifications() {
    const { user } = useContext(AuthContext);
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchNotifications = async () => {
        try {
            const res = await api.get(`/notifications?t=${new Date().getTime()}`);
            if (res.data.success) {
                setNotifications(res.data.notifications);
            }
        } catch (error) {
            console.error('Failed to fetch notifications:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (user) {
            fetchNotifications();
        }
    }, [user]);

    const markAsRead = async (id) => {
        try {
            await api.put(`/notifications/${id}/read`);
            setNotifications(notifications.map(n => n._id === id ? { ...n, isRead: true } : n));
            window.dispatchEvent(new Event('notifications_read'));
        } catch (error) {
            console.error('Error marking as read:', error);
            toast.error('Failed to mark read: ' + (error.response?.data?.message || error.message));
        }
    };

    const markAllAsRead = async () => {
        try {
            await api.put('/notifications/read-all');
            setNotifications(notifications.map(n => ({ ...n, isRead: true })));
            window.dispatchEvent(new Event('notifications_read'));
            toast.success('All notifications marked as read');
        } catch (error) {
            console.error('Error marking all as read:', error);
            toast.error('Failed: ' + (error.response?.data?.message || error.message));
        }
    };

    const deleteNotification = async (id, e) => {
        if (e) e.stopPropagation();
        try {
            await api.delete(`/notifications/${id}`);
            const isUnread = notifications.find(n => n._id === id && !n.isRead);
            setNotifications(notifications.filter(n => n._id !== id));
            if (isUnread) {
                window.dispatchEvent(new Event('notifications_read'));
            }
        } catch (error) {
            console.error('Error deleting notification:', error);
        }
    };

    if (!user) return null;

    const unreadCount = notifications.filter(n => !n.isRead).length;

    return (
        <div className="max-w-4xl mx-auto min-h-[calc(100vh-12rem)] bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden flex flex-col my-8">
            {/* Header */}
            <div className="p-6 bg-gray-50 border-b border-gray-200 shrink-0 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="p-3 bg-blue-100 text-blue-600 rounded-full">
                        <Bell className="w-6 h-6" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900">Notifications</h2>
                        <p className="text-gray-500 text-sm">Stay updated with your events and bookings</p>
                    </div>
                </div>
                {unreadCount > 0 && (
                    <button 
                        onClick={markAllAsRead}
                        className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition font-medium text-sm"
                    >
                        <CheckCircle className="w-4 h-4 text-green-500" />
                        Mark all as read
                    </button>
                )}
            </div>
            
            {/* Notifications List */}
            <div className="flex-1 overflow-y-auto">
                {loading ? (
                    <div className="p-12 flex justify-center"><Spinner /></div>
                ) : notifications.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-gray-400 p-12 text-center">
                        <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                            <Bell className="w-8 h-8 text-gray-300" />
                        </div>
                        <h3 className="text-xl font-semibold text-gray-700 mb-2">No Notifications</h3>
                        <p>You're all caught up! We'll let you know when something happens.</p>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-100">
                        {notifications.map((notification) => (
                            <div 
                                key={notification._id} 
                                onClick={() => {
                                    if (!notification.isRead) markAsRead(notification._id);
                                }}
                                className={`p-6 transition-colors cursor-pointer ${!notification.isRead ? 'bg-blue-50/30' : 'hover:bg-gray-50'}`}
                            >
                                <div className="flex justify-between items-start gap-4">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                            {!notification.isRead && (
                                                <span className="h-2.5 w-2.5 bg-blue-600 rounded-full flex-shrink-0"></span>
                                            )}
                                            <h4 className={`text-base font-semibold ${!notification.isRead ? 'text-gray-900' : 'text-gray-700'}`}>
                                                {notification.title || 'Notification'}
                                            </h4>
                                            <span className="text-xs text-gray-400 ml-2">
                                                {new Date(notification.createdAt).toLocaleDateString(undefined, { 
                                                    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' 
                                                })}
                                            </span>
                                        </div>
                                        <p className="text-gray-600 text-sm mb-3">
                                            {notification.message}
                                        </p>
                                        
                                        <div className="flex items-center gap-4">
                                            {notification.actionUrl && (
                                                <Link 
                                                    to={notification.actionUrl}
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="inline-flex items-center text-sm font-medium text-blue-600 hover:text-blue-800"
                                                >
                                                    {notification.actionType?.replace(/_/g, ' ') || 'View Details'} &rarr;
                                                </Link>
                                            )}
                                            {!notification.isRead && !notification.actionUrl && (
                                                <button 
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        markAsRead(notification._id);
                                                    }}
                                                    className="text-sm font-medium text-gray-500 hover:text-gray-800"
                                                >
                                                    Mark as read
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                    <button 
                                        onClick={(e) => deleteNotification(notification._id, e)}
                                        className="text-gray-400 hover:text-red-500 transition-colors p-2 rounded-lg hover:bg-red-50 shrink-0"
                                        title="Delete notification"
                                    >
                                        <Trash2 className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
