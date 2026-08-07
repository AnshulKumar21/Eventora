import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, User, Loader2, Minimize2, RotateCcw } from 'lucide-react';
import api from '../../utils/axios';

export default function AIChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'model',
      content: 'Hey there! 👋 I\'m Eventora, your personal event assistant. I can help you discover events, answer questions about the platform, or give you tips for hosting amazing events. What would you like to know?',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const handleReset = () => {
    setMessages([
      {
        role: 'model',
        content: 'Hey there! 👋 I\'m Eventora, your personal event assistant. I can help you discover events, answer questions about the platform, or give you tips for hosting amazing events. What would you like to know?',
      },
    ]);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    
    // Add user message
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setLoading(true);

    try {
      // Build conversation history (exclude the system greeting)
      const history = messages.slice(1).map(msg => ({
        role: msg.role,
        content: msg.content,
      }));

      const { data } = await api.post('/ai/chatbot', {
        message: userMessage,
        history,
      });

      if (data.success) {
        setMessages(prev => [...prev, { role: 'model', content: data.reply }]);
      } else {
        setMessages(prev => [...prev, {
          role: 'model',
          content: 'I\'m having trouble right now. Please try again in a moment! 🔄',
        }]);
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Oops! Something went wrong. Please try again. 😊';
      setMessages(prev => [...prev, {
        role: 'model',
        content: errorMessage,
      }]);
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = [
    'How do I create an event?',
    'How does event booking work?',
    'How do host earnings work?',
    'What is the minimum withdrawal?',
  ];

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 group ${
          isOpen
            ? 'bg-surface-light border border-white/10 rotate-0'
            : 'bg-gradient-to-br from-brand-500 to-brand-600 hover:from-brand-400 hover:to-brand-500 shadow-[0_0_30px_rgba(20,184,166,0.4)]'
        }`}
        aria-label={isOpen ? 'Close chat' : 'Open smart assistant'}
      >
        {isOpen ? (
          <X className="h-5 w-5 text-gray-400" />
        ) : (
          <>
            <MessageCircle className="h-6 w-6 text-white" />
            {/* Pulse ring */}
            <span className="absolute inset-0 rounded-full bg-brand-500/30 animate-ping" />
          </>
        )}
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 z-50 w-[380px] max-h-[560px] rounded-2xl bg-background border border-white/10 shadow-2xl shadow-black/40 flex flex-col overflow-hidden animate-slide-up"
          style={{ animationDuration: '200ms' }}
        >
          {/* Header */}
          <div className="px-5 py-4 border-b border-white/5 bg-gradient-to-r from-brand-500/10 to-blue-500/10 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
                <MessageCircle className="h-4 w-4 text-white" />
              <div>
                <h3 className="text-sm font-semibold text-white">Eventora</h3>
                <p className="text-xs text-gray-400 flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-green-500 inline-block" />
                  Online · 
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={handleReset} 
                className="text-gray-400 hover:text-white transition-colors"
                title="Start New Chat"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-white transition-colors">
                <Minimize2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide min-h-0">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''} animate-fade-in`}
              >
                {/* Avatar */}
                <div className={`h-7 w-7 rounded-full shrink-0 flex items-center justify-center ${
                  msg.role === 'user'
                    ? 'bg-brand-500/20 border border-brand-500/30'
                    : 'bg-gradient-to-br from-brand-500/30 to-blue-500/30 border border-white/10'
                }`}>
                  {msg.role === 'user' ? (
                    <User className="h-3.5 w-3.5 text-brand-400" />
                  ) : (
                    <MessageCircle className="h-3.5 w-3.5 text-brand-300" />
                  )}
                </div>

                {/* Message Bubble */}
                <div className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-brand-500/20 border border-brand-500/20 text-white rounded-tr-md'
                    : 'bg-surface-light border border-white/5 text-gray-300 rounded-tl-md'
                }`}>
                  {msg.content}
                </div>
              </div>
            ))}

            {/* Typing indicator */}
            {loading && (
              <div className="flex gap-2.5 animate-fade-in">
                <div className="h-7 w-7 rounded-full shrink-0 flex items-center justify-center bg-gradient-to-br from-brand-500/30 to-blue-500/30 border border-white/10">
                  <MessageCircle className="h-3.5 w-3.5 text-brand-300" />
                </div>
                <div className="bg-surface-light border border-white/5 px-4 py-3 rounded-2xl rounded-tl-md">
                  <div className="flex gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-gray-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="h-2 w-2 rounded-full bg-gray-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="h-2 w-2 rounded-full bg-gray-500 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts (show only if < 3 messages) */}
          {messages.length < 3 && (
            <div className="px-4 pb-2 flex gap-2 overflow-x-auto scrollbar-hide shrink-0">
              {quickPrompts.map((prompt, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setInput(prompt);
                    // Auto-send
                    setTimeout(() => {
                      const form = document.getElementById('chatbot-form');
                      if (form) form.requestSubmit();
                    }, 50);
                  }}
                  className="shrink-0 px-3 py-1.5 rounded-full text-xs bg-surface border border-white/10 text-gray-400 hover:text-brand-400 hover:border-brand-500/30 transition-all whitespace-nowrap"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <form
            id="chatbot-form"
            onSubmit={sendMessage}
            className="px-4 py-3 border-t border-white/5 flex items-center gap-2 shrink-0 bg-surface/50"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask me anything..."
              disabled={loading}
              className="flex-1 bg-transparent text-sm text-white placeholder:text-gray-500 focus:outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="h-8 w-8 rounded-lg bg-brand-500/20 border border-brand-500/30 flex items-center justify-center text-brand-400 hover:bg-brand-500/30 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
