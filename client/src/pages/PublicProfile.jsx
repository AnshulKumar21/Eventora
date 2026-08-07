import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../utils/axios';
import { Card, CardContent } from '../components/ui/Card';
import Avatar from '../components/ui/Avatar';
import Spinner from '../components/ui/Spinner';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { MapPin, Calendar, Ticket } from 'lucide-react';

export default function PublicProfile() {
    const { identifier } = useParams();
    const [profileData, setProfileData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const { data } = await api.get(`/profile/${identifier}`);
                setProfileData(data);
            } catch (err) {
                setError(err.response?.data?.message || 'Profile not found');
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, [identifier]);

    if (loading) return <Spinner fullScreen />;
    if (error) return <div className="text-center py-20 text-red-500 font-semibold">{error}</div>;
    if (!profileData || !profileData.user) return null;

    const { user, hostedEvents, joinedEventsCount } = profileData;

    const upcomingEvents = hostedEvents.filter(e => new Date(e.date) >= new Date() && e.status !== 'cancelled');
    const pastEvents = hostedEvents.filter(e => new Date(e.date) < new Date() && e.status !== 'cancelled');

    return (
        <div className="max-w-5xl mx-auto space-y-8 animate-fade-in">
            {/* Cover and Avatar Section */}
            <div className="relative">
                <div className="h-48 md:h-64 bg-gradient-to-r from-brand-600 to-brand-900 rounded-3xl w-full"></div>
                <div className="absolute -bottom-16 left-8 md:left-12 flex items-end gap-6">
                    <Avatar 
                        src={user.avatar} 
                        fallback={user.name} 
                        size="2xl" 
                        className="border-4 border-white shadow-xl"
                    />
                </div>
            </div>

            {/* Profile Info */}
            <div className="pt-20 px-4 md:px-8">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                    <div>
                        <h1 className="text-3xl font-bold font-outfit text-gray-900 flex items-center gap-2">
                            {user.name} 
                            {user.isVerified && <Badge variant="success">Verified</Badge>}
                        </h1>
                        <p className="text-gray-500 font-medium text-lg">@{user.username}</p>
                        
                        {user.bio && (
                            <p className="mt-4 text-gray-600 max-w-2xl leading-relaxed">{user.bio}</p>
                        )}

                        <div className="flex flex-wrap gap-4 mt-6">
                            {user.location && (
                                <div className="flex items-center gap-1.5 text-gray-500 text-sm">
                                    <MapPin className="h-4 w-4" /> {user.location}
                                </div>
                            )}
                            <div className="flex items-center gap-1.5 text-gray-500 text-sm">
                                <Calendar className="h-4 w-4" /> Joined {new Date(user.createdAt).getFullYear()}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Stats */}
                <div className="flex gap-8 mt-8 border-t border-gray-100 pt-8">
                    <div>
                        <p className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-1">Events Hosted</p>
                        <p className="text-2xl font-black text-gray-900">{hostedEvents.length}</p>
                    </div>
                    <div>
                        <p className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-1">Events Attended</p>
                        <p className="text-2xl font-black text-gray-900">{joinedEventsCount}</p>
                    </div>
                </div>
            </div>

            {/* Hosted Events */}
            <div className="px-4 md:px-8 pt-8">
                <h2 className="text-2xl font-bold font-outfit text-gray-900 mb-6 flex items-center gap-2">
                    <Ticket className="h-6 w-6 text-brand-500" /> Upcoming Hosted Events
                </h2>

                {upcomingEvents.length === 0 ? (
                    <div className="bg-gray-50 border border-gray-100 rounded-2xl p-8 text-center text-gray-500">
                        No upcoming events scheduled.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {upcomingEvents.map(event => (
                            <Card key={event._id} hover className="flex flex-col h-full">
                                <div className="relative h-40 w-full overflow-hidden border-b border-gray-100">
                                    {event.image ? (
                                        <img src={event.image} alt={event.title} className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full bg-gray-100 flex items-center justify-center text-gray-400 font-bold uppercase">{event.category}</div>
                                    )}
                                    <div className="absolute top-3 right-3">
                                        <Badge variant="primary">{event.category}</Badge>
                                    </div>
                                </div>
                                <CardContent className="p-5 flex-grow flex flex-col">
                                    <h3 className="font-bold text-gray-900 text-lg mb-2 line-clamp-1">{event.title}</h3>
                                    <p className="text-sm text-gray-500 flex items-center gap-2 mb-6">
                                        <Calendar className="h-4 w-4" /> {new Date(event.date).toLocaleDateString()}
                                    </p>
                                    <div className="mt-auto">
                                        <Link to={`/events/${event._id}`}>
                                            <Button variant="outline" fullWidth>View Event</Button>
                                        </Link>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </div>

            {pastEvents.length > 0 && (
                <div className="px-4 md:px-8 pt-8 pb-12">
                    <h2 className="text-xl font-bold font-outfit text-gray-400 mb-6 flex items-center gap-2">
                        Past Events
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 opacity-75">
                        {pastEvents.map(event => (
                            <Card key={event._id} className="flex flex-col h-full bg-gray-50">
                                <CardContent className="p-5">
                                    <Badge variant="secondary" className="mb-3">{event.category}</Badge>
                                    <h3 className="font-bold text-gray-900 text-lg mb-2 line-clamp-1">{event.title}</h3>
                                    <p className="text-sm text-gray-500 flex items-center gap-2 mb-6">
                                        <Calendar className="h-4 w-4" /> {new Date(event.date).toLocaleDateString()}
                                    </p>
                                    <Link to={`/events/${event._id}`}>
                                        <Button variant="secondary" size="sm" fullWidth>View Archived Event</Button>
                                    </Link>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
