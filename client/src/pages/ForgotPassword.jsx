import { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, ShieldCheck, ArrowRight, CheckCircle2, Eye, EyeOff, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/axios';
import { AuthContext } from '../context/AuthContext';
import { Card, CardContent } from '../components/ui/Card';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';

const generateStrongPassword = (length = 12) => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#$!';
  const array = new Uint32Array(length);
  window.crypto.getRandomValues(array);
  return Array.from(array, (num) => chars[num % chars.length]).join('');
};

export default function ForgotPassword() {
  const navigate = useNavigate();
  const { login } = useContext(AuthContext);
  const [step, setStep] = useState(1); // 1: Email, 2: OTP, 3: New Password
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleRequestOTP = async (e) => {
    e.preventDefault();
    if (!email) return toast.error('Please enter your email');
    
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      toast.success('OTP sent to your email');
      setStep(2);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) return toast.error('Enter a valid 6-digit OTP');
    
    // We don't verify OTP separately on backend, we just pass it to the reset endpoint
    // but we move to step 3 on UI first.
    setStep(3);
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) return toast.error('Password must be at least 6 characters');
    
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { email, otp, newPassword });
      try {
        const userData = await login(email, newPassword);
        toast.success('Password updated and logged in!');
        navigate(userData?.role === 'admin' ? '/admin' : '/dashboard');
      } catch {
        toast.success('Password reset successfully! Please sign in.');
        navigate('/login');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 relative pb-12">
      {/* Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-brand-500/10 blur-[120px] rounded-full pointer-events-none" />

      <Card className="w-full max-w-md relative z-10 bg-white/80 backdrop-blur-xl border-gray-200 animate-fade-in mt-12">
        <CardContent className="p-8">
          <div className="text-center mb-8">
            <div className="mx-auto w-12 h-12 bg-brand-500/10 rounded-full flex items-center justify-center mb-4 border border-brand-500/20">
              <ShieldCheck className="h-6 w-6 text-brand-500" />
            </div>
            <h1 className="text-3xl font-bold font-outfit text-gray-900 mb-2">Reset Password</h1>
            <p className="text-gray-500 text-sm">
              {step === 1 && "Enter your email to receive a recovery code"}
              {step === 2 && "Enter the 6-digit code sent to your email"}
              {step === 3 && "Create a new, secure password"}
            </p>
          </div>

          {step === 1 && (
            <form onSubmit={handleRequestOTP} className="space-y-5 animate-scale-in">
              <Input
                label="Email Address"
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                leftIcon={<Mail className="h-4 w-4" />}
                required
              />
              <Button type="submit" fullWidth isLoading={loading} className="mt-6 shadow-lg shadow-brand-500/25">
                Send Reset Code <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleVerifyOTP} className="space-y-5 animate-scale-in">
              <div className="bg-brand-500/10 border border-brand-500/20 rounded-lg p-3 text-center mb-4 text-sm text-brand-600">
                Code sent to <strong>{email}</strong>
              </div>
              <Input
                label="Verification Code (OTP)"
                type="text"
                placeholder="000000"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                maxLength={6}
                required
                className="text-center tracking-widest text-xl font-bold"
              />
              <Button type="submit" fullWidth className="mt-6 shadow-lg shadow-brand-500/25">
                Verify Code
              </Button>
              <div className="text-center mt-4">
                <button type="button" onClick={() => setStep(1)} className="text-sm text-gray-400 hover:text-gray-900 transition-colors">
                  Wrong email? Go back
                </button>
              </div>
            </form>
          )}

          {step === 3 && (
            <form onSubmit={handleResetPassword} className="space-y-5 animate-scale-in">
              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setNewPassword(generateStrongPassword());
                    setShowPassword(true);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:text-brand-700 transition-colors"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Generate Strong Password
                </button>
              </div>
              <Input
                label="New Password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                leftIcon={<Lock className="h-4 w-4" />}
                rightIcon={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="text-gray-500 hover:text-gray-800"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
                required
                minLength={6}
              />
              <Button type="submit" fullWidth isLoading={loading} className="mt-6 shadow-lg shadow-brand-500/25">
                Update Password & Log In <CheckCircle2 className="h-4 w-4 ml-2" />
              </Button>
              <div className="text-center mt-4">
                <button type="button" onClick={() => setStep(2)} className="text-sm text-gray-400 hover:text-gray-900 transition-colors">
                  Back to OTP step
                </button>
              </div>
            </form>
          )}

          {step === 1 && (
            <p className="text-center mt-6 text-sm text-gray-400">
              Remember your password?{' '}
              <Link to="/login" className="text-gray-900 hover:text-brand-500 font-medium transition-colors">
                Sign in
              </Link>
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
