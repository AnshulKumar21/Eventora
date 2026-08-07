import { useState, useEffect } from 'react';
import api from '../../utils/axios';
import { Search, Filter, CheckCircle, XCircle } from 'lucide-react';
import Spinner from '../../components/ui/Spinner';
import toast from 'react-hot-toast';

export default function AdminBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      const { data } = await api.get('/admin/bookings');
      setBookings(data);
    } catch (error) {
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmBooking = async (id, paymentStatus) => {
    try {
      await api.put(`/bookings/${id}/confirm`, { paymentStatus });
      fetchBookings();
      toast.success('Booking status updated');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error updating booking');
    }
  };

  const handleCancelBooking = async (id) => {
    if (window.confirm('Cancel this booking permanently?')) {
      try {
        await api.delete(`/bookings/${id}`);
        fetchBookings();
        toast.success('Booking deleted');
      } catch (error) {
        toast.error('Error deleting booking');
      }
    }
  };

  const filteredBookings = bookings.filter(booking => 
    booking.userId?.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    booking.eventId?.title?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <Spinner fullScreen />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Booking Requests</h1>
          <p className="text-gray-500 mt-1">Review and manage platform ticket transactions</p>
        </div>
        
        <div className="flex w-full sm:w-auto gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search by user or event..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm"
            />
          </div>
          <button className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 text-sm font-medium transition-colors">
            <Filter className="h-4 w-4" /> Filter
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="px-6 py-4 font-semibold text-gray-600">Transaction ID</th>
                <th className="px-6 py-4 font-semibold text-gray-600">Event</th>
                <th className="px-6 py-4 font-semibold text-gray-600">User</th>
                <th className="px-6 py-4 font-semibold text-gray-600">Status</th>
                <th className="px-6 py-4 font-semibold text-gray-600">Payment</th>
                <th className="px-6 py-4 font-semibold text-gray-600 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-gray-500">
                    No bookings found matching your search.
                  </td>
                </tr>
              ) : (
                filteredBookings.map((booking) => (
                  <tr key={booking._id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <span className="font-mono text-xs text-gray-500">{booking._id.substring(0, 8)}...</span>
                      <p className="text-xs text-gray-400 mt-1">{new Date(booking.createdAt).toLocaleString()}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-semibold text-gray-900 truncate max-w-[200px]">{booking.eventId?.title || 'Deleted Event'}</p>
                      {booking.eventId && (
                        <p className={`text-xs mt-0.5 ${booking.eventId.availableSeats > 0 ? 'text-gray-500' : 'text-red-500 font-bold'}`}>
                          {booking.eventId.availableSeats}/{booking.eventId.totalSeats} seats
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-900">{booking.userId?.name || 'Unknown'}</p>
                      <p className="text-gray-500 text-xs">{booking.userId?.email}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${
                        booking.status === 'confirmed' ? 'bg-green-100 text-green-700' : 
                        booking.status === 'cancelled' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                      }`}>
                        {booking.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${
                        booking.paymentStatus === 'paid' ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-gray-700'
                      }`}>
                        {booking.amount === 0 ? 'Free' : booking.paymentStatus.replace('_', ' ')}
                      </span>
                      {booking.amount > 0 && <p className="font-bold text-gray-900 mt-1">₹{booking.amount}</p>}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {booking.status === 'pending' ? (
                        <div className="flex flex-col gap-1 items-end">
                          <button 
                            onClick={() => handleConfirmBooking(booking._id, 'paid')}
                            className="text-xs font-bold text-green-600 bg-green-50 hover:bg-green-100 px-3 py-1 rounded transition"
                          >
                            Approve (Paid)
                          </button>
                          <button 
                            onClick={() => handleCancelBooking(booking._id)}
                            className="text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 px-3 py-1 rounded transition"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-gray-400 text-sm">Resolved</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
