import React, { useEffect, useState, useRef } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { Loader2, Download, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/axios';

export default function Ticket() {
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    
    const [ticket, setTicket] = useState(null);
    const [loading, setLoading] = useState(true);
    const [downloading, setDownloading] = useState(false);
    const ticketRef = useRef(null);

    const shouldDownload = searchParams.get('download') === 'true';

    useEffect(() => {
        const fetchTicket = async () => {
            try {
                const res = await api.get(`/bookings/${id}/ticket`);
                if (res.data.success) {
                    setTicket(res.data.ticket);
                }
            } catch (err) {
                console.error(err);
                toast.error(err.response?.data?.message || 'Failed to load ticket.');
                navigate(`/dashboard/bookings/${id}`);
            } finally {
                setLoading(false);
            }
        };
        fetchTicket();
    }, [id, navigate]);

    useEffect(() => {
        if (ticket && shouldDownload && !downloading) {
            handleDownload();
        }
    }, [ticket, shouldDownload]);

    const handleDownload = async () => {
        if (!ticketRef.current || downloading) return;
        setDownloading(true);
        toast.success('Preparing your PDF...');
        
        try {
            await document.fonts.ready;
            
            const element = ticketRef.current;
            
            const canvas = await html2canvas(element, {
                scale: 2,
                useCORS: true,
                logging: false,
                backgroundColor: '#ffffff',
                windowWidth: element.scrollWidth,
                windowHeight: element.scrollHeight
            });

            const imgData = canvas.toDataURL('image/png');
            
            const pdf = new jsPDF({
                orientation: canvas.width > canvas.height ? 'landscape' : 'portrait',
                unit: 'px',
                format: [canvas.width, canvas.height]
            });

            pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
            pdf.save(`Eventora_React_${ticket.ticketId}.pdf`);
        } catch (error) {
            console.error('PDF generation error:', error);
            toast.error('Failed to generate PDF. Please try again.');
        } finally {
            setDownloading(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center p-4">
                <Loader2 className="h-8 w-8 text-brand-500 animate-spin mb-4" />
                <p className="text-gray-500 font-medium">Preparing your ticket...</p>
            </div>
        );
    }

    if (!ticket) return null;

    // Formatting Helpers
    const times = [ticket.event.startTime, ticket.event.endTime].filter(Boolean);
    const uniqueTimes = [...new Set(times)];
    const eventTime = uniqueTimes.join(' - ');
    const eventAddress = [ticket.event.address, ticket.event.city].filter(Boolean).join(', ');

    return (
        <div className="max-w-3xl mx-auto px-4 py-8">
            <button 
                onClick={() => navigate(`/dashboard/bookings/${id}`)}
                className="flex items-center text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors mb-6 print:hidden"
            >
                <ArrowLeft className="w-4 h-4 mr-2" /> Back to Booking
            </button>
            
            <div className="flex justify-between items-center mb-6 print:hidden">
                <h1 className="text-2xl font-bold font-outfit text-gray-900">Your Ticket</h1>
                <button
                    onClick={handleDownload}
                    disabled={downloading}
                    className="flex items-center px-4 py-2 bg-brand-600 text-white rounded-xl hover:bg-brand-700 transition font-medium disabled:opacity-70"
                >
                    {downloading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}
                    {downloading ? 'Downloading...' : 'Download PDF'}
                </button>
            </div>

            {/* Ticket PDF Container */}
            <div 
                className="bg-white shadow-xl border border-gray-200 overflow-visible" 
                ref={ticketRef}
            >
                {/* Header Section */}
                <div className="bg-brand-50 text-center py-10 border-b border-brand-200">
                    <div className="text-brand-600 font-bold tracking-[0.2em] uppercase text-xs mb-4">
                        Official Eventora Ticket
                    </div>
                    <h2 className="text-4xl md:text-5xl font-black font-outfit text-gray-900 uppercase px-4 leading-tight">
                        {ticket.event.title || 'Untitled Event'}
                    </h2>
                    {ticket.event.category && (
                        <div className="mt-4 inline-block bg-brand-600 text-white text-xs font-bold px-4 py-1.5 rounded-full uppercase tracking-wider">
                            {ticket.event.category}
                        </div>
                    )}
                </div>

                {/* Event Details Section */}
                <div className="p-8 md:p-12 border-b-2 border-dashed border-gray-200">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
                        <div>
                            <div className="text-gray-400 text-xs uppercase tracking-wider font-bold mb-1">Date</div>
                            <div className="text-gray-900 font-bold text-lg md:text-xl">
                                {ticket.event.date ? new Date(ticket.event.date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : 'TBD'}
                            </div>
                        </div>
                        <div>
                            <div className="text-gray-400 text-xs uppercase tracking-wider font-bold mb-1">Time</div>
                            <div className="text-gray-900 font-bold text-lg md:text-xl">{eventTime || 'TBD'}</div>
                        </div>
                        <div className="col-span-1 md:col-span-2 mt-2">
                            <div className="text-gray-400 text-xs uppercase tracking-wider font-bold mb-1">Venue</div>
                            <div className="text-gray-900 font-bold text-lg md:text-xl">{ticket.event.location || 'TBD'}</div>
                        </div>
                        {eventAddress && (
                            <div className="col-span-1 md:col-span-2 -mt-4">
                                <div className="text-gray-400 text-xs uppercase tracking-wider font-bold mb-1">Full Address</div>
                                <div className="text-gray-600 font-medium text-base">{eventAddress}</div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Attendee & Host Section */}
                <div className="p-8 md:p-12 border-b-2 border-dashed border-gray-200 bg-gray-50">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
                        <div>
                            <div className="text-gray-400 text-xs uppercase tracking-wider font-bold mb-1">Attendee</div>
                            <div className="text-gray-900 font-bold text-lg md:text-xl">{ticket.attendee.name}</div>
                            {ticket.attendee.email && (
                                <div className="text-gray-500 text-sm mt-1">{ticket.attendee.email}</div>
                            )}
                        </div>
                        <div>
                            <div className="text-gray-400 text-xs uppercase tracking-wider font-bold mb-1">Hosted By</div>
                            <div className="text-gray-900 font-bold text-lg md:text-xl">{ticket.host.name || 'Anonymous'}</div>
                        </div>
                    </div>
                </div>

                {/* Booking & Payment Details Section */}
                <div className="p-8 md:p-12 bg-white">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                        <div>
                            <div className="text-gray-400 text-xs uppercase tracking-wider font-bold mb-1">Ticket ID</div>
                            <div className="text-gray-900 font-mono font-bold text-base md:text-lg">{ticket.ticketId}</div>
                        </div>
                        <div>
                            <div className="text-gray-400 text-xs uppercase tracking-wider font-bold mb-1">Booking ID</div>
                            <div className="text-gray-900 font-mono font-bold text-base md:text-lg truncate" title={ticket.bookingId}>{ticket.bookingId.slice(0,8)}...</div>
                        </div>
                        <div>
                            <div className="text-gray-400 text-xs uppercase tracking-wider font-bold mb-1">Amount Paid</div>
                            <div className="text-brand-600 font-black text-xl md:text-2xl">₹{ticket.payment.amount}</div>
                        </div>
                        <div>
                            <div className="text-gray-400 text-xs uppercase tracking-wider font-bold mb-1">Payment Status</div>
                            <div className="inline-block bg-green-100 text-green-700 font-bold px-3 py-1.5 rounded-sm text-sm tracking-wider uppercase mt-1">
                                {ticket.payment.status}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer Section */}
                <div className="bg-gray-900 text-gray-400 text-center py-5 text-xs font-medium tracking-widest uppercase">
                    Eventora • Please keep this ticket with you for event entry
                </div>
            </div>
        </div>
    );
}
