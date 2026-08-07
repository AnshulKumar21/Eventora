import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../utils/axios';
import { AuthContext } from '../context/AuthContext';
import { FaCalendarAlt, FaMapMarkerAlt, FaChair, FaMoneyBillWave, FaEnvelope } from 'react-icons/fa';
import toast from 'react-hot-toast';

const EventDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useContext(AuthContext);
    const [event, setEvent] = useState(null);
    const [loading, setLoading] = useState(true);
    const [bookingLoading, setBookingLoading] = useState(false);
    const [otp, setOtp] = useState('');
    const [showOTP, setShowOTP] = useState(false);
    const [error, setError] = useState('');
    const [successMsg, setSuccessMsg] = useState('');
    const [bookings, setBookings] = useState([]);
    const [stats, setStats] = useState(null);
    const [myBooking, setMyBooking] = useState(null);

    const creatorId = event?.createdBy?._id || event?.createdBy;
    const isHost = Boolean(user && event && user._id === creatorId);

    useEffect(() => {
        const fetchEvent = async () => {
            try {
                const { data } = await api.get(`/events/${id}`);
                setEvent(data);
            } catch (err) {
                setError('Failed to load event details.');
            } finally {
                setLoading(false);
            }
        };
        fetchEvent();
    }, [id]);

    useEffect(() => {
        if (isHost) {
            const fetchBookings = async () => {
                try {
                    const { data } = await api.get(`/bookings/event/${id}`);
                    setBookings(data.bookings);
                    
                    const b = data.bookings;
                    setStats({
                        total: b.length,
                        pending: b.filter(x => x.status === 'pending').length,
                        approved: b.filter(x => x.status === 'approved').length,
                        confirmed: b.filter(x => x.status === 'confirmed').length,
                        rejected: b.filter(x => x.status === 'cancelled' || x.status === 'rejected').length,
                        paid: b.filter(x => x.paymentStatus === 'paid').length,
                        paymentPending: b.filter(x => x.status === 'payment_pending').length,
                        revenue: b.filter(x => x.paymentStatus === 'paid').reduce((sum, item) => sum + (item.hostEarnings || 0), 0)
                    });
                } catch (err) {
                    console.error("Failed to load bookings");
                }
            };
            fetchBookings();
        } else if (user) {
            const fetchMyBooking = async () => {
                try {
                    const { data } = await api.get(`/bookings/me/${id}`);
                    if (data.booking) {
                        setMyBooking(data.booking);
                    }
                } catch (err) {
                    // It's okay if not found
                }
            };
            fetchMyBooking();
        }
    }, [isHost, id, user]);

    const handleBooking = async () => {
        if (!user) {
            navigate('/login');
            return;
        }
        setBookingLoading(true);
        setError('');
        setSuccessMsg('');

        try {
            if (!showOTP) {
                await api.post('/bookings/send-otp');
                setShowOTP(true);
                setSuccessMsg('OTP sent to your email. Please verify to confirm booking.');
            } else {
                const { data } = await api.post('/bookings', { eventId: event._id, otp });
                setSuccessMsg('Booking requested! Awaiting admin confirmation.');
                setShowOTP(false);
                if (data.booking) setMyBooking(data.booking);
                // Update local seats count dynamically after booking only if confirmed
                if (data.booking && data.booking.status === 'confirmed') {
                    setEvent({ ...event, availableSeats: event.availableSeats - 1 });
                }
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Booking failed');
        } finally {
            setBookingLoading(false);
        }
    };

    const handleMessageHost = async () => {
        if (!user) {
            navigate('/login');
            return;
        }
        try {
            const { data } = await api.post('/messages/init', { eventId: event._id });
            if (data.success) {
                navigate(`/messages?id=${data.conversation._id}`);
            }
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to start conversation');
        }
    };

    if (loading) return <div className="text-center py-20 text-xl font-semibold">Loading...</div>;
    if (error && !event) return <div className="text-center py-20 text-xl text-red-500">{error || 'Event not found'}</div>;

    const isSoldOut = event.availableSeats <= 0;

    return (
        <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden mt-8">
            {event.image ? (
                <img src={event.image} alt={event.title} className="w-full h-80 object-cover" />
            ) : (
                <div className="w-full h-64 bg-gray-900 flex items-center justify-center text-white/50 text-6xl font-black uppercase tracking-widest">
                    {event.category}
                </div>
            )}

            <div className="p-8 md:p-12">
                <div className="flex flex-col md:flex-row justify-between items-start mb-8 gap-6">
                    <div>
                        <div className="inline-block bg-gray-200 text-gray-800 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wide mb-3">
                            {event.category}
                        </div>
                        <h1 className="text-4xl font-extrabold text-gray-900 mb-4">{event.title}</h1>
                        <p className="text-gray-600 text-lg leading-relaxed mb-6">{event.description}</p>
                    </div>

                    {isHost ? (
                        <div className="bg-gray-50 p-6 rounded-xl border border-gray-100 min-w-[300px] w-full md:w-auto shrink-0 shadow-sm">
                            <h3 className="text-xl font-bold text-gray-800 mb-6">Host Dashboard</h3>
                            {stats ? (
                                <div className="space-y-4 mb-8">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="bg-white p-3 rounded shadow-sm border border-gray-100">
                                            <p className="text-xs text-gray-500 uppercase font-bold">Capacity</p>
                                            <p className="text-lg font-black">{event.totalSeats}</p>
                                        </div>
                                        <div className="bg-white p-3 rounded shadow-sm border border-gray-100">
                                            <p className="text-xs text-gray-500 uppercase font-bold">Remaining</p>
                                            <p className="text-lg font-black">{event.availableSeats}</p>
                                        </div>
                                        <div className="bg-white p-3 rounded shadow-sm border border-gray-100">
                                            <p className="text-xs text-gray-500 uppercase font-bold">Total Req</p>
                                            <p className="text-lg font-black">{stats.total}</p>
                                        </div>
                                        <div className="bg-white p-3 rounded shadow-sm border border-gray-100">
                                            <p className="text-xs text-orange-500 uppercase font-bold">Pending</p>
                                            <p className="text-lg font-black text-orange-600">{stats.pending}</p>
                                        </div>
                                        <div className="bg-white p-3 rounded shadow-sm border border-gray-100">
                                            <p className="text-xs text-blue-500 uppercase font-bold">Approved</p>
                                            <p className="text-lg font-black text-blue-600">{stats.approved}</p>
                                        </div>
                                        <div className="bg-white p-3 rounded shadow-sm border border-gray-100">
                                            <p className="text-xs text-green-500 uppercase font-bold">Confirmed</p>
                                            <p className="text-lg font-black text-green-600">{stats.confirmed}</p>
                                        </div>
                                        <div className="bg-white p-3 rounded shadow-sm border border-gray-100">
                                            <p className="text-xs text-red-500 uppercase font-bold">Rejected</p>
                                            <p className="text-lg font-black text-red-600">{stats.rejected}</p>
                                        </div>
                                        <div className="bg-white p-3 rounded shadow-sm border border-gray-100">
                                            <p className="text-xs text-gray-500 uppercase font-bold">Pay Pending</p>
                                            <p className="text-lg font-black">{stats.paymentPending}</p>
                                        </div>
                                    </div>
                                    <div className="bg-green-50 p-4 rounded shadow-sm border border-green-100 mt-4 flex justify-between items-center">
                                        <p className="text-sm text-green-700 uppercase font-bold">Revenue</p>
                                        <p className="text-2xl font-black text-green-600">₹{stats.revenue}</p>
                                    </div>
                                    <button
                                        onClick={() => navigate(`/host/events/${id}`)}
                                        className="w-full py-3 mt-4 px-6 rounded-xl font-bold text-lg transition shadow-lg bg-gray-900 hover:bg-black text-white hover:shadow-xl hover:-translate-y-1"
                                    >
                                        Manage Event
                                    </button>
                                </div>
                            ) : (
                                <div className="text-center py-10">Loading Stats...</div>
                            )}
                        </div>
                    ) : (
                        <div className="bg-gray-50 p-6 rounded-xl border border-gray-100 min-w-[300px] w-full md:w-auto shrink-0 shadow-sm">
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-xl font-bold text-gray-800">Booking Details</h3>
                                {user && !isHost && event.messagingSettings?.allowMessaging !== false && (
                                    <button 
                                        onClick={handleMessageHost}
                                        className="text-blue-600 hover:text-blue-800 text-sm font-semibold flex items-center gap-1 bg-blue-50 px-3 py-1.5 rounded-full border border-blue-100 hover:bg-blue-100 transition"
                                    >
                                        <FaEnvelope /> Message Host
                                    </button>
                                )}
                            </div>

                        <div className="space-y-4 mb-8">
                            <div className="flex items-center gap-4 text-gray-600">
                                <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-900 shrink-0">
                                    <FaMoneyBillWave />
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-gray-400 uppercase">Ticket Price</p>
                                    <p className="font-bold text-gray-800 text-lg">{event.ticketPrice === 0 ? <span className="text-green-500">Free</span> : `₹${event.ticketPrice}`}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-4 text-gray-600">
                                <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-900 shrink-0">
                                    <FaChair />
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-gray-400 uppercase">Availability</p>
                                    <p className="font-bold text-gray-800">
                                        <span className={event.availableSeats < 10 ? 'text-orange-500' : ''}>{event.availableSeats}</span> / {event.totalSeats}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-4 text-gray-600">
                                <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-900 shrink-0">
                                    <FaCalendarAlt />
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-gray-400 uppercase">Date</p>
                                    <p className="font-bold text-gray-800">{new Date(event.date).toLocaleDateString()}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-4 text-gray-600">
                                <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-900 shrink-0">
                                    <FaMapMarkerAlt />
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-gray-400 uppercase">Location</p>
                                    <p className="font-bold text-gray-800">{event.location}</p>
                                </div>
                            </div>
                        </div>

                        {showOTP && (
                            <div className="mb-4">
                                <label className="block text-sm font-semibold text-gray-700 mb-2">Enter OTP to Confirm</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="6-digit code"
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-gray-700 transition shadow-sm font-bold tracking-widest text-center text-lg"
                                    value={otp}
                                    onChange={(e) => setOtp(e.target.value)}
                                    maxLength="6"
                                />
                            </div>
                        )}

                        {myBooking ? (
                            <div className="mt-6">
                                {myBooking.status === 'pending' && (
                                    <button onClick={() => navigate(`/dashboard/bookings/${myBooking._id}`)} className="w-full py-4 px-6 rounded-xl font-bold text-lg bg-gray-300 hover:bg-gray-400 text-gray-700 transition">
                                        Waiting for Host Approval - View Status
                                    </button>
                                )}
                                {myBooking.status === 'payment_pending' && (
                                    <button onClick={() => navigate(`/dashboard/bookings/${myBooking._id}`)} className="w-full py-4 px-6 rounded-xl font-bold text-lg bg-orange-500 hover:bg-orange-600 text-white shadow-lg transition">
                                        Pay Now - View Status
                                    </button>
                                )}
                                {myBooking.status === 'confirmed' && (
                                    <button onClick={() => navigate(`/dashboard/bookings/${myBooking._id}`)} className="w-full py-4 px-6 rounded-xl font-bold text-lg bg-green-500 hover:bg-green-600 text-white shadow-lg transition">
                                        Registration Confirmed - View Ticket
                                    </button>
                                )}
                                {myBooking.status === 'rejected' && (
                                    <button onClick={() => navigate(`/dashboard/bookings/${myBooking._id}`)} className="w-full py-4 px-6 rounded-xl font-bold text-lg bg-red-100 hover:bg-red-200 text-red-600 transition">
                                        Request Rejected - View Details
                                    </button>
                                )}
                                {myBooking.status === 'waitlisted' && (
                                    <button onClick={() => navigate(`/dashboard/bookings/${myBooking._id}`)} className="w-full py-4 px-6 rounded-xl font-bold text-lg bg-blue-100 hover:bg-blue-200 text-blue-600 transition">
                                        On Waitlist - View Status
                                    </button>
                                )}
                            </div>
                        ) : (
                            <button
                                onClick={handleBooking}
                                disabled={isSoldOut || bookingLoading || (showOTP && !otp)}
                                className={`w-full py-4 px-6 rounded-xl font-bold text-lg transition shadow-lg ${isSoldOut || (successMsg && !showOTP)
                                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                    : 'bg-gray-900 hover:bg-black text-white hover:shadow-xl hover:-translate-y-1'
                                    }`}
                            >
                                {bookingLoading ? 'Processing...' : (showOTP ? 'Verify OTP & Confirm' : (successMsg && !showOTP ? 'Request Sent' : (isSoldOut ? 'Sold Out' : 'Book Now')))}
                            </button>
                        )}
                        {error && <p className="text-red-500 mt-4 text-center font-medium bg-red-50 p-2 rounded">{error}</p>}
                        {successMsg && <p className="text-green-600 mt-4 text-center font-medium bg-green-50 p-2 rounded">{successMsg}</p>}
                    </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default EventDetail;
