import { useState, useEffect } from 'react';
import api from '../../utils/axios';
import { Users, Calendar, CreditCard, IndianRupee, Activity, TrendingUp } from 'lucide-react';
import Spinner from '../../components/ui/Spinner';

export default function AdminOverview() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalEvents: 0,
    totalBookings: 0,
    totalRevenue: 0,
    recentBookings: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const { data } = await api.get('/admin/stats');
      setStats(data);
    } catch (error) {
      console.error('Error fetching admin stats', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Spinner fullScreen />;

  const statCards = [
    { title: 'Total Revenue', value: `₹${stats.totalRevenue.toLocaleString()}`, icon: IndianRupee, color: 'text-green-600', bg: 'bg-green-100' },
    { title: 'Total Users', value: stats.totalUsers, icon: Users, color: 'text-blue-600', bg: 'bg-blue-100' },
    { title: 'Total Events', value: stats.totalEvents, icon: Calendar, color: 'text-brand-600', bg: 'bg-brand-100' },
    { title: 'Total Bookings', value: stats.totalBookings, icon: CreditCard, color: 'text-purple-600', bg: 'bg-purple-100' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard Overview</h1>
        <p className="text-gray-500 mt-1">Welcome to the Eventora Admin Control Panel.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div key={idx} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">{stat.title}</p>
                <p className="mt-2 text-3xl font-bold text-gray-900">{stat.value}</p>
              </div>
              <div className={`p-3 rounded-xl ${stat.bg} ${stat.color}`}>
                <Icon className="h-6 w-6" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main Chart Area Placeholder */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-gray-400" /> Revenue Analytics
            </h2>
            <select className="text-sm border-gray-200 rounded-lg text-gray-600">
              <option>Last 30 Days</option>
              <option>This Year</option>
            </select>
          </div>
          <div className="h-64 flex items-center justify-center bg-gray-50 rounded-lg border border-dashed border-gray-200 text-gray-400">
            [Chart Area: Revenue over time]
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2 mb-4">
            <Activity className="h-5 w-5 text-gray-400" /> Recent Activity
          </h2>
          <div className="space-y-4">
            {stats.recentBookings.length === 0 ? (
              <p className="text-gray-500 text-sm text-center py-4">No recent activity</p>
            ) : (
              stats.recentBookings.map((booking) => (
                <div key={booking._id} className="flex items-start gap-3 pb-4 border-b border-gray-50 last:border-0 last:pb-0">
                  <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center shrink-0">
                    <CreditCard className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-900 font-medium">
                      {booking.userId?.name || 'Unknown'} booked <span className="font-bold">{booking.eventId?.title || 'an event'}</span>
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {new Date(booking.createdAt).toLocaleString()} • {booking.amount === 0 ? 'Free' : `₹${booking.amount}`}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
        
      </div>
    </div>
  );
}
