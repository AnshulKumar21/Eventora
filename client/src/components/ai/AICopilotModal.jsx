import { useState } from 'react';
import { Sparkles, Wand2, X, Loader2, Check } from 'lucide-react';
import api from '../../utils/axios';
import toast from 'react-hot-toast';

export default function AICopilotModal({ isOpen, onClose, onApply }) {
  const [idea, setIdea] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  if (!isOpen) return null;

  const handleGenerate = async () => {
    if (!idea.trim()) {
      toast.error('Please describe your event idea');
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const response = await api.post('/ai/event-planner', { idea });
      setResult(response.data.eventDraft);
      toast.success('Event draft generated successfully!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to generate the event draft right now. You can continue creating the event manually or try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleApply = () => {
    if (!result) return;
    onApply({
      title: result.title || '',
      description: result.description || '',
      category: result.category || '',
      eventType: result.eventType || 'offline',
      totalSeats: result.totalSeats?.toString() || '',
      ticketPrice: result.ticketPrice?.toString() || '0',
      visibility: result.visibility || 'public',
      agenda: result.agenda || [],
      faqs: result.faqs || [],
    });
    toast.success('Event draft applied! Review and adjust as needed.');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-brand-50 to-blue-50">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-brand-500" />
            <h2 className="text-lg font-semibold text-gray-900">AI Event Copilot</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {!result ? (
            <div className="space-y-3 animate-fade-in">
              <label className="text-sm font-medium text-gray-700">What are you planning?</label>
              <textarea
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                placeholder="e.g. A 4-hour React workshop for 100 college students in Jalandhar"
                className="w-full min-h-[120px] rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500/50 resize-y transition-all"
              />
            </div>
          ) : (
            <div className="space-y-4 animate-fade-in">
              <div className="rounded-xl border border-brand-100 bg-brand-50/50 p-4 max-h-[300px] overflow-y-auto space-y-3 text-sm">
                <div>
                  <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Title</span>
                  <p className="text-gray-900 font-medium">{result.title}</p>
                </div>
                <div>
                  <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Category</span>
                  <p className="text-gray-900">{result.category} • {result.eventType}</p>
                </div>
                <div>
                  <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Details</span>
                  <p className="text-gray-900">{result.totalSeats} seats • ₹{result.ticketPrice}</p>
                </div>
                <div>
                  <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Description Snippet</span>
                  <p className="text-gray-700 line-clamp-3 mt-1">{result.description}</p>
                </div>
                {(result.agenda?.length > 0 || result.faqs?.length > 0) && (
                  <p className="text-xs text-brand-600 font-medium pt-2">
                    + Generated {result.agenda?.length || 0} agenda items and {result.faqs?.length || 0} FAQs
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          {!result ? (
            <button
              onClick={handleGenerate}
              disabled={loading || !idea.trim()}
              className="px-4 py-2 rounded-lg bg-brand-500 text-sm font-medium text-white flex items-center gap-2 hover:bg-brand-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating draft...
                </>
              ) : (
                <>
                  <Wand2 className="h-4 w-4" />
                  Generate Event Draft
                </>
              )}
            </button>
          ) : (
            <button
              onClick={handleApply}
              className="px-4 py-2 rounded-lg bg-green-500 text-sm font-medium text-white flex items-center gap-2 hover:bg-green-600 transition-all shadow-lg shadow-green-500/20"
            >
              <Check className="h-4 w-4" />
              Apply to Form
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
