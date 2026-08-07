import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../utils/axios';
import { AuthContext } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { FaCheck, FaTimes, FaEnvelope, FaRupeeSign, FaArrowLeft } from 'react-icons/fa';
import { Sparkles } from 'lucide-react';
import PromoteEventModal from '../components/events/PromoteEventModal';

export default function HostEventManagement() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useContext(AuthContext);
    
    const [event, setEvent] = useState(null);
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [isPromoteModalOpen, setIsPromoteModalOpen] = useState(false);

    const fetchData = async () => {
        try {
            const [eventRes, bookingsRes] = await Promise.all([
                api.get(`/events/${id}`),
                api.get(`/bookings/event/${id}`)
            ]);
            
            // Verify if user is host
            const creatorId = eventRes.data.createdBy?._id || eventRes.data.createdBy;
            if (user._id !== creatorId) {
                navigate('/');
                return;
            }

            setEvent(eventRes.data);
            setBookings(bookingsRes.data.bookings);
        } catch (err) {
            console.error(err);
            setError('Failed to load event data');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (user) {
            fetchData();
        }
    }, [id, user]);

    const handleAction = async (bookingId, action) => {
        try {
            const toastId = toast.loading(`${action === 'approve' ? 'Approving' : 'Rejecting'} booking...`);
            await api.put(`/bookings/${bookingId}/${action}`);
            toast.success(`Booking ${action}d successfully`, { id: toastId });
            fetchData(); // Refresh list
        } catch (err) {
            toast.error(err.response?.data?.message || `Failed to ${action} booking`);
        }
    };

    if (loading) return <div className="text-center py-20 text-xl font-semibold">Loading Management Dashboard...</div>;
    if (error) return <div className="text-center py-20 text-xl text-red-500">{error}</div>;

    const stats = {
        total: bookings.length,
        pending: bookings.filter(b => b.status === 'pending').length,
        approved: bookings.filter(b => b.status === 'approved').length,
        confirmed: bookings.filter(b => b.status === 'confirmed').length,
        rejected: bookings.filter(b => b.status === 'cancelled').length,
    };

    return (
        <div className="max-w-6xl mx-auto px-4 py-8 animate-fade-in">
            <div className="flex justify-between items-center mb-6">
                <button 
                    onClick={() => navigate(`/events/${id}`)}
                    className="flex items-center gap-2 text-gray-500 hover:text-gray-900 font-medium transition-colors"
                >
                    <FaArrowLeft /> Back to Event Page
                </button>
                <div className="flex gap-3">
                    <button
                        onClick={() => setIsPromoteModalOpen(true)}
                        className="flex items-center gap-2 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-700 hover:to-indigo-700 text-white px-4 py-2 rounded-lg font-bold transition-all shadow-sm"
                    >
                        <Sparkles className="h-4 w-4" /> Promote with AI
                    </button>
                    <button
                        onClick={() => navigate(`/host/events/${id}/edit`)}
                        className="flex items-center gap-2 bg-gray-900 hover:bg-black text-white px-4 py-2 rounded-lg font-bold transition-colors shadow-sm"
                    >
                        Edit Event
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 mb-8">
                <div className="flex justify-between items-start mb-6">
                    <div>
                        <h1 className="text-3xl font-extrabold text-gray-900 mb-2">Manage Event</h1>
                        <p className="text-xl text-gray-600">{event.title}</p>
                    </div>
                    <div className="text-right">
                        <div className="inline-block bg-gray-100 px-4 py-2 rounded-lg">
                            <span className="text-sm text-gray-500 uppercase font-bold block mb-1">Seats Remaining</span>
                            <span className="text-2xl font-black text-brand-600">{event.availableSeats} / {event.totalSeats}</span>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 text-center">
                        <p className="text-xs text-gray-500 uppercase font-bold mb-1">Total Req</p>
                        <p className="text-2xl font-black text-gray-900">{stats.total}</p>
                    </div>
                    <div className="bg-orange-50 p-4 rounded-xl border border-orange-100 text-center">
                        <p className="text-xs text-orange-600 uppercase font-bold mb-1">Pending</p>
                        <p className="text-2xl font-black text-orange-600">{stats.pending}</p>
                    </div>
                    <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 text-center">
                        <p className="text-xs text-blue-600 uppercase font-bold mb-1">Approved</p>
                        <p className="text-2xl font-black text-blue-600">{stats.approved}</p>
                    </div>
                    <div className="bg-green-50 p-4 rounded-xl border border-green-100 text-center">
                        <p className="text-xs text-green-600 uppercase font-bold mb-1">Confirmed</p>
                        <p className="text-2xl font-black text-green-600">{stats.confirmed}</p>
                    </div>
                    <div className="bg-red-50 p-4 rounded-xl border border-red-100 text-center">
                        <p className="text-xs text-red-600 uppercase font-bold mb-1">Rejected</p>
                        <p className="text-2xl font-black text-red-600">{stats.rejected}</p>
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-6 border-b border-gray-100 bg-gray-50">
                    <h2 className="text-xl font-bold text-gray-900">Registered Users</h2>
                </div>
                
                {bookings.length === 0 ? (
                    <div className="p-12 text-center text-gray-500">
                        No bookings found for this event yet.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-white border-b border-gray-100 text-gray-500 text-sm uppercase tracking-wider">
                                    <th className="p-4 font-bold">User</th>
                                    <th className="p-4 font-bold">Status</th>
                                    <th className="p-4 font-bold">Payment</th>
                                    <th className="p-4 font-bold">Date</th>
                                    <th className="p-4 font-bold text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {bookings.map((booking) => (
                                    <tr key={booking._id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                                        <td className="p-4">
                                            <div className="flex items-center gap-3">
                                                {booking.userId?.avatar ? (
                                                    <img src={booking.userId.avatar} alt={booking.userId.name} className="w-10 h-10 rounded-full object-cover" />
                                                ) : (
                                                    <div className="w-10 h-10 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center font-bold">
                                                        {booking.userId?.name?.charAt(0).toUpperCase() || '?'}
                                                    </div>
                                                )}
                                                <div>
                                                    <p className="font-bold text-gray-900">{booking.userId?.name || 'Unknown User'}</p>
                                                    <p className="text-sm text-gray-500 flex items-center gap-1"><FaEnvelope className="text-xs" /> {booking.userId?.email || 'N/A'}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-4">
                                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold capitalize
                                                ${booking.status === 'confirmed' ? 'bg-green-100 text-green-800' : 
                                                  booking.status === 'pending' ? 'bg-orange-100 text-orange-800' : 
                                                  booking.status === 'approved' ? 'bg-blue-100 text-blue-800' : 
                                                  'bg-red-100 text-red-800'}`}>
                                                {booking.status}
                                            </span>
                                        </td>
                                        <td className="p-4">
                                            <span className={`inline-flex items-center gap-1 text-sm font-semibold
                                                ${booking.paymentStatus === 'paid' ? 'text-green-600' : 'text-gray-500'}`}>
                                                <FaRupeeSign className="text-xs" />
                                                {booking.amount > 0 ? (booking.paymentStatus === 'paid' ? 'Paid' : 'Pending') : 'Free'}
                                            </span>
                                        </td>
                                        <td className="p-4 text-sm text-gray-500">
                                            {new Date(booking.createdAt).toLocaleDateString()}
                                        </td>
                                        <td className="p-4 text-right">
                                            {booking.status === 'pending' && (
                                                <div className="flex justify-end gap-2">
                                                    <button 
                                                        onClick={() => handleAction(booking._id, 'approve')}
                                                        className="p-2 bg-green-100 text-green-600 rounded-lg hover:bg-green-200 transition-colors"
                                                        title="Approve Request"
                                                    >
                                                        <FaCheck />
                                                    </button>
                                                    <button 
                                                        onClick={() => handleAction(booking._id, 'reject')}
                                                        className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors"
                                                        title="Reject Request"
                                                    >
                                                        <FaTimes />
                                                    </button>
                                                </div>
                                            )}
                                            {booking.status !== 'pending' && (
                                                <span className="text-sm text-gray-400 italic">No actions</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
            
            <PromoteEventModal 
                isOpen={isPromoteModalOpen} 
                onClose={() => setIsPromoteModalOpen(false)} 
                eventId={event._id} 
            />
        </div>
    );
}
