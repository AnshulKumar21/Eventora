import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../utils/axios';
import EventGrid from '../components/events/EventGrid';
import { Compass, Filter } from 'lucide-react';

export default function Events() {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const location = useLocation();

    useEffect(() => {
        fetchEvents();
    }, [location.search]);

    const fetchEvents = async () => {
        setLoading(true);
        try {
            // Forward the query string from the URL to the API
            const queryString = location.search ? location.search : '';
            const { data } = await api.get(`/events${queryString}`);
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

    return (
        <div className="container mx-auto px-6 lg:px-12 py-8 animate-fade-in">
            <div className="flex items-center gap-3 mb-8">
                <div className="h-12 w-12 rounded-xl bg-brand-500/10 flex items-center justify-center border border-brand-500/20">
                    <Compass className="h-6 w-6 text-brand-500" />
                </div>
                <div>
                    <h1 className="text-3xl font-bold font-outfit text-gray-900">Explore Events</h1>
                    <p className="text-gray-500">Discover experiences waiting for you</p>
                </div>
            </div>

            <div className="mb-6 flex items-center justify-between">
                <p className="text-sm text-gray-500">
                    Showing <span className="font-semibold text-gray-900">{events.length}</span> events
                </p>
            </div>

            <EventGrid events={events} loading={loading} />
            
            {!loading && events.length === 0 && (
                <div className="flex flex-col items-center justify-center py-24 text-center border border-gray-200 rounded-2xl bg-gray-50">
                    <Filter className="h-12 w-12 text-gray-300 mb-4" />
                    <h3 className="text-xl font-medium text-gray-900 mb-2">No events found</h3>
                    <p className="text-gray-500">Try adjusting your filters or search query.</p>
                </div>
            )}
        </div>
    );
}
