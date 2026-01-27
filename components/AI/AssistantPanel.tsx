
import React, { useState, useEffect, useRef } from 'react';
import { chatWithAI } from '../../services/geminiService';
import { ChatMessage, Project } from '../../types';
import { Button } from '../UI/Button';

interface AssistantPanelProps {
  projects: Project[];
}

export const AssistantPanel: React.FC<AssistantPanelProps> = ({ projects }) => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'model', text: 'Welcome. I have indexed your portfolio. Ask me about budget risks or resource bottlenecks.', timestamp: new Date() }
  ]);
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    
    const userMsg: ChatMessage = { role: 'user', text: input, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    const responseText = await chatWithAI(projects, messages, input);
    
    const aiMsg: ChatMessage = { role: 'model', text: responseText, timestamp: new Date() };
    setMessages(prev => [...prev, aiMsg]);
    setLoading(false);
  };

  return (
    <div className="flex flex-col h-full bg-surface border-l border-border w-80 shadow-2xl">
      <div className="p-4 border-b border-border bg-background/50 backdrop-blur-md sticky top-0 z-10">
        <div className="flex justify-between items-center">
            <span className="font-bold text-sm tracking-tight flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-success animate-pulse"></span>
                Portfolio Intelligence
            </span>
            <span className="text-[10px] uppercase font-bold tracking-widest text-primary px-2 py-0.5 rounded bg-primary/10 border border-primary/20">Gemini 3 Flash</span>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar" ref={scrollRef}>
        {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[90%] p-3 rounded-xl text-sm leading-relaxed shadow-sm ${
                    msg.role === 'user' 
                    ? 'bg-primary text-white rounded-br-none' 
                    : 'bg-background border border-border text-gray-200 rounded-bl-none'
                }`}>
                    {msg.text}
                </div>
            </div>
        ))}
        {loading && (
            <div className="flex justify-start">
                <div className="bg-background border border-border p-3 rounded-xl rounded-bl-none flex gap-1">
                    <span className="w-1.5 h-1.5 bg-muted rounded-full animate-bounce"></span>
                    <span className="w-1.5 h-1.5 bg-muted rounded-full animate-bounce [animation-delay:0.2s]"></span>
                    <span className="w-1.5 h-1.5 bg-muted rounded-full animate-bounce [animation-delay:0.4s]"></span>
                </div>
            </div>
        )}
      </div>

      <div className="p-4 border-t border-border bg-background/50">
        <div className="flex gap-2">
            <input 
                type="text" 
                className="flex-1 bg-surface border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 text-text transition-all"
                placeholder="Ask your assistant..."
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSend()}
            />
            <button 
                onClick={handleSend} 
                disabled={loading || !input.trim()}
                className="p-2 bg-primary hover:bg-blue-600 disabled:opacity-50 text-white rounded-lg transition-colors"
            >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
                </svg>
            </button>
        </div>
        <p className="text-[10px] text-muted text-center mt-2">Powered by Google Gemini 3 Flash Preview</p>
      </div>
    </div>
  );
};
