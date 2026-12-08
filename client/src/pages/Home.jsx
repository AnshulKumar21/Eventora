import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/axios';
import { FaCalendarAlt, FaMapMarkerAlt, FaSearch, FaRegClock, FaTicketAlt, FaShieldAlt } from 'react-icons/fa';
import EventCard from '../components/events/EventCard';

import { AuthContext } from '../context/AuthContext';
import { Sparkles } from 'lucide-react';

const Home = () => {
    const { user } = React.useContext(AuthContext);
    const [events, setEvents] = useState([]);
    const [completedEvents, setCompletedEvents] = useState([]);
    const [recommendedEvents, setRecommendedEvents] = useState([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [loadingRecommended, setLoadingRecommended] = useState(false);

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            fetchEvents();
        }, 400); // 400ms debounce
        return () => clearTimeout(timeoutId);
    }, [search]);

    useEffect(() => {
        if (user && !search) {
            fetchRecommendedEvents();
        } else {
            setRecommendedEvents([]);
        }
    }, [user, search]);

    const fetchRecommendedEvents = async () => {
        setLoadingRecommended(true);
        try {
            const { data } = await api.get('/events/recommended');
            if (data.success && data.events) {
                setRecommendedEvents(data.events);
            }
        } catch (error) {
            console.error('Error fetching recommended events:', error);
            // Fallback gracefully without showing toast errors
        } finally {
            setLoadingRecommended(false);
        }
    };

    const fetchEvents = async () => {
        try {
            const [upcomingRes, completedRes] = await Promise.all([
                api.get('/events', { params: { search, timeframe: 'upcoming' } }),
                api.get('/events', { params: { search, timeframe: 'completed' } }),
            ]);
            setEvents(Array.isArray(upcomingRes.data) ? upcomingRes.data : (upcomingRes.data?.events || []));
            setCompletedEvents(Array.isArray(completedRes.data) ? completedRes.data : (completedRes.data?.events || []));
        } catch (error) {
            console.error('Error fetching events:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col min-h-screen">
            {/* Hero Section */}
            <div className="relative bg-black text-white rounded-3xl overflow-hidden mb-12 shadow-2xl">
                <div className="absolute inset-0 opacity-40 bg-[url('https://images.unsplash.com/photo-1459749411175-04bf5292ceea?q=80&w=3000&auto=format&fit=crop')] bg-cover bg-center"></div>
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-transparent"></div>
                <div className="relative p-10 md:p-20 text-center flex flex-col items-center z-10">
                    <span className="bg-white/20 text-white backdrop-blur-md px-4 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase mb-6 border border-white/20">Welcome to Eventora</span>
                    <h1 className="text-5xl md:text-7xl font-black mb-6 leading-tight tracking-tight drop-shadow-lg">
                        Find Your Next <br /><span className="text-transparent bg-clip-text bg-gradient-to-r from-gray-200 to-gray-500">Unforgettable</span> Experience
                    </h1>
                    <p className="text-gray-300 text-lg md:text-xl mb-10 max-w-2xl mx-auto font-light leading-relaxed">
                        Discover the best tech conferences, late-night music festivals, and hands-on workshops happening directly in your area. Secure your spot today.
                    </p>

                    <div className="w-full max-w-2xl mx-auto relative flex items-center shadow-2xl group">
                        <FaSearch className="absolute left-6 text-gray-500 text-xl group-focus-within:text-black transition-colors" />
                        <input
                            type="text"
                            placeholder="Search events by title..."
                            className="w-full pl-16 pr-6 py-5 rounded-full text-lg text-black bg-white/95 backdrop-blur-sm border-2 border-transparent focus:border-gray-500 focus:outline-none transition-all placeholder-gray-400 font-medium"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            {/* Recommended For You Section */}
            {!search && user && (loadingRecommended || recommendedEvents.length > 0) && (
                <div className="mb-16">
                    <div className="flex items-center justify-between mb-8 px-2 border-b border-gray-200 pb-4">
                        <h2 className="text-3xl font-extrabold text-gray-900 flex items-center gap-3">
                            <Sparkles className="h-8 w-8 text-brand-500" />
                            Recommended For You
                        </h2>
                    </div>

                    {loadingRecommended ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {[...Array(3)].map((_, i) => (
                                <div key={`rec-skel-${i}`} className="h-[400px] rounded-xl bg-white shadow-md animate-pulse overflow-hidden flex flex-col">
                                    <div className="h-48 bg-gray-200 w-full" />
                                    <div className="p-6 flex flex-col flex-grow gap-4">
                                        <div className="h-4 w-1/3 bg-gray-200 rounded" />
                                        <div className="h-6 w-full bg-gray-200 rounded" />
                                        <div className="h-4 w-3/4 bg-gray-200 rounded" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {recommendedEvents.slice(0, 3).map(event => (
                                <div key={`rec-${event._id}`} className="relative group">
                                    <EventCard event={event} />
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Why Choose Us / Features row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16 px-4">
                <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center text-center hover:-translate-y-1 transition duration-300">
                    <div className="w-16 h-16 bg-gray-900 text-white rounded-2xl flex items-center justify-center text-2xl mb-6 shadow-md shadow-gray-200/50">
                        <FaRegClock />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-3">Fast Booking</h3>
                    <p className="text-gray-500 text-sm leading-relaxed">Secure your tickets instantly with our fast streamlined booking infrastructure built for speed.</p>
                </div>
                <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center text-center hover:-translate-y-1 transition duration-300">
                    <div className="w-16 h-16 bg-gray-900 text-white rounded-2xl flex items-center justify-center text-2xl mb-6 shadow-md shadow-gray-200/50">
                        <FaTicketAlt />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-3">Seamless Access</h3>
                    <p className="text-gray-500 text-sm leading-relaxed">Download tickets instantly or manage them right from your personal dashboard with easily.</p>
                </div>
                <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center text-center hover:-translate-y-1 transition duration-300">
                    <div className="w-16 h-16 bg-gray-900 text-white rounded-2xl flex items-center justify-center text-2xl mb-6 shadow-md shadow-gray-200/50">
                        <FaShieldAlt />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-3">Secure Platform</h3>
                    <p className="text-gray-500 text-sm leading-relaxed">All transactions and registrations are bounded by cutting-edge security and 2FA OTP tech.</p>
                </div>
            </div>

            <div className="flex items-center justify-between mb-8 px-2 border-b border-gray-200 pb-4">
                <h2 className="text-3xl font-extrabold text-gray-900">Upcoming Events</h2>
                <div className="text-gray-500 font-medium">{events.length} results found</div>
            </div>

            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {[...Array(6)].map((_, i) => (
                        <div key={i} className="h-[400px] rounded-xl bg-white shadow-md animate-pulse overflow-hidden flex flex-col">
                            <div className="h-48 bg-gray-200 w-full" />
                            <div className="p-6 flex flex-col flex-grow gap-4">
                                <div className="h-4 w-1/3 bg-gray-200 rounded" />
                                <div className="h-6 w-full bg-gray-200 rounded" />
                                <div className="h-4 w-3/4 bg-gray-200 rounded" />
                                <div className="mt-auto flex flex-col gap-2">
                                    <div className="h-2 w-full bg-gray-200 rounded-full" />
                                    <div className="h-10 w-full bg-gray-200 rounded mt-2" />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : events.length === 0 ? (
                <div className="text-center py-12 text-lg text-gray-500 bg-gray-50 rounded-2xl border border-gray-100 mb-12">
                    No upcoming events at the moment.
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
                    {events.map(event => (
                        <EventCard key={event._id} event={event} />
                    ))}
                </div>
            )}

            {/* Completed Events Section */}
            {(loading || completedEvents.length > 0) && (
                <div className="mt-8 mb-12">
                    <div className="flex items-center justify-between mb-8 px-2 border-b border-gray-200 pb-4">
                        <h2 className="text-3xl font-extrabold text-gray-900">Completed Events</h2>
                        <div className="text-gray-500 font-medium">{completedEvents.length} completed</div>
                    </div>

                    {!loading && (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {completedEvents.map(event => (
                                <EventCard key={event._id} event={event} />
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Footer Section */}
            <footer className="mt-auto pt-16 pb-8 border-t border-gray-200 text-center">
                <div className="flex justify-center items-center gap-2 mb-4">
                    <FaTicketAlt className="text-gray-800 text-2xl" />
                    <span className="text-xl font-bold text-gray-900">Eventora</span>
                </div>
                <p className="text-gray-500 text-sm mb-6 max-w-md mx-auto">
                    The simplest, most dynamic way to manage, discover, and host world-class events in your local city. Let's make memories together.
                </p>
                <div className="text-xs text-gray-400 font-medium uppercase tracking-wider">
                    &copy; {new Date().getFullYear()} Eventora Platform. All rights reserved.
                </div>
            </footer>
        </div>
    );
};

export default Home;
