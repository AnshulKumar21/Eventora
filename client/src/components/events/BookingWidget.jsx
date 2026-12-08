import { useState, useContext, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Ticket, Users, CheckCircle2, XCircle, ShieldCheck, Clock } from 'lucide-react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { Card, CardContent } from '../ui/Card';
import api from '../../utils/axios';
import { AuthContext } from '../../context/AuthContext';
import { load } from '@cashfreepayments/cashfree-js';
import { isEventCompleted } from '../../utils/eventStatus';

export default function BookingWidget({ event, onBookingSuccess }) {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1); // 1: Status View, 2: Loading Payment, 3: Success/Fail
  const [booking, setBooking] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState(null); 

  const isFree = event.ticketPrice === 0;
  const isSoldOut = event.availableSeats <= 0;
  const isCompleted = isEventCompleted(event);
  const isRegistrationOpen = !isCompleted && (event.status === 'published' || event.status === 'registration_open' || event.status === undefined);

  // Check if user already has a booking
  useEffect(() => {
    const fetchBooking = async () => {
      if (!user) return;
      try {
        const { data } = await api.get('/bookings/my');
        // Find if they have an active booking for this event
        const activeBooking = data.find(b => 
          b.eventId._id === event._id && 
          ['pending', 'approved', 'confirmed', 'waitlisted'].includes(b.status)
        );
        if (activeBooking) {
          setBooking(activeBooking);
        }
      } catch (err) {
        console.error('Failed to fetch booking status', err);
      }
    };
    fetchBooking();
  }, [user, event._id]);

  // Handle return from Cashfree checkout
  useEffect(() => {
    const orderId = searchParams.get('order_id');
    if (orderId) {
      handleVerifyPayment(orderId);
      // Clean up URL
      searchParams.delete('order_id');
      setSearchParams(searchParams);
    }
  }, [searchParams]);

  const handleRequestBooking = async () => {
    if (!user) {
      toast.error('Please login to book tickets');
      navigate('/login');
      return;
    }
    
    setLoading(true);
    try {
      // Create a booking request (status will default to PENDING)
      const res = await api.post('/bookings', { eventId: event._id });
      setBooking(res.data.booking);
      toast.success(isFree ? 'Booking request sent to host!' : 'Booking request sent to host!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Booking initiation failed');
    } finally {
      setLoading(false);
    }
  };

  const initiatePayment = async () => {
    setLoading(true);
    try {
      const orderRes = await api.post('/payments/create-order', {
        eventId: event._id,
        bookingId: booking._id,
        amount: event.ticketPrice
      });
      
      const { paymentSessionId, environment } = orderRes.data;

      // Initialize Cashfree SDK
      const cashfree = await load({
        mode: environment === 'production' ? 'production' : 'sandbox',
      });

      // Redirect to checkout
      await cashfree.checkout({
        paymentSessionId,
        returnUrl: `${window.location.origin}/events/${event._id}?order_id={order_id}`
      });

    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to initiate payment');
      setLoading(false);
    }
  };

  const handleVerifyPayment = async (orderId) => {
    setStep(2); // Show loading screen while verifying
    try {
      const res = await api.post('/payments/verify', { orderId });
      
      if (res.data.success) {
        setPaymentStatus('success');
        if (res.data.bookingStatus === 'waitlisted') {
          toast.success('Payment received, but event sold out! You are waitlisted.');
          setBooking(prev => ({ ...prev, status: 'waitlisted' }));
        } else {
          toast.success('Payment successful!');
          setBooking(prev => ({ ...prev, status: 'confirmed' }));
          onBookingSuccess?.();
        }
      } else if (res.data.status === 'ACTIVE') {
        setPaymentStatus('pending');
      } else {
        setPaymentStatus('failed');
        toast.error('Payment failed');
      }
      setStep(3); // Show result
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment verification failed');
      setStep(1);
    }
  };

  if (!isRegistrationOpen) {
    return (
      <Card className="p-6 text-center border-orange-500/20 bg-orange-500/5">
        <h3 className="text-xl font-bold text-orange-400 mb-2">Registration Closed</h3>
        <p className="text-gray-400 text-sm">This event is not currently accepting registrations.</p>
      </Card>
    );
  }

  return (
    <Card className="sticky top-24 bg-white/60 backdrop-blur-xl border border-gray-200 shadow-2xl overflow-hidden">
      <div className="bg-gradient-to-r from-brand-500/10 to-blue-500/10 p-6 border-b border-gray-100">
        <div className="flex items-center justify-between mb-2">
          <span className="text-gray-500 font-medium">Ticket Price</span>
          <span className="text-3xl font-bold font-outfit text-gray-900">
            {isFree ? 'Free' : `₹${event.ticketPrice}`}
          </span>
        </div>
        <div className="flex items-center gap-2 text-sm text-brand-600 bg-brand-500/10 w-fit px-2 py-1 rounded-md border border-brand-500/20">
          <Users className="h-4 w-4" />
          <span>{isSoldOut ? 'Sold Out' : `${event.availableSeats} seats remaining`}</span>
        </div>
      </div>

      <CardContent className="p-6">
        {step === 1 && (
          <div className="space-y-6">
            <ul className="space-y-3 text-sm text-gray-600 mb-6">
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-brand-500" />
                Host approval required
              </li>
              <li className="flex items-center gap-2">
                <Ticket className="h-4 w-4 text-brand-500" />
                Secure checkout & instant delivery
              </li>
            </ul>
            
            {!booking && (
              <Button 
                fullWidth 
                size="lg" 
                onClick={handleRequestBooking}
                isLoading={loading}
                disabled={isSoldOut || isCompleted || !isRegistrationOpen}
                className={(isSoldOut || isCompleted || !isRegistrationOpen) ? "bg-gray-100 text-gray-400 hover:bg-gray-100 border-0" : ""}
              >
                {isCompleted ? 'Event Completed' : !isRegistrationOpen ? 'Registration Closed' : isSoldOut ? 'Sold Out' : 'Request to Book'}
              </Button>
            )}

            {booking?.status === 'pending' && (
              <div className="flex flex-col items-center justify-center p-4 bg-yellow-50 border border-yellow-200 rounded-xl text-yellow-700">
                <Clock className="h-6 w-6 mb-2 text-yellow-500" />
                <span className="font-semibold">Pending Host Approval</span>
                <span className="text-xs text-center mt-1">The host will review your request.</span>
              </div>
            )}

            {booking?.status === 'waitlisted' && (
              <div className="flex flex-col items-center justify-center p-4 bg-orange-50 border border-orange-200 rounded-xl text-orange-700">
                <Clock className="h-6 w-6 mb-2 text-orange-500" />
                <span className="font-semibold">You're Waitlisted</span>
                <span className="text-xs text-center mt-1">We'll notify you if a spot opens up.</span>
              </div>
            )}

            {booking?.status === 'approved' && (
              <div className="space-y-4">
                <div className="flex flex-col items-center justify-center p-4 bg-green-50 border border-green-200 rounded-xl text-green-700">
                  <CheckCircle2 className="h-6 w-6 mb-2 text-green-500" />
                  <span className="font-semibold">Request Approved!</span>
                  <span className="text-xs text-center mt-1">Please complete payment to secure your ticket.</span>
                </div>
                <Button fullWidth size="lg" onClick={initiatePayment} isLoading={loading}>
                  Complete Payment
                </Button>
              </div>
            )}

            {booking?.status === 'confirmed' && (
              <div className="flex flex-col items-center justify-center p-4 bg-brand-50 border border-brand-200 rounded-xl text-brand-700">
                <CheckCircle2 className="h-6 w-6 mb-2 text-brand-500" />
                <span className="font-semibold">Booking Confirmed!</span>
                <span className="text-xs text-center mt-1">Check your email for tickets.</span>
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="flex flex-col items-center justify-center py-8 animate-fade-in">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-500 mb-4"></div>
            <h3 className="font-semibold text-gray-900">Verifying Payment...</h3>
            <p className="text-gray-500 text-sm mt-2">Please do not refresh the page.</p>
          </div>
        )}

        {step === 3 && (
          <div className="text-center py-6 animate-fade-in">
            {paymentStatus === 'success' ? (
              <>
                <div className="mx-auto w-16 h-16 bg-brand-500/20 rounded-full flex items-center justify-center mb-4 border-4 border-brand-500/30">
                  <CheckCircle2 className="h-8 w-8 text-brand-500" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Booking Confirmed!</h3>
                <p className="text-gray-500 text-sm mb-6">
                  Your ticket has been sent to your email.
                </p>
                <Button variant="outline" fullWidth onClick={() => navigate('/dashboard')}>
                  View My Tickets
                </Button>
              </>
            ) : paymentStatus === 'pending' ? (
              <>
                <div className="mx-auto w-16 h-16 bg-yellow-500/20 rounded-full flex items-center justify-center mb-4 border-4 border-yellow-500/30">
                  <Clock className="h-8 w-8 text-yellow-500" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Payment Pending</h3>
                <p className="text-gray-500 text-sm mb-6">
                  Payment is pending or incomplete. You can check back later.
                </p>
                <Button variant="outline" fullWidth onClick={() => navigate('/dashboard')}>
                  View Dashboard
                </Button>
              </>
            ) : (
              <>
                <div className="mx-auto w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mb-4 border-4 border-red-500/30">
                  <XCircle className="h-8 w-8 text-red-500" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Payment Failed</h3>
                <p className="text-gray-500 text-sm mb-6">
                  Your transaction could not be completed.
                </p>
                <Button variant="primary" fullWidth onClick={() => setStep(2)}>
                  Try Again
                </Button>
              </>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
