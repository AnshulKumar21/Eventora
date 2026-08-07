import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import api from '../utils/axios';
import { Link, useNavigate } from 'react-router-dom';
import { Ticket, Calendar, Clock, CreditCard, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import Button from '../components/ui/Button';
import Avatar from '../components/ui/Avatar';
import { load } from '@cashfreepayments/cashfree-js';
import toast from 'react-hot-toast';

export default function UserDashboard() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingPaymentId, setProcessingPaymentId] = useState(null);

  const handlePayNow = async (booking) => {
    setProcessingPaymentId(booking._id);
    try {
        const orderRes = await api.post('/payments/create-order', {
            eventId: booking.eventId._id,
            bookingId: booking._id,
            amount: booking.amount,
            platformFee: 0,
        });

        const { paymentSessionId, environment } = orderRes.data;
        const cashfree = await load({ mode: environment === 'production' ? 'production' : 'sandbox' });

        cashfree.checkout({
            paymentSessionId: paymentSessionId,
            returnUrl: `${window.location.origin}/payment-verify?order_id={order_id}&booking_id=${booking._id}`
        });
    } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to initiate payment');
        setProcessingPaymentId(null);
    }
  };

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchBookings();
  }, [user, navigate]);

  const fetchBookings = async () => {
    try {
      const { data } = await api.get('/bookings/my');
      setBookings(data);
    } catch (error) {
      console.error('Error fetching bookings', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Spinner fullScreen />;

  const upcomingTickets = bookings.filter(b => 
    b.eventId && new Date(b.eventId.date) >= new Date() && b.status === 'confirmed'
  );
  
  const pendingRequests = bookings.filter(b => 
    b.eventId && b.status !== 'confirmed' && b.status !== 'cancelled'
  );

  const pastBookings = bookings.filter(b => 
    b.eventId && new Date(b.eventId.date) < new Date() && b.status === 'confirmed'
  );

  return (
    <div className="space-y-8 pb-12 animate-fade-in">
      
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white shadow-sm border border-gray-200 p-6 rounded-3xl backdrop-blur-sm">
        <div className="flex items-center gap-6">
          <Avatar 
            src={user?.avatar} 
            fallback={user?.name} 
            size="xl" 
            className="ring-4 ring-gray-100 shadow-2xl"
          />
          <div>
            <h1 className="text-3xl font-bold font-outfit text-gray-900 mb-1">
              Welcome back, {user?.name?.split(' ')[0]}!
            </h1>
            <p className="text-gray-500 text-sm flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_10px_#22c55e]" /> 
              Online & Ready
            </p>
          </div>
        </div>
        <Button variant="primary" onClick={() => navigate('/events')}>Discover Events</Button>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="hover:bg-gray-50 transition-colors group cursor-default">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20 group-hover:scale-110 transition-transform">
              <Ticket className="h-6 w-6 text-blue-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Confirmed Tickets</p>
              <h3 className="text-2xl font-bold text-gray-900">{upcomingTickets.length}</h3>
            </div>
          </CardContent>
        </Card>
        
        <Card className="hover:bg-gray-50 transition-colors group cursor-default">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-brand-500/10 flex items-center justify-center border border-brand-500/20 group-hover:scale-110 transition-transform">
              <Calendar className="h-6 w-6 text-brand-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Pending Requests</p>
              <h3 className="text-2xl font-bold text-gray-900">{pendingRequests.length}</h3>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:bg-gray-50 transition-colors group cursor-default">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-orange-500/10 flex items-center justify-center border border-orange-500/20 group-hover:scale-110 transition-transform">
              <Clock className="h-6 w-6 text-orange-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Past Events</p>
              <h3 className="text-2xl font-bold text-gray-900">{pastBookings.length}</h3>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Upcoming Tickets Section */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold font-outfit text-gray-900 flex items-center gap-2">
            <Ticket className="h-5 w-5 text-brand-400" /> Upcoming Tickets
          </h2>
          <Link to="/tickets" className="text-sm text-gray-500 hover:text-gray-900 transition-colors flex items-center">
            View All <ChevronRight className="h-4 w-4 ml-1" />
          </Link>
        </div>

        {upcomingTickets.length === 0 ? (
          <Card className="bg-gray-50 border-dashed border-gray-200 p-12 text-center">
            <div className="h-16 w-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 border border-gray-200">
              <Ticket className="h-8 w-8 text-gray-500" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No upcoming tickets</h3>
            <p className="text-gray-500 text-sm mb-6 max-w-sm mx-auto">
              You don't have any confirmed tickets. Discover what's happening around you!
            </p>
            <Button variant="outline" onClick={() => navigate('/events')}>Browse Events</Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {upcomingTickets.slice(0, 3).map((booking) => (
              <Card key={booking._id} hover className="flex flex-col h-full bg-gradient-to-b from-white to-gray-50">
                <div className="relative h-32 w-full overflow-hidden border-b border-gray-200">
                  {booking.eventId.image ? (
                    <img src={booking.eventId.image} alt="Event" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-brand-500/10 flex items-center justify-center text-brand-500/50">No Image</div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-gray-900 to-transparent opacity-80" />
                  <div className="absolute bottom-3 left-4 flex gap-2">
                    <Badge variant="success">Confirmed</Badge>
                  </div>
                </div>
                
                <CardContent className="p-5 flex-grow flex flex-col">
                  <h3 className="font-bold text-gray-900 text-lg mb-2 line-clamp-1">{booking.eventId.title}</h3>
                  <div className="space-y-2 text-sm text-gray-500 mb-6">
                    <p className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" /> {new Date(booking.eventId.date).toLocaleDateString()}
                    </p>
                    <p className="flex items-center gap-2">
                      <CreditCard className="h-4 w-4" /> 
                      {booking.amount === 0 ? 'Free Ticket' : `Amount: ₹${booking.amount}`}
                    </p>
                  </div>
                  <div className="mt-auto">
                    <Link to={`/events/${booking.eventId._id}`}>
                      <Button variant="secondary" fullWidth className="h-9 text-sm">View Ticket</Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Pending Bookings Section */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold font-outfit text-gray-900 flex items-center gap-2">
            <Clock className="h-5 w-5 text-brand-400" /> My Booking Requests
          </h2>
        </div>

        {pendingRequests.length === 0 ? (
          <div className="text-gray-500">No active booking requests.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pendingRequests.map((booking) => (
              <Card key={booking._id} hover className="flex flex-col h-full bg-white">
                <CardContent className="p-5 flex-grow flex flex-col">
                  <h3 className="font-bold text-gray-900 text-lg mb-2 line-clamp-1">{booking.eventId.title}</h3>
                  <div className="space-y-2 text-sm text-gray-500 mb-4">
                    <p className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" /> {new Date(booking.eventId.date).toLocaleDateString()}
                    </p>
                    <p className="flex items-center gap-2">
                      <CreditCard className="h-4 w-4" /> 
                      Amount: ₹{booking.amount}
                    </p>
                    <p className="flex items-center gap-2">
                      <strong>Status:</strong> <Badge variant={booking.status === 'payment_pending' ? 'warning' : 'primary'}>{booking.status}</Badge>
                    </p>
                  </div>
                    <div className="mt-auto flex gap-2">
                    {booking.status === 'payment_pending' || booking.status === 'approved' ? (
                        <>
                            <Button 
                                variant="primary" 
                                fullWidth 
                                className="h-9 text-sm" 
                                onClick={() => handlePayNow(booking)}
                                disabled={processingPaymentId === booking._id}
                            >
                                {processingPaymentId === booking._id ? 'Processing...' : 'Pay Now'}
                            </Button>
                            <Link to={`/dashboard/bookings/${booking._id}`} className="w-1/2">
                                <Button variant="outline" fullWidth className="h-9 text-sm">Details</Button>
                            </Link>
                        </>
                    ) : (
                      <Link to={`/dashboard/bookings/${booking._id}`} className="w-full">
                        <Button variant="outline" fullWidth className="h-9 text-sm">View Status</Button>
                      </Link>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
