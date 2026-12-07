import React, { useState, useContext, useEffect } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { Check, Eye, EyeOff } from 'lucide-react';
import api from '../utils/axios';

const EVENT_CATEGORIES = [
    "Technology", "Business", "Music", "Art", "Sports", 
    "Education", "Health", "Food", "Travel", "Gaming", 
    "Science", "Community", "Networking", "Workshop", 
    "Hackathon", "Conference", "Meetup", "Webinar", 
    "Dance", "Party"
];

const Register = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [otp, setOtp] = useState('');
    const [step, setStep] = useState(1);
    const [interests, setInterests] = useState([]);
    const [resendTimer, setResendTimer] = useState(0);
    const [resending, setResending] = useState(false);
    const [info, setInfo] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const { register, verifyOTP } = useContext(AuthContext);
    const navigate = useNavigate();

    useEffect(() => {
        if (resendTimer <= 0) return;
        const id = setInterval(() => setResendTimer((prev) => prev - 1), 1000);
        return () => clearInterval(id);
    }, [resendTimer]);

    const handleResendOTP = async () => {
        if (resendTimer > 0 || resending) return;
        setResending(true);
        setError('');
        setInfo('');
        try {
            await api.post('/auth/resend-otp', { email });
            setInfo('A new OTP has been sent to your email (valid for 4 minutes).');
            setResendTimer(30);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to resend OTP');
        } finally {
            setResending(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setInfo('');
        try {
            if (step === 1) {
                await register(name, email, password);
                setResendTimer(30);
                setStep(2);
                setError('');
            } else if (step === 2) {
                await verifyOTP(email, otp);
                setStep(3); // Go to Interests step
            } else if (step === 3) {
                // Save interests and go to dashboard
                await api.put('/profile', { interests });
                navigate('/dashboard');
            }
        } catch (err) {
            setError(typeof err === 'string' ? err : err?.message || 'Request failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-md mx-auto mt-16 bg-white p-8 rounded-xl shadow-lg border border-gray-100">
            <div className="text-center mb-8">
                <h2 className="text-3xl font-extrabold text-gray-900 mb-2">
                    {step === 1 ? 'Create an Account' : step === 2 ? 'Verify Email' : 'Select Interests'}
                </h2>
                <p className="text-gray-500">
                    {step === 3 ? 'Personalize your Eventora experience' : 'Join Eventora today'}
                </p>
            </div>

            {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-6 text-center shadow-inner border border-red-100">{error}</div>}
            {info && <div className="bg-green-50 text-green-700 p-3 rounded-lg mb-6 text-center border border-green-200">{info}</div>}

            <form onSubmit={handleSubmit} className="space-y-5">
                {step === 1 && (
                    <>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Full Name</label>
                            <input
                                type="text"
                                required
                                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-gray-700 transition shadow-sm"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Email Address</label>
                            <input
                                type="email"
                                required
                                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-gray-700 transition shadow-sm"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Password</label>
                            <div className="relative">
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    required
                                    className="w-full px-4 py-3 pr-11 rounded-lg border border-gray-300 focus:ring-2 focus:ring-gray-700 transition shadow-sm"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800"
                                >
                                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                                </button>
                            </div>
                        </div>
                    </>
                )}
                
                {step === 2 && (
                    <div>
                        <p className="text-sm text-green-700 bg-green-50 p-3 mb-4 rounded border border-green-200">
                            An OTP has been sent to your email. Please verify your account.
                        </p>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Verification Code (OTP)</label>
                        <input
                            type="text"
                            required
                            placeholder="6-digit code"
                            className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-gray-700 transition shadow-sm font-bold tracking-widest text-center text-lg"
                            value={otp}
                            onChange={(e) => setOtp(e.target.value)}
                            maxLength="6"
                        />
                        <div className="text-right mt-2">
                            <button
                                type="button"
                                onClick={handleResendOTP}
                                disabled={resendTimer > 0 || resending}
                                className="text-sm font-semibold text-gray-800 hover:underline disabled:text-gray-400 disabled:no-underline disabled:cursor-not-allowed"
                            >
                                {resending ? 'Sending...' : resendTimer > 0 ? `Resend OTP in ${resendTimer}s` : 'Resend OTP'}
                            </button>
                        </div>
                    </div>
                )}

                {step === 3 && (
                    <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
                        <div className="grid grid-cols-2 gap-3">
                            {EVENT_CATEGORIES.map(category => (
                                <button
                                    key={category}
                                    type="button"
                                    onClick={() => {
                                        setInterests(prev => 
                                            prev.includes(category)
                                                ? prev.filter(i => i !== category)
                                                : [...prev, category]
                                        );
                                    }}
                                    className={`px-3 py-2 rounded-lg border text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                                        interests.includes(category) 
                                        ? 'bg-brand-50 border-brand-500 text-brand-700' 
                                        : 'bg-white border-gray-200 text-gray-600 hover:border-brand-300'
                                    }`}
                                >
                                    {interests.includes(category) && <Check className="w-4 h-4" />}
                                    {category}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-gray-900 text-white font-bold py-3 rounded-lg hover:bg-black focus:ring-4 focus:ring-gray-200 transition shadow-md mt-4"
                >
                    {loading ? 'Processing...' : step === 1 ? 'Sign Up' : step === 2 ? 'Verify OTP' : 'Finish & Go to Dashboard'}
                </button>
            </form>

            {step === 1 && (
                <p className="text-center mt-6 text-gray-600">
                    Already have an account? <Link to="/login" className="text-gray-900 font-bold hover:underline">Sign in</Link>
                </p>
            )}
        </div>
    );
};

export default Register;
