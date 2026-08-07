import { useState } from 'react';
import { Sparkles, Wand2, FileText, ListTodo, HelpCircle, Lightbulb, Loader2, ChevronDown, ChevronUp, Check, Copy } from 'lucide-react';
import api from '../../utils/axios';
import toast from 'react-hot-toast';

/**
 * AIAssistant — Collapsible AI panel for event creation page.
 * Provides tools to generate descriptions, agendas, FAQs, and full event drafts.
 */
export default function AIAssistant({ formData, onApply }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('description');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [eventIdea, setEventIdea] = useState('');

  const tools = [
    { id: 'description', label: 'Description', icon: FileText, color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/20' },
    { id: 'agenda', label: 'Agenda', icon: ListTodo, color: 'text-green-400', bg: 'bg-green-500/10 border-green-500/20' },
    { id: 'faqs', label: 'FAQs', icon: HelpCircle, color: 'text-yellow-400', bg: 'bg-yellow-500/10 border-yellow-500/20' },
    { id: 'planner', label: 'AI Planner', icon: Lightbulb, color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/20' },
  ];

  const generate = async () => {
    if (activeTab !== 'planner' && !formData.title) {
      toast.error('Please enter an event title first');
      return;
    }
    if (activeTab === 'planner' && !eventIdea.trim()) {
      toast.error('Please describe your event idea');
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      let response;

      switch (activeTab) {
        case 'description':
          response = await api.post('/ai/generate-description', {
            title: formData.title,
            category: formData.category,
            eventType: formData.eventType,
            location: formData.location,
          });
          setResult({ type: 'description', data: response.data.description });
          break;

        case 'agenda':
          response = await api.post('/ai/generate-agenda', {
            title: formData.title,
            category: formData.category,
            description: formData.description,
            duration: '4 hours',
          });
          setResult({ type: 'agenda', data: response.data.agenda });
          break;

        case 'faqs':
          response = await api.post('/ai/generate-faqs', {
            title: formData.title,
            category: formData.category,
            description: formData.description,
            ticketPrice: formData.ticketPrice,
            eventType: formData.eventType,
            location: formData.location,
          });
          setResult({ type: 'faqs', data: response.data.faqs });
          break;

        case 'planner':
          response = await api.post('/ai/event-planner', {
            idea: eventIdea,
          });
          setResult({ type: 'planner', data: response.data.eventDraft });
          break;
      }

      toast.success('AI content generated!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'AI generation failed');
    } finally {
      setLoading(false);
    }
  };

  const applyResult = () => {
    if (!result) return;

    switch (result.type) {
      case 'description':
        onApply({ description: result.data });
        toast.success('Description applied!');
        break;
      case 'agenda':
        onApply({ agenda: result.data });
        toast.success('Agenda applied!');
        break;
      case 'faqs':
        onApply({ faqs: result.data });
        toast.success('FAQs applied!');
        break;
      case 'planner':
        onApply({
          title: result.data.title,
          description: result.data.description,
          category: result.data.category,
          eventType: result.data.eventType,
          totalSeats: result.data.totalSeats?.toString() || '',
          ticketPrice: result.data.ticketPrice?.toString() || '0',
          visibility: result.data.visibility || 'public',
          agenda: result.data.agenda || [],
          faqs: result.data.faqs || [],
        });
        toast.success('Event draft applied! Review and adjust as needed.');
        break;
    }
    setResult(null);
  };

  return (
    <div className="rounded-2xl border border-brand-500/20 bg-gradient-to-br from-brand-500/5 to-blue-500/5 overflow-hidden transition-all">
      {/* Toggle Header */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-6 py-4 flex items-center justify-between hover:bg-white/[0.02] transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-brand-500 to-blue-500 flex items-center justify-center shadow-lg shadow-brand-500/20">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <div className="text-left">
            <h3 className="text-sm font-semibold text-gray-900">Smart Assistant</h3>
            <p className="text-xs text-gray-500">Let AI help you create the perfect event</p>
          </div>
        </div>
        {isOpen ? (
          <ChevronUp className="h-4 w-4 text-gray-500" />
        ) : (
          <ChevronDown className="h-4 w-4 text-gray-500" />
        )}
      </button>

      {/* Expanded Content */}
      {isOpen && (
        <div className="px-6 pb-6 space-y-4 animate-fade-in">
          {/* Tool Tabs */}
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
            {tools.map(tool => (
              <button
                key={tool.id}
                onClick={() => { setActiveTab(tool.id); setResult(null); }}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-all whitespace-nowrap ${
                  activeTab === tool.id
                    ? `${tool.bg} ${tool.color.replace('text-blue-400', 'text-blue-700').replace('text-green-400', 'text-green-700').replace('text-yellow-400', 'text-yellow-700').replace('text-purple-400', 'text-purple-700')}`
                    : 'border-gray-200 text-gray-500 hover:text-gray-900 hover:border-gray-300 hover:bg-gray-50'
                }`}
              >
                <tool.icon className="h-3.5 w-3.5" />
                {tool.label}
              </button>
            ))}
          </div>

          {/* Planner Input */}
          {activeTab === 'planner' && (
            <div className="space-y-2">
              <label className="text-xs font-medium text-gray-700">Describe your event idea</label>
              <textarea
                value={eventIdea}
                onChange={(e) => setEventIdea(e.target.value)}
                placeholder="e.g. A weekend hackathon for college students focused on building AI-powered apps..."
                className="w-full min-h-[80px] rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500/50 resize-y transition-all"
              />
            </div>
          )}

          {/* Context Info */}
          {activeTab !== 'planner' && (
            <div className="rounded-lg bg-gray-50 border border-gray-200 px-3 py-2">
              <p className="text-xs text-gray-600">
                {activeTab === 'description' && 'Generates a compelling description based on your event title, category, and type.'}
                {activeTab === 'agenda' && 'Creates a professional schedule based on your event details.'}
                {activeTab === 'faqs' && 'Generates common questions attendees might ask about your event.'}
              </p>
            </div>
          )}

          {/* Generate Button */}
          <button
            onClick={generate}
            disabled={loading}
            className="w-full h-10 rounded-lg bg-gradient-to-r from-brand-500 to-blue-500 text-sm font-medium text-white flex items-center justify-center gap-2 hover:from-brand-400 hover:to-blue-400 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-brand-500/20"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Wand2 className="h-4 w-4" />
                Generate with AI
              </>
            )}
          </button>

          {/* Result Display */}
          {result && (
            <div className="space-y-3 animate-fade-in">
              <div className="rounded-xl border border-gray-200 bg-white p-4 max-h-[250px] overflow-y-auto shadow-inner">
                {result.type === 'description' && (
                  <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{result.data}</p>
                )}

                {result.type === 'agenda' && (
                  <div className="space-y-3">
                    {result.data.map((item, i) => (
                      <div key={i} className="flex gap-3 text-sm">
                        <span className="text-brand-600 font-mono shrink-0 pt-0.5">{item.time}</span>
                        <div>
                          <p className="text-gray-900 font-medium">{item.title}</p>
                          <p className="text-gray-600 text-xs mt-0.5">{item.description}</p>
                          {item.speaker && <p className="text-xs text-gray-500 mt-0.5">Speaker: {item.speaker}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {result.type === 'faqs' && (
                  <div className="space-y-3">
                    {result.data.map((faq, i) => (
                      <div key={i} className="text-sm">
                        <p className="text-gray-900 font-medium">Q: {faq.question}</p>
                        <p className="text-gray-600 mt-1">A: {faq.answer}</p>
                      </div>
                    ))}
                  </div>
                )}

                {result.type === 'planner' && (
                  <div className="space-y-3 text-sm">
                    <div>
                      <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Title</span>
                      <p className="text-gray-900 font-medium">{result.data.title}</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Category</span>
                      <p className="text-gray-700">{result.data.category} · {result.data.eventType}</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Description</span>
                      <p className="text-gray-700 whitespace-pre-wrap">{result.data.description}</p>
                    </div>
                    <div className="flex gap-4">
                      <div>
                        <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Seats</span>
                        <p className="text-gray-700">{result.data.totalSeats}</p>
                      </div>
                      <div>
                        <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Price</span>
                        <p className="text-gray-700">₹{result.data.ticketPrice}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Apply / Dismiss */}
              <div className="flex gap-2">
                <button
                  onClick={applyResult}
                  className="flex-1 h-9 rounded-lg bg-brand-500/10 border border-brand-500/20 text-sm font-medium text-brand-700 flex items-center justify-center gap-1.5 hover:bg-brand-500/20 transition-all"
                >
                  <Check className="h-3.5 w-3.5" />
                  Apply to Form
                </button>
                <button
                  onClick={() => setResult(null)}
                  className="h-9 px-3 rounded-lg border border-gray-200 text-sm font-medium text-gray-600 hover:text-gray-900 hover:border-gray-300 hover:bg-gray-50 transition-all"
                >
                  Dismiss
                </button>
                <button
                  onClick={() => {
                    const text = result.type === 'description' ? result.data : JSON.stringify(result.data, null, 2);
                    navigator.clipboard.writeText(text);
                    toast.success('Copied to clipboard!');
                  }}
                  className="h-9 px-3 rounded-lg border border-gray-200 text-sm font-medium text-gray-600 hover:text-gray-900 hover:border-gray-300 hover:bg-gray-50 transition-all"
                  title="Copy to clipboard"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
