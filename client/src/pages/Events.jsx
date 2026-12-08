import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../utils/axios';
import EventGrid from '../components/events/EventGrid';
import { isEventCompleted } from '../utils/eventStatus';
import { Compass, Filter } from 'lucide-react';

export default function Events() {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'upcoming' | 'completed'
    const location = useLocation();

    useEffect(() => {
        fetchEvents();
    }, [location.search]);

    const fetchEvents = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams(location.search);
            params.set('timeframe', 'all');
            const { data } = await api.get(`/events?${params.toString()}`);
            if (Array.isArray(data)) {
                setEvents(data);
            } else if (data && data.success) {
                setEvents(data.events);
            }
        } catch (error) {
            console.error('Failed to fetch events', error);
        } finally {
            setLoading(false);
        }
    };

    const upcomingEvents = events.filter((event) => !isEventCompleted(event));
    const completedEvents = events.filter((event) => isEventCompleted(event));

    const visibleCount =
        activeFilter === 'upcoming'
            ? upcomingEvents.length
            : activeFilter === 'completed'
                ? completedEvents.length
                : events.length;

    return (
        <div className="container mx-auto px-6 lg:px-12 py-8 animate-fade-in">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
                <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-xl bg-brand-500/10 flex items-center justify-center border border-brand-500/20">
                        <Compass className="h-6 w-6 text-brand-500" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold font-outfit text-gray-900">Explore Events</h1>
                        <p className="text-gray-500">Discover upcoming and completed experiences</p>
                    </div>
                </div>

                <div className="inline-flex rounded-xl bg-gray-100 p-1 self-start">
                    {[
                        { id: 'all', label: `All (${events.length})` },
                        { id: 'upcoming', label: `Upcoming (${upcomingEvents.length})` },
                        { id: 'completed', label: `Completed (${completedEvents.length})` },
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveFilter(tab.id)}
                            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                                activeFilter === tab.id
                                    ? 'bg-white text-gray-900 shadow-sm'
                                    : 'text-gray-600 hover:text-gray-900'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="mb-6 flex items-center justify-between">
                <p className="text-sm text-gray-500">
                    Showing <span className="font-semibold text-gray-900">{visibleCount}</span> events
                </p>
            </div>

            {loading ? (
                <EventGrid events={[]} loading={true} />
            ) : visibleCount === 0 ? (
                <div className="flex flex-col items-center justify-center py-24 text-center border border-gray-200 rounded-2xl bg-gray-50">
                    <Filter className="h-12 w-12 text-gray-300 mb-4" />
                    <h3 className="text-xl font-medium text-gray-900 mb-2">No events found</h3>
                    <p className="text-gray-500">Try adjusting your filters or search query.</p>
                </div>
            ) : (
                <div className="space-y-12">
                    {(activeFilter === 'all' || activeFilter === 'upcoming') && (
                        <section>
                            <div className="flex items-center justify-between mb-6 pb-3 border-b border-gray-200">
                                <h2 className="text-2xl font-bold text-gray-900">Upcoming Events</h2>
                                <span className="text-sm font-medium text-gray-500">{upcomingEvents.length} upcoming</span>
                            </div>
                            {upcomingEvents.length > 0 ? (
                                <EventGrid events={upcomingEvents} loading={false} />
                            ) : (
                                <div className="text-center py-10 rounded-2xl bg-gray-50 border border-gray-100 text-gray-500">
                                    No upcoming events right now.
                                </div>
                            )}
                        </section>
                    )}

                    {(activeFilter === 'all' || activeFilter === 'completed') && completedEvents.length > 0 && (
                        <section>
                            <div className="flex items-center justify-between mb-6 pb-3 border-b border-gray-200">
                                <h2 className="text-2xl font-bold text-gray-900">Completed Events</h2>
                                <span className="text-sm font-medium text-gray-500">{completedEvents.length} completed</span>
                            </div>
                            <EventGrid events={completedEvents} loading={false} />
                        </section>
                    )}
                </div>
            )}
        </div>
    );
}
