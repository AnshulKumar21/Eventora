import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { CreditCard, ArrowUpRight, ArrowDownLeft, Clock, CheckCircle2, XCircle } from 'lucide-react';
import api from '../utils/axios';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import toast from 'react-hot-toast';

export default function PaymentHistory() {
  const { user } = useContext(AuthContext);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPayments();
  }, []);

  const fetchPayments = async () => {
    try {
      const { data } = await api.get('/payments/history');
      setPayments(data.payments || []);
    } catch (error) {
      toast.error('Failed to load payment history');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Spinner fullScreen />;

  const getStatusIcon = (status) => {
    switch(status) {
      case 'paid': return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case 'failed': return <XCircle className="h-5 w-5 text-red-500" />;
      default: return <Clock className="h-5 w-5 text-yellow-500" />;
    }
  };

  const getStatusBadge = (status) => {
    switch(status) {
      case 'paid': return <Badge variant="success">Completed</Badge>;
      case 'failed': return <Badge variant="danger">Failed</Badge>;
      default: return <Badge variant="warning">Pending</Badge>;
    }
  };

  return (
    <div className="space-y-8 pb-12 animate-fade-in">
      
      {/* Header */}
      <Card className="bg-white border-gray-200 backdrop-blur-sm">
        <CardContent className="p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20 shadow-lg shadow-blue-500/10">
              <CreditCard className="h-7 w-7 text-blue-400" />
            </div>
            <div>
              <h1 className="text-3xl font-bold font-outfit text-gray-900 mb-1">Payment History</h1>
              <p className="text-gray-500 text-sm">Your recent transactions and invoices</p>
            </div>
          </div>
          
          <div className="bg-gray-50 px-6 py-4 rounded-2xl border border-gray-200 shadow-inner min-w-[200px]">
            <p className="text-sm text-gray-500 mb-1">Total Spent</p>
            <p className="text-3xl font-bold text-gray-900">
              ₹{payments.reduce((acc, curr) => curr.status === 'paid' ? acc + curr.amount : acc, 0)}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Transactions List */}
      <Card>
        <CardHeader className="border-b border-gray-200">
          <CardTitle>Recent Transactions</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {payments.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              <div className="h-16 w-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-gray-200">
                <CreditCard className="h-8 w-8 opacity-50" />
              </div>
              <p>No payment history found.</p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {payments.map(payment => (
                <li key={payment._id} className="p-6 hover:bg-gray-50 transition-colors flex flex-col sm:flex-row justify-between gap-6">
                  <div className="flex items-start gap-4">
                    <div className="mt-1 bg-gray-50 rounded-full p-2 border border-gray-200">
                      {getStatusIcon(payment.status)}
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900 text-lg mb-1">{payment.eventId?.title || 'Unknown Event'}</h4>
                      <p className="text-sm text-gray-500 mb-2">Order ID: {payment.orderId}</p>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-gray-500">
                          {new Date(payment.createdAt).toLocaleDateString()} at {new Date(payment.createdAt).toLocaleTimeString()}
                        </span>
                        {getStatusBadge(payment.status)}
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-left sm:text-right flex flex-col justify-center sm:justify-start">
                    <p className="text-xl font-bold text-gray-900 mb-1 flex items-center sm:justify-end gap-1">
                      <ArrowUpRight className="h-4 w-4 text-red-400" /> ₹{payment.amount}
                    </p>
                    <p className="text-xs text-gray-500 uppercase tracking-wider">{payment.paymentMethod}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

    </div>
  );
}
