import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../utils/axios';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function PaymentVerify() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const [status, setStatus] = useState('Verifying your payment...');
    const hasRun = useRef(false);

    useEffect(() => {
        const verify = async () => {
            if (hasRun.current) return;
            hasRun.current = true;
            
            const orderId = searchParams.get('order_id');
            const bookingId = searchParams.get('booking_id');

            if (!orderId) {
                toast.error('Invalid payment return.');
                navigate('/dashboard');
                return;
            }

            try {
                // Wait a tiny bit for webhook/Cashfree state to sync if needed
                await new Promise(res => setTimeout(res, 1500));

                const res = await api.post('/payments/verify', { orderId, upiId: 'cashfree_hosted' });
                
                if (res.data.success) {
                    toast.success('Payment successful! Your ticket is confirmed.');
                    if (bookingId) {
                        navigate(`/dashboard/bookings/${bookingId}`);
                    } else {
                        navigate('/payment-success');
                    }
                } else if (res.data.status === 'ACTIVE') {
                    setStatus('Payment is pending or incomplete. You can check back later.');
                    // Do not show an error toast, just navigate back
                    if (bookingId) {
                        navigate(`/dashboard/bookings/${bookingId}`);
                    } else {
                        navigate('/dashboard');
                    }
                } else {
                    toast.error(res.data.message || 'Payment failed.');
                    if (bookingId) {
                        navigate(`/dashboard/bookings/${bookingId}`);
                    } else {
                        navigate('/payment-failed');
                    }
                }
            } catch (error) {
                console.error(error);
                toast.error('Payment verification failed.');
                if (bookingId) {
                    navigate(`/dashboard/bookings/${bookingId}`);
                } else {
                    navigate('/dashboard');
                }
            }
        };

        verify();
    }, [searchParams, navigate]);

    return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center p-4 bg-gray-50">
            <div className="bg-white p-10 rounded-3xl shadow-xl flex flex-col items-center max-w-sm w-full text-center border border-gray-100">
                <Loader2 className="h-12 w-12 text-brand-500 animate-spin mb-6" />
                <h2 className="text-2xl font-bold text-gray-900 mb-2 font-outfit">Hold on tight</h2>
                <p className="text-gray-500">{status}</p>
                <p className="text-xs text-gray-400 mt-4">Please do not refresh or close this page.</p>
            </div>
        </div>
    );
}
