import React, { useState } from 'react';
import api from '../../utils/axios';
import { Sparkles, Copy, X, Check, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';

const PromoteEventModal = ({ isOpen, onClose, eventId }) => {
    const [platform, setPlatform] = useState('instagram');
    const [tone, setTone] = useState('exciting');
    const [loading, setLoading] = useState(false);
    const [content, setContent] = useState(null);
    const [copied, setCopied] = useState(false);

    if (!isOpen) return null;

    const generateContent = async () => {
        setLoading(true);
        setContent(null);
        setCopied(false);
        try {
            const { data } = await api.post('/ai/event-marketing', {
                eventId,
                platform,
                tone
            });
            setContent(data.content);
        } catch (error) {
            toast.error(error.response?.data?.message || 'Unable to generate promotional content right now. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleCopy = () => {
        if (!content) return;
        
        let textToCopy = '';
        if (content.platform === 'email') {
            textToCopy = `Subject: ${content.subject}\n\n${content.content}`;
        } else {
            textToCopy = `${content.content}\n\n${(content.hashtags || []).join(' ')}`;
        }

        navigator.clipboard.writeText(textToCopy);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
                
                {/* Header */}
                <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                    <div>
                        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                            <Sparkles className="h-5 w-5 text-brand-500" />
                            Promote Your Event with AI
                        </h2>
                        <p className="text-sm text-gray-500 mt-1">Generate ready-to-share promotional content for your event.</p>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors p-2 hover:bg-gray-100 rounded-full">
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 overflow-y-auto flex-grow">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Platform</label>
                            <select 
                                value={platform}
                                onChange={(e) => setPlatform(e.target.value)}
                                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all"
                            >
                                <option value="instagram">Instagram</option>
                                <option value="linkedin">LinkedIn</option>
                                <option value="whatsapp">WhatsApp</option>
                                <option value="email">Email</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Tone</label>
                            <select 
                                value={tone}
                                onChange={(e) => setTone(e.target.value)}
                                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all"
                            >
                                <option value="exciting">Exciting</option>
                                <option value="professional">Professional</option>
                                <option value="casual">Casual</option>
                                <option value="student-friendly">Student-friendly</option>
                            </select>
                        </div>
                    </div>

                    {!content && !loading && (
                        <div className="text-center py-12 bg-brand-50/30 rounded-xl border border-brand-100/50 border-dashed">
                            <Sparkles className="h-10 w-10 text-brand-300 mx-auto mb-3" />
                            <p className="text-gray-500 max-w-sm mx-auto">
                                Click below to generate tailored promotional content for {platform === 'email' ? 'an' : 'your'} {platform} audience.
                            </p>
                        </div>
                    )}

                    {loading && (
                        <div className="text-center py-12 flex flex-col items-center justify-center">
                            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-500 mb-4"></div>
                            <p className="text-gray-500 font-medium">Creating your promotional content...</p>
                        </div>
                    )}

                    {content && !loading && (
                        <div className="bg-gray-50 rounded-xl border border-gray-200 overflow-hidden">
                            <div className="bg-gray-100/50 px-4 py-2 border-b border-gray-200 flex items-center justify-between">
                                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                                    {content.platform} Post
                                </span>
                            </div>
                            <div className="p-5 text-gray-800 whitespace-pre-wrap font-medium">
                                {content.platform === 'email' && (
                                    <div className="mb-4 pb-4 border-b border-gray-200">
                                        <span className="font-bold text-gray-900">Subject:</span> {content.subject}
                                    </div>
                                )}
                                {content.content}
                                
                                {content.hashtags && content.hashtags.length > 0 && (
                                    <div className="mt-6 text-brand-600 font-semibold break-words">
                                        {content.hashtags.join(' ')}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex flex-col-reverse sm:flex-row justify-between items-center gap-3">
                    <button 
                        onClick={onClose}
                        className="w-full sm:w-auto px-6 py-2.5 rounded-xl font-semibold text-gray-600 hover:bg-gray-200 transition-colors"
                    >
                        Close
                    </button>
                    
                    <div className="flex w-full sm:w-auto gap-3">
                        {content && (
                            <button 
                                onClick={handleCopy}
                                className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-semibold border-2 border-gray-200 text-gray-700 hover:bg-gray-100 transition-all"
                            >
                                {copied ? <><Check className="h-4 w-4 text-green-500" /> Copied!</> : <><Copy className="h-4 w-4" /> Copy Content</>}
                            </button>
                        )}
                        <button 
                            onClick={generateContent}
                            disabled={loading}
                            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-bold text-white transition-all shadow-sm ${
                                loading ? 'bg-brand-400 cursor-not-allowed' : 'bg-brand-600 hover:bg-brand-700 hover:shadow-md'
                            }`}
                        >
                            {content ? <><RefreshCw className="h-4 w-4" /> Regenerate</> : <><Sparkles className="h-4 w-4" /> Generate Content</>}
                        </button>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default PromoteEventModal;
