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
    { role: 'model', text: 'Hello! I am your Portfolio AI Assistant. Ask me about schedule risks, budget variance, or ADO sync status.', timestamp: new Date() }
  ]);
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;
    
    const userMsg: ChatMessage = { role: 'user', text: input, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    // In a real app, we'd inject the context more intelligently
    // For now, we just pass the message to the service
    const responseText = await chatWithAI(messages, input);
    
    const aiMsg: ChatMessage = { role: 'model', text: responseText, timestamp: new Date() };
    setMessages(prev => [...prev, aiMsg]);
    setLoading(false);
  };

  return (
    <div className="flex flex-col h-full bg-surface border-l border-border w-80">
      <div className="p-4 border-b border-border font-semibold flex justify-between items-center">
        <span>AI Assistant</span>
        <span className="text-xs px-2 py-1 rounded bg-primary/20 text-primary">Gemini 2.5</span>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={scrollRef}>
        {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] p-3 rounded-lg text-sm ${
                    msg.role === 'user' 
                    ? 'bg-primary text-white rounded-br-none' 
                    : 'bg-background border border-border text-text rounded-bl-none'
                }`}>
                    {msg.text}
                </div>
            </div>
        ))}
        {loading && <div className="text-xs text-muted animate-pulse">Thinking...</div>}
      </div>

      <div className="p-4 border-t border-border">
        <div className="flex gap-2">
            <input 
                type="text" 
                className="flex-1 bg-background border border-border rounded px-3 py-2 text-sm focus:outline-none focus:border-primary text-text"
                placeholder="Ask about portfolio..."
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSend()}
            />
            <Button size="sm" onClick={handleSend} disabled={loading}>
                Send
            </Button>
        </div>
      </div>
    </div>
  );
};
