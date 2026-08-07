import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, IndianRupee, Activity, Ticket, Edit, Trash2, ChevronRight, X } from 'lucide-react';
import api from '../utils/axios';
import { Card, CardContent } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import Button from '../components/ui/Button';
import toast from 'react-hot-toast';

export default function HostDashboard() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [isAttendeeModalOpen, setIsAttendeeModalOpen] = useState(false);
  const [isRevenueModalOpen, setIsRevenueModalOpen] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchData();
  }, [user, navigate]);

  const fetchData = async () => {
    try {
      // In a real app, this would be /events/my-events
      // For this demo, admin gets all, normal users might just see theirs if we built the endpoint
      // Assuming backend /events works for now
      const [eventsRes, bookingsRes] = await Promise.all([
        api.get('/events/user/my-events'),
        api.get('/bookings/host-requests')
      ]);
      setEvents(eventsRes.data.events || []);
      setBookings(bookingsRes.data || []);
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEvent = async (id) => {
    if (window.confirm('Are you sure you want to delete this event? This cannot be undone.')) {
      try {
        await api.delete(`/events/${id}`);
        fetchData();
        toast.success('Event deleted');
      } catch (error) {
        toast.error('Failed to delete event');
      }
    }
  };

  const handleApproveBooking = async (id) => {
    if (processingId) return;
    setProcessingId(id);
    try {
      await api.put(`/bookings/${id}/approve`);
      await fetchData();
      toast.success('Booking approved');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error approving booking');
    } finally {
      setProcessingId(null);
    }
  };

  const handleRejectBooking = async (id) => {
    if (window.confirm('Are you sure you want to reject this booking?')) {
      if (processingId) return;
      setProcessingId(id);
      try {
        await api.put(`/bookings/${id}/reject`, { reason: 'Host rejected the booking request' });
        await fetchData();
        toast.success('Booking rejected');
      } catch (error) {
        toast.error(error.response?.data?.message || 'Error rejecting booking');
      } finally {
        setProcessingId(null);
      }
    }
  };

  if (loading) return <Spinner fullScreen />;

  const totalRevenue = bookings.reduce((sum, b) => (b.paymentStatus === 'paid' || b.paymentStatus === 'not_required') && b.status === 'confirmed' ? sum + (b.hostEarnings || 0) : sum, 0);
  
  // A booking is considered a paid/confirmed attendee if status is confirmed AND payment is either 'paid' or 'not_required' (for free events)
  const paidBookings = bookings.filter(b => (b.paymentStatus === 'paid' || b.paymentStatus === 'not_required') && b.status === 'confirmed');
  const totalAttendees = new Set(paidBookings.map(b => b.userId?._id)).size;

  // Group attendees by event for the modal
  const attendeesByEvent = paidBookings.reduce((acc, booking) => {
    const eventName = booking.eventId?.title || 'Unknown Event';
    if (!acc[eventName]) acc[eventName] = [];
    acc[eventName].push(booking);
    return acc;
  }, {});

  const revenueByEvent = paidBookings.reduce((acc, booking) => {
    const eventName = booking.eventId?.title || 'Unknown Event';
    if (!acc[eventName]) acc[eventName] = { totalGross: 0, totalPlatformFee: 0, totalEarnings: 0, ticketsSold: 0 };
    acc[eventName].totalGross += (booking.amount || 0);
    acc[eventName].totalPlatformFee += (booking.platformFee || 0);
    acc[eventName].totalEarnings += (booking.hostEarnings || 0);
    acc[eventName].ticketsSold += 1;
    return acc;
  }, {});

  return (
    <div className="space-y-8 pb-12 animate-fade-in">
      
      {/* Header */}
      <Card className="bg-white shadow-sm border-gray-200 backdrop-blur-sm">
        <CardContent className="p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-orange-500/10 flex items-center justify-center border border-orange-500/20 shadow-lg shadow-orange-500/10">
              <LayoutDashboard className="h-7 w-7 text-orange-400" />
            </div>
            <div>
              <h1 className="text-3xl font-bold font-outfit text-gray-900 mb-1">Host Dashboard</h1>
              <p className="text-gray-500 text-sm">Manage your events and track performance</p>
            </div>
          </div>
          <Link to="/create">
            <Button variant="primary">+ Create Event</Button>
          </Link>
        </CardContent>
      </Card>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card 
          className="hover:bg-gray-50 transition-colors cursor-pointer ring-0 hover:ring-2 hover:ring-green-500/20"
          onClick={() => setIsRevenueModalOpen(true)}
        >
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-medium text-gray-500">Total Revenue</p>
              <div className="p-2 bg-green-500/10 rounded-lg"><IndianRupee className="h-4 w-4 text-green-400" /></div>
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-1">₹{totalRevenue}</h3>
            <p className="text-xs text-green-500 flex items-center gap-1">View breakdown <ChevronRight className="h-3 w-3" /></p>
          </CardContent>
        </Card>

        <Card className="hover:bg-gray-50 transition-colors cursor-default">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-medium text-gray-500">Active Events</p>
              <div className="p-2 bg-brand-500/10 rounded-lg"><Ticket className="h-4 w-4 text-brand-400" /></div>
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-1">{events.length}</h3>
            <p className="text-xs text-gray-500">Currently published</p>
          </CardContent>
        </Card>

        <Card 
          className="hover:bg-gray-50 transition-colors cursor-pointer ring-0 hover:ring-2 hover:ring-brand-500/20"
          onClick={() => setIsAttendeeModalOpen(true)}
        >
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-medium text-gray-500">Total Attendees</p>
              <div className="p-2 bg-blue-500/10 rounded-lg"><Users className="h-4 w-4 text-blue-400" /></div>
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-1">{totalAttendees}</h3>
            <p className="text-xs text-brand-500 flex items-center gap-1">View list <ChevronRight className="h-3 w-3" /></p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Manage Events */}
        <Card>
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
            <h2 className="text-lg font-semibold text-gray-900">Your Events</h2>
          </div>
          <CardContent className="p-0">
            <ul className="divide-y divide-gray-100 max-h-[500px] overflow-y-auto custom-scrollbar">
              {events.length === 0 ? (
                <li className="p-6 text-center text-gray-500">No events created yet.</li>
              ) : (
                events.map(event => (
                  <li key={event._id} className="p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:bg-gray-50 transition-colors group">
                    <Link to={`/host/events/${event._id}`} className="flex-1 block">
                      <h4 className="font-bold text-gray-900 mb-1 line-clamp-1 group-hover:text-brand-500 transition-colors">{event.title}</h4>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
                        <span>{new Date(event.date).toLocaleDateString()}</span>
                        <span>•</span>
                        <span className={event.availableSeats > 0 ? 'text-green-400' : 'text-red-400'}>
                          {event.availableSeats}/{event.totalSeats} seats left
                        </span>
                        <span>•</span>
                        <span className="font-medium text-gray-900">
                          Earned: ₹{revenueByEvent[event.title]?.totalEarnings || 0}
                        </span>
                      </div>
                    </Link>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="h-8 px-2" onClick={() => navigate(`/host/events/${event._id}/edit`)}>
                        <Edit className="h-4 w-4"/>
                      </Button>
                      <Button variant="danger" size="sm" className="h-8 px-2" onClick={() => handleDeleteEvent(event._id)}><Trash2 className="h-4 w-4"/></Button>
                    </div>
                  </li>
                ))
              )}
            </ul>
          </CardContent>
        </Card>

        {/* Pending Approvals */}
        <Card>
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              Pending Approvals
              {bookings.filter(b => b.status === 'pending').length > 0 && (
                <Badge variant="warning">{bookings.filter(b => b.status === 'pending').length}</Badge>
              )}
            </h2>
          </div>
          <CardContent className="p-0">
            <ul className="divide-y divide-gray-100 max-h-[500px] overflow-y-auto custom-scrollbar">
              {bookings.length === 0 ? (
                <li className="p-6 text-center text-gray-500">No bookings yet.</li>
              ) : (
                bookings.map(booking => (
                  <li key={booking._id} className="p-6 hover:bg-gray-50 transition-colors">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h4 className="font-bold text-gray-900 text-sm">{booking.eventId?.title || 'Deleted Event'}</h4>
                        <p className="text-xs text-brand-400">{booking.userId?.name} ({booking.userId?.email})</p>
                      </div>
                      <Badge variant={booking.status === 'pending' ? 'warning' : booking.status === 'confirmed' ? 'success' : 'danger'}>
                        {booking.status}
                      </Badge>
                    </div>
                    
                    <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
                      <span>Amount: <strong className="text-gray-900">{booking.amount === 0 ? 'Free' : `₹${booking.amount}`}</strong></span>
                      <span>{new Date(booking.bookedAt).toLocaleDateString()}</span>
                    </div>

                    {booking.status === 'pending' && (
                      <div className="flex gap-2">
                        <Button 
                          variant="primary" 
                          size="sm" 
                          className="flex-1" 
                          onClick={() => handleApproveBooking(booking._id)}
                          disabled={processingId === booking._id}
                          loading={processingId === booking._id}
                        >
                          Approve
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="flex-1" 
                          onClick={() => handleRejectBooking(booking._id)}
                          disabled={processingId === booking._id}
                        >
                          Reject
                        </Button>
                      </div>
                    )}
                  </li>
                ))
              )}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Attendee Modal */}
      {isAttendeeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h2 className="text-xl font-bold font-outfit text-gray-900 flex items-center gap-2">
                <Users className="h-5 w-5 text-brand-500" />
                Total Attendees ({totalAttendees})
              </h2>
              <button 
                onClick={() => setIsAttendeeModalOpen(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
              {Object.keys(attendeesByEvent).length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Users className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                  <p>No paid/confirmed attendees found across your events yet.</p>
                </div>
              ) : (
                <div className="space-y-8">
                  {Object.entries(attendeesByEvent).map(([eventName, eventBookings]) => (
                    <div key={eventName} className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                      <div className="bg-gray-50 px-6 py-3 border-b border-gray-200 flex justify-between items-center">
                        <h3 className="font-bold text-gray-900">{eventName}</h3>
                        <Badge variant="primary">{eventBookings.length} Attendees</Badge>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left text-gray-500">
                          <thead className="text-xs text-gray-700 uppercase bg-gray-50/50 border-b border-gray-100">
                            <tr>
                              <th className="px-6 py-3 font-semibold">Attendee</th>
                              <th className="px-6 py-3 font-semibold">Booking Date</th>
                              <th className="px-6 py-3 font-semibold">Amount Paid</th>
                              <th className="px-6 py-3 font-semibold">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {eventBookings.map((b) => (
                              <tr key={b._id} className="bg-white hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-4">
                                  <div className="font-medium text-gray-900">{b.userId?.name}</div>
                                  <div className="text-gray-500 text-xs">{b.userId?.email}</div>
                                </td>
                                <td className="px-6 py-4">
                                  {new Date(b.bookedAt).toLocaleDateString()}
                                </td>
                                <td className="px-6 py-4 font-medium text-gray-900">
                                  {b.amount === 0 ? 'Free' : `₹${b.amount}`}
                                </td>
                                <td className="px-6 py-4">
                                  <Badge variant="success">Paid</Badge>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Revenue Modal */}
      {isRevenueModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h2 className="text-xl font-bold font-outfit text-gray-900 flex items-center gap-2">
                <IndianRupee className="h-5 w-5 text-green-500" />
                Revenue Breakdown
              </h2>
              <button 
                onClick={() => setIsRevenueModalOpen(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
              {Object.keys(revenueByEvent).length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <IndianRupee className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                  <p>No revenue data found for your events yet.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {Object.entries(revenueByEvent).map(([eventName, stats]) => (
                    <div key={eventName} className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                      <div className="bg-gray-50 px-6 py-3 border-b border-gray-200 flex justify-between items-center">
                        <h3 className="font-bold text-gray-900">{eventName}</h3>
                        <Badge variant="success">₹{stats.totalEarnings} Earned</Badge>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-6">
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Tickets Sold</p>
                          <p className="text-lg font-semibold text-gray-900">{stats.ticketsSold}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Gross Revenue</p>
                          <p className="text-lg font-semibold text-gray-900">₹{stats.totalGross}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Platform Fees</p>
                          <p className="text-lg font-semibold text-red-500">-₹{stats.totalPlatformFee}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Net Earnings</p>
                          <p className="text-lg font-bold text-green-600">₹{stats.totalEarnings}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  <div className="bg-green-50 rounded-xl p-6 border border-green-100 flex justify-between items-center mt-8">
                    <div>
                      <h3 className="text-lg font-bold text-green-900">Total Available Payout</h3>
                      <p className="text-sm text-green-700">Combined net earnings across all events</p>
                    </div>
                    <div className="text-3xl font-black text-green-600">
                      ₹{totalRevenue}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
