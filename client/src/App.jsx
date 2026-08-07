import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/layout/Footer';
import ToastProvider from './components/ui/Toast';
import Home from './pages/Home';
import EventDetail from './pages/EventDetail';
import Login from './pages/Login';
import Register from './pages/Register';
import UserDashboard from './pages/UserDashboard';
import DashboardLayout from './components/layout/DashboardLayout';
import CreateEvent from './pages/CreateEvent';
import Profile from './pages/Profile';
import ForgotPassword from './pages/ForgotPassword';
import Bookmarks from './pages/Bookmarks'; 
import PaymentHistory from './pages/PaymentHistory';
import HostDashboard from './pages/HostDashboard';
import PaymentSuccess from './pages/PaymentSuccess';
import PaymentFailed from './pages/PaymentFailed';
import PaymentVerify from './pages/PaymentVerify';
import AIChatbot from './components/ai/AIChatbot';
import Events from './pages/Events';
import Placeholder from './pages/Placeholder';
import Settings from './pages/Settings';
import HostEventManagement from './pages/HostEventManagement';
import EditEvent from './pages/EditEvent';
import BookingDetails from './pages/BookingDetails';
import PublicProfile from './pages/PublicProfile';
import Ticket from './pages/Ticket';
import Messages from './pages/Messages';
import Notifications from './pages/Notifications';

// Admin Imports
import AdminRoute from './components/admin/AdminRoute';
import AdminLayout from './components/admin/AdminLayout';
import AdminOverview from './pages/admin/AdminOverview';
import AdminUsers from './pages/admin/AdminUsers';
import AdminEvents from './pages/admin/AdminEvents';
import AdminBookings from './pages/admin/AdminBookings';

function App() {
    return (
        <Router>
            <ToastProvider />
            <div className="flex flex-col min-h-screen">
                <Navbar />
                <main className="flex-grow pt-24 pb-12">
                    <Routes>
                        {/* Public Routes */}
                        <Route path="/" element={<Home />} />
                        <Route path="/events" element={<Events />} />
                        <Route path="/events/:id" element={<EventDetail />} />
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />
                        <Route path="/forgot-password" element={<ForgotPassword />} />
                        <Route path="/payment-success" element={<PaymentSuccess />} />
                        <Route path="/payment-failed" element={<PaymentFailed />} />
                        <Route path="/payment-verify" element={<PaymentVerify />} />
                        
                        {/* Placeholder Routes for Footer & Navbar Links */}
                        <Route path="/pricing" element={<Placeholder title="Pricing" />} />
                        <Route path="/ai-features" element={<Placeholder title="AI Features" />} />
                        <Route path="/about" element={<Placeholder title="About Us" />} />
                        <Route path="/careers" element={<Placeholder title="Careers" />} />
                        <Route path="/blog" element={<Placeholder title="Blog" />} />
                        <Route path="/contact" element={<Placeholder title="Contact Us" />} />
                        <Route path="/terms" element={<Placeholder title="Terms of Service" />} />
                        <Route path="/privacy" element={<Placeholder title="Privacy Policy" />} />
                        <Route path="/cookies" element={<Placeholder title="Cookie Policy" />} />
                        <Route path="/refunds" element={<Placeholder title="Refund Policy" />} />

                        <Route path="/messages" element={<Messages />} />
                        <Route path="/notifications" element={<Notifications />} />
                        <Route path="/user/:identifier" element={<PublicProfile />} />
                        
                        {/* Protected Routes with Sidebar */}
                        <Route element={<DashboardLayout />}>
                            <Route path="/dashboard" element={<UserDashboard />} />
                            <Route path="/host" element={<HostDashboard />} />
                            <Route path="/create" element={<CreateEvent />} />
                            <Route path="/profile" element={<Profile />} />
                            <Route path="/bookmarks" element={<Bookmarks />} />
                            <Route path="/payments" element={<PaymentHistory />} />
                            <Route path="/settings" element={<Settings />} />
                            <Route path="/tickets" element={<UserDashboard />} />
                            <Route path="/dashboard/bookings/:id" element={<BookingDetails />} />
                            <Route path="/dashboard/bookings/:id/ticket" element={<Ticket />} />
                            <Route path="/host/events" element={<HostDashboard />} />
                            <Route path="/host/events/:id" element={<HostEventManagement />} />
                            <Route path="/host/events/:id/edit" element={<EditEvent />} />
                        </Route>

                        {/* Admin Routes */}
                        <Route element={<AdminRoute />}>
                            <Route element={<AdminLayout />}>
                                <Route path="/admin" element={<AdminOverview />} />
                                <Route path="/admin/users" element={<AdminUsers />} />
                                <Route path="/admin/events" element={<AdminEvents />} />
                                <Route path="/admin/bookings" element={<AdminBookings />} />
                                <Route path="/admin/settings" element={<Placeholder title="Admin Settings" />} />
                            </Route>
                        </Route>

                        <Route path="*" element={
                            <div className="flex items-center justify-center min-h-[60vh]">
                                <h1 className="text-3xl font-bold font-outfit text-gray-900">404 - Page Not Found</h1>
                            </div>
                        } />
                    </Routes>
                </main>
                <Footer />
                <AIChatbot />
            </div>
        </Router>
    );
}

export default App;
