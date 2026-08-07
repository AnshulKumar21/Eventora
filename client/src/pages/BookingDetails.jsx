import React, { useState, useEffect, useContext } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../utils/axios';
import { AuthContext } from '../context/AuthContext';
import { Card, CardContent } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Avatar from '../components/ui/Avatar';
import Spinner from '../components/ui/Spinner';
import Badge from '../components/ui/Badge';
import { Calendar, MapPin, Clock, CreditCard, CheckCircle2, Circle, XCircle, Download, FileText } from 'lucide-react';
import { load } from '@cashfreepayments/cashfree-js';
import toast from 'react-hot-toast';

export default function BookingDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useContext(AuthContext);
    const [booking, setBooking] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [processingPayment, setProcessingPayment] = useState(false);

    useEffect(() => {
        const fetchBooking = async () => {
            try {
                const { data } = await api.get(`/bookings/${id}`);
                setBooking(data.booking);
            } catch (err) {
                setError(err.response?.data?.message || 'Failed to load booking details');
            } finally {
                setLoading(false);
            }
        };
        fetchBooking();
    }, [id]);

    if (loading) return <Spinner fullScreen />;
    if (error) return <div className="text-center py-20 text-red-500 font-semibold">{error}</div>;
    if (!booking) return null;

    const event = booking.eventId;
    const host = event?.createdBy;
    const isFree = event?.ticketPrice === 0;

    const handlePayNow = async () => {
        setProcessingPayment(true);
        try {
            // 1. Create Order
            const orderRes = await api.post('/payments/create-order', {
                eventId: event._id,
                bookingId: booking._id,
            });

            const { paymentSessionId } = orderRes.data;

            // 2. Initialize Official Cashfree SDK
            const cashfree = await load({ mode: 'sandbox' });

            // 3. Open Official Cashfree Checkout Modal
            cashfree.checkout({
                paymentSessionId: paymentSessionId,
                returnUrl: `${window.location.origin}/payment-verify?order_id={order_id}&booking_id=${booking._id}`
            });
            // The browser will redirect to Cashfree or open the modal.
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to initiate payment');
            setProcessingPayment(false);
        }
    };

    const handleCancelBooking = async () => {
        if (!window.confirm('Are you sure you want to cancel this booking?')) return;
        try {
            await api.delete(`/bookings/${booking._id}`);
            toast.success('Booking cancelled successfully');
            setBooking({ ...booking, status: 'cancelled' });
            // Optionally redirect to /dashboard
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to cancel booking');
        }
    };

    const renderTimeline = () => {
        const isApproved = ['payment_pending', 'approved', 'confirmed'].includes(booking.status);
        const isPaid = booking.paymentStatus === 'paid' || booking.status === 'confirmed';
        const isCompleted = new Date(event.date) < new Date();

        const states = [
            { 
                id: 'requested', 
                title: 'Booking Requested', 
                desc: new Date(booking.createdAt).toLocaleString(), 
                status: 'completed' 
            },
            { 
                id: 'approved', 
                title: 'Host Approved', 
                desc: isApproved ? `Approved by ${host?.name}` : 'Waiting for Approval', 
                status: booking.status === 'rejected' ? 'rejected' : isApproved ? 'completed' : 'waiting' 
            },
            { 
                id: 'payment', 
                title: 'Payment Completed', 
                desc: isFree ? 'Free Event' : isPaid ? `Paid ₹${booking.amount}` : 'To Pay', 
                status: isFree || isPaid ? 'completed' : isApproved ? 'waiting' : 'pending'
            },
            { 
                id: 'ticket', 
                title: 'Ticket Generated', 
                desc: isPaid || isFree ? 'Ticket is ready' : 'Pending', 
                status: isPaid || isFree ? 'completed' : 'pending' 
            },
            { 
                id: 'event', 
                title: 'Event Completed', 
                desc: isCompleted ? 'Event has ended' : 'Upcoming', 
                status: booking.status === 'cancelled' ? 'pending' : isCompleted ? 'completed' : 'pending' 
            }
        ];

        if (booking.status === 'cancelled') {
            states.forEach(s => {
                if (s.id !== 'requested') s.status = 'rejected';
            });
            states.find(s => s.id === 'approved').title = 'Cancelled';
            states.find(s => s.id === 'approved').desc = 'Booking was cancelled';
        }

        return (
            <div className="space-y-0 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-300 before:to-transparent">
                {states.map((state, index) => {
                    const isCompleted = state.status === 'completed';
                    const isRejected = state.status === 'rejected';
                    const isWaiting = state.status === 'waiting';
                    
                    return (
                        <div key={state.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group py-4">
                            
                            <div className={`flex items-center justify-center w-10 h-10 rounded-full border-4 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 ${
                                isCompleted ? 'bg-green-500 border-green-200' : 
                                isRejected ? 'bg-red-500 border-red-200' : 
                                isWaiting ? 'bg-orange-500 border-orange-200 animate-pulse' : 
                                'bg-slate-200 border-white'
                            }`}>
                                {isCompleted && <CheckCircle2 className="w-5 h-5 text-white" />}
                                {isRejected && <XCircle className="w-5 h-5 text-white" />}
                                {isWaiting && <Clock className="w-5 h-5 text-white" />}
                                {state.status === 'pending' && <Circle className="w-3 h-3 text-slate-400 fill-current" />}
                            </div>
                            
                            <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-xl border border-slate-100 bg-white shadow-sm">
                                <div className="flex items-center justify-between mb-1">
                                    <h4 className={`font-bold ${isCompleted ? 'text-green-700' : isRejected ? 'text-red-700' : isWaiting ? 'text-orange-700' : 'text-slate-500'}`}>
                                        {state.title}
                                    </h4>
                                    {isWaiting && <Badge variant="warning" className="text-[10px]">Current</Badge>}
                                </div>
                                <p className="text-sm text-slate-500">{state.desc}</p>
                            </div>
                        </div>
                    );
                })}
            </div>
        );
    };

    return (
        <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
            {/* Event Banner */}
            <div className="bg-white rounded-3xl shadow-sm border border-gray-200 overflow-hidden">
                {event.image ? (
                    <img src={event.image} alt={event.title} className="w-full h-64 object-cover" />
                ) : (
                    <div className="w-full h-64 bg-gradient-to-r from-brand-600 to-brand-800 flex items-center justify-center">
                        <h2 className="text-4xl font-black text-white/50 tracking-widest uppercase">{event.category}</h2>
                    </div>
                )}
                <div className="p-8">
                    <Badge className="mb-4" variant="primary">{event.category}</Badge>
                    <h1 className="text-3xl font-bold font-outfit text-gray-900 mb-2">{event.title}</h1>
                    <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                        <div className="flex items-center gap-1.5"><Calendar className="h-4 w-4"/> {new Date(event.date).toLocaleDateString()}</div>
                        <div className="flex items-center gap-1.5"><Clock className="h-4 w-4"/> {event.startTime} - {event.endTime}</div>
                        <div className="flex items-center gap-1.5"><MapPin className="h-4 w-4"/> {event.location}</div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Left Column */}
                <div className="md:col-span-2 space-y-8">
                    {/* Booking Status Timeline */}
                    <Card>
                        <CardContent className="p-8">
                            <h2 className="text-xl font-bold text-gray-900 mb-6">Your Booking Status</h2>
                            {renderTimeline()}

                            {booking.status === 'pending' && (
                                <div className="mt-8 flex gap-4">
                                    <Button variant="outline" className="border-red-200 text-red-600 hover:bg-red-50" onClick={handleCancelBooking}>Cancel Request</Button>
                                </div>
                            )}

                            {(booking.status === 'payment_pending' || booking.status === 'approved') && (
                                <div className="mt-8 flex gap-4">
                                    <Button variant="primary" onClick={handlePayNow} disabled={processingPayment} className="flex-1">
                                        {processingPayment ? 'Opening Cashfree...' : 'Pay Now'}
                                    </Button>
                                    <Button variant="outline" className="border-red-200 text-red-600 hover:bg-red-50" onClick={handleCancelBooking}>Cancel</Button>
                                </div>
                            )}
                            
                            {booking.status === 'confirmed' && (
                                <div className="mt-8 flex gap-4">
                                    <Button variant="primary" className="flex-1" onClick={() => navigate(`/dashboard/bookings/${booking._id}/ticket`)}>
                                        <FileText className="mr-2 h-4 w-4" /> View Ticket
                                    </Button>
                                    <Button variant="outline" onClick={() => navigate(`/dashboard/bookings/${booking._id}/ticket?download=true`)}>
                                        <Download className="mr-2 h-4 w-4" /> Download
                                    </Button>
                                </div>
                            )}
                            
                            {booking.status === 'cancelled' && (
                                <div className="mt-8 flex flex-col items-center gap-4 text-center">
                                    <div className="p-4 bg-red-50 text-red-600 rounded-lg w-full font-medium">This booking has been cancelled.</div>
                                    <Button variant="primary" onClick={() => navigate(`/events/${event._id}`)} className="w-full">
                                        View Event / Register Again
                                    </Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Event Details */}
                    <Card>
                        <CardContent className="p-8">
                            <h2 className="text-xl font-bold text-gray-900 mb-4">Event Details</h2>
                            <p className="text-gray-600 whitespace-pre-line leading-relaxed mb-6">{event.description}</p>
                            
                            <div className="grid grid-cols-2 gap-6 pt-6 border-t border-gray-100">
                                <div>
                                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Venue</p>
                                    <p className="font-semibold text-gray-900">{event.location}</p>
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Seats Available</p>
                                    <p className="font-semibold text-gray-900">{event.availableSeats} / {event.totalSeats}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Right Column */}
                <div className="space-y-8">
                    {/* Host Info */}
                    <Card>
                        <CardContent className="p-6">
                            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Hosted By</h3>
                            <div className="flex items-center gap-4 mb-6">
                                <Avatar src={host?.avatar} fallback={host?.name} size="lg" />
                                <div>
                                    <h4 className="font-bold text-gray-900">{host?.name}</h4>
                                    <p className="text-sm text-gray-500">@{host?.username}</p>
                                </div>
                            </div>
                            <Link to={`/user/${host?._id || host?.username}`}>
                                <Button variant="outline" fullWidth>View Host Profile</Button>
                            </Link>
                        </CardContent>
                    </Card>

                    {/* Payment Section */}
                    <Card>
                        <CardContent className="p-6 bg-gray-900 text-white rounded-3xl">
                            <h3 className="text-lg font-bold mb-6 flex items-center gap-2"><CreditCard className="h-5 w-5"/> Payment Details</h3>
                            
                            <div className="space-y-3 text-sm text-gray-300 mb-6">
                                <div className="flex justify-between">
                                    <span>Ticket Price</span>
                                    <span className="font-medium text-white">{isFree ? 'Free' : `₹${event.ticketPrice}`}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Amount Payable</span>
                                    <span className="font-medium text-white">{isFree ? 'Free' : `₹${booking.amount}`}</span>
                                </div>
                                <div className="flex justify-between border-t border-gray-700 pt-3">
                                    <span>Payment Status</span>
                                    <span className={`font-bold ${booking.paymentStatus === 'paid' ? 'text-green-400' : 'text-orange-400'}`}>
                                        {booking.paymentStatus === 'paid' ? 'Paid' : booking.paymentStatus === 'not_required' ? 'Not Required' : 'Pending'}
                                    </span>
                                </div>
                            </div>

                            {(booking.status === 'payment_pending' || booking.status === 'approved') && (
                                <Button variant="primary" fullWidth onClick={handlePayNow} disabled={processingPayment} className="h-12 text-lg shadow-lg shadow-brand-500/30">
                                    {processingPayment ? 'Processing...' : `Pay Now To Confirm — ₹${booking.amount}`}
                                </Button>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
