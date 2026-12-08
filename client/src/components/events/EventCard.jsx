import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { FaCalendarAlt, FaMapMarkerAlt, FaHeart, FaRegHeart } from 'react-icons/fa';
import { AuthContext } from '../../context/AuthContext';
import { isEventCompleted } from '../../utils/eventStatus';

const EventCard = ({ event, onBookmark, isBookmarked }) => {
    const { user } = useContext(AuthContext);
    const [bookingStatus, setBookingStatus] = React.useState(null);
    const [bookingId, setBookingId] = React.useState(null);
    
    if (!event) return null;

    const imageUrl = event.banner || event.image;
    const creatorId = event.createdBy?._id || event.createdBy;
    const isHost = Boolean(user && event && user._id === creatorId);
    const completed = isEventCompleted(event);

    React.useEffect(() => {
        if (user && !isHost) {
            import('../../utils/axios').then(({ default: api }) => {
                api.get(`/bookings/me/${event._id}`)
                    .then(res => {
                        if (res.data.booking) {
                            setBookingStatus(res.data.booking.status);
                            setBookingId(res.data.booking._id);
                        }
                    })
                    .catch(() => {});
            });
        }
    }, [user, isHost, event._id]);

    return (
        <div className="bg-white rounded-xl overflow-hidden shadow-md hover:shadow-xl transition flex flex-col h-full relative group">
            <div className="h-48 bg-gray-200 overflow-hidden relative">
                <Link to={`/events/${event._id}`}>
                    {imageUrl ? (
                        <img src={imageUrl} alt={event.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gray-200 text-gray-600 font-bold text-2xl group-hover:scale-105 transition duration-500">
                            {event.category || 'Event'}
                        </div>
                    )}
                </Link>
                
                {/* Price Badge */}
                <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-sm font-bold shadow-sm">
                    {event.ticketPrice === 0 ? <span className="text-green-600">FREE</span> : <span className="text-gray-900">₹{event.ticketPrice}</span>}
                </div>

                {completed && (
                    <div className="absolute bottom-3 left-3 bg-gray-900/90 text-white px-3 py-1 rounded-full text-xs font-bold tracking-wide uppercase shadow">
                        Completed
                    </div>
                )}

                {/* Bookmark Button */}
                {onBookmark && (
                    <button 
                        onClick={(e) => { e.preventDefault(); onBookmark(event._id); }}
                        className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm p-2 rounded-full shadow-sm hover:scale-110 transition z-10"
                    >
                        {isBookmarked ? <FaHeart className="text-red-500" /> : <FaRegHeart className="text-gray-500" />}
                    </button>
                )}
            </div>
            
            <div className="p-6 flex-grow flex flex-col">
                <div className="flex justify-between items-start mb-2">
                    <div className="text-xs font-bold text-gray-700 uppercase tracking-wider">{event.category}</div>
                    {event.eventType === 'online' && (
                        <span className="text-[10px] font-bold text-blue-600 bg-blue-100 px-2 py-0.5 rounded">ONLINE</span>
                    )}
                </div>
                
                <Link to={`/events/${event._id}`}>
                    <h2 className="text-xl font-bold text-gray-800 mb-3 hover:text-gray-600 transition line-clamp-2">{event.title}</h2>
                </Link>
                
                <div className="flex flex-col gap-2 mb-4 text-gray-600 text-sm">
                    <div className="flex items-center gap-2">
                        <FaCalendarAlt className="text-gray-400 shrink-0" />
                        <span className="truncate">{new Date(event.date).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}</span>
                    </div>
                    {event.eventType !== 'online' && (
                        <div className="flex items-center gap-2">
                            <FaMapMarkerAlt className="text-gray-400 shrink-0" />
                            <span className="truncate">{event.location || event.venue?.city || 'Location TBA'}</span>
                        </div>
                    )}
                </div>
                
                <div className="mt-auto pt-4 border-t border-gray-100">
                    <div className="flex justify-between items-center mb-2">
                        <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-gray-200 overflow-hidden flex items-center justify-center text-[10px] font-bold text-gray-600 border border-gray-300 shrink-0">
                                {event.createdBy?.avatar ? (
                                    <img src={event.createdBy.avatar} alt="host" className="w-full h-full object-cover" />
                                ) : (
                                    <span>{event.createdBy?.name?.charAt(0).toUpperCase() || 'H'}</span>
                                )}
                            </div>
                            <span className="text-xs text-gray-500 truncate max-w-[100px]">{event.createdBy?.name || 'Organizer'}</span>
                        </div>
                        <p className={`text-xs font-semibold ${event.availableSeats <= 0 ? 'text-red-500' : 'text-gray-500'}`}>
                            {event.availableSeats > 0 ? `${event.availableSeats} left` : 'Sold Out'}
                        </p>
                    </div>
                    
                    <div className="w-full bg-gray-200 rounded-full h-1.5 mb-4">
                        <div className="bg-gray-700 h-1.5 rounded-full" style={{ width: `${Math.min(100, (event.availableSeats / (event.totalSeats || 1)) * 100)}%` }}></div>
                    </div>
                    
                    {isHost ? (
                        <Link to={`/host/events/${event._id}`} className="block w-full text-center bg-gray-900 hover:bg-black text-white font-semibold py-2 rounded-lg transition">
                            Manage Event
                        </Link>
                    ) : bookingStatus === 'confirmed' && bookingId ? (
                        <Link to={`/dashboard/bookings/${bookingId}`} className="block w-full text-center bg-green-500 hover:bg-green-600 text-white font-semibold py-2 rounded-lg transition shadow-md">
                            Booked
                        </Link>
                    ) : (bookingStatus === 'payment_pending' || bookingStatus === 'approved') && bookingId ? (
                        <Link to={`/dashboard/bookings/${bookingId}`} className="block w-full text-center bg-orange-500 hover:bg-orange-600 text-white font-semibold py-2 rounded-lg transition shadow-md">
                            Pay Now
                        </Link>
                    ) : bookingStatus && bookingId ? (
                        <Link to={`/dashboard/bookings/${bookingId}`} className="block w-full text-center bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-2 rounded-lg transition shadow-sm">
                            View Status
                        </Link>
                    ) : completed ? (
                        <Link to={`/events/${event._id}`} className="block w-full text-center bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-2 rounded-lg transition">
                            Event Completed
                        </Link>
                    ) : (
                        <Link to={`/events/${event._id}`} className="block w-full text-center bg-brand-50 hover:bg-brand-100 text-brand-600 font-semibold py-2 rounded-lg transition">
                            Book Now
                        </Link>
                    )}
                </div>
            </div>
        </div>
    );
};

export default EventCard;
