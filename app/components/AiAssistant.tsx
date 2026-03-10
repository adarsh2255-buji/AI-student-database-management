'use client';

import { useState, useRef, useEffect } from 'react';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';

export default function AiAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [localInput, setLocalInput] = useState('');
  
  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({
      api: '/api/chat',
    }),
  });
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const onFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!localInput.trim()) return;

    sendMessage({ text: localInput }); 
    setLocalInput('');
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* THE CHAT WINDOW */}
      {isOpen && (
        <div className="absolute bottom-20 right-0 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col h-[500px] animate-in slide-in-from-bottom-5 fade-in duration-200">
          
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-4 flex justify-between items-center shadow-sm">
            <div className="flex items-center gap-2">
              <span className="text-xl">✨</span>
              <div>
                <h3 className="font-bold text-white text-sm">Edigrad AI</h3>
                <p className="text-blue-100 text-xs">Your Tuition Center Assistant</p>
              </div>
            </div>
            <button onClick={() => setIsOpen(false)} className="text-white/80 hover:text-white transition p-1">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/50">
            {messages.length === 0 && (
              <div className="text-center text-gray-400 mt-10 text-sm">
                <p className="mb-2 text-3xl">👋</p>
                <p>Hi! I can look up class lists and student attendance.</p>
                <p className="mt-2 font-medium">Try asking:<br/>"Who is absent in Class X?"</p>
              </div>
            )}

            {messages.map((m: any) => {
              const textContent = m.parts 
                ? m.parts.filter((p:any) => p.type === 'text').map((p:any) => p.text).join('')
                : m.content;

              // 🛡️ Check UI States
              const hasToolCall = m.parts && m.parts.some((p:any) => p.type.includes('tool-call'));
              const hasToolResult = m.parts && m.parts.some((p:any) => p.type === 'tool-result');

              return (
                <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                    m.role === 'user' ? 'bg-blue-600 text-white rounded-tr-sm' : 'bg-white text-gray-800 border border-gray-100 rounded-tl-sm'
                  }`}>
                    
                    {/* Tool State UI */}
                    {hasToolCall && !hasToolResult && (
                      <div className="flex items-center gap-2 text-gray-500 italic text-xs mb-1">
                        <span className="animate-pulse">🔍 Searching database...</span>
                      </div>
                    )}
                    {hasToolResult && !textContent && (
                      <div className="flex items-center gap-2 text-green-600 italic text-xs mb-1">
                        ✅ Checked database... writing response
                      </div>
                    )}

                    {/* Text Response */}
                    {textContent && (
                      <div className="whitespace-pre-wrap">{textContent}</div>
                    )}
                    
                  </div>
                </div>
              );
            })}
            
            {(status === 'submitted' || status === 'streaming') && messages.length > 0 && messages[messages.length - 1]?.role === 'user' && (
              <div className="flex justify-start">
                <div className="bg-white border border-gray-100 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm flex gap-1">
                  <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce delay-75"></div>
                  <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce delay-150"></div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={onFormSubmit} className="p-3 bg-white border-t border-gray-100">
            <div className="relative flex items-center">
              <input
                value={localInput}
                onChange={(e) => setLocalInput(e.target.value)}
                placeholder="Ask about students or classes..."
                className="w-full pl-4 pr-12 py-3 bg-gray-100 border-transparent rounded-xl focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition text-sm text-gray-900"
              />
              <button 
                type="submit" 
                disabled={status !== 'ready' || !localInput.trim()}
                className="absolute right-2 p-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:text-gray-500 transition"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path></svg>
              </button>
            </div>
          </form>
        </div>
      )}

      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-14 h-14 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 hover:scale-105 ${
          isOpen ? 'bg-gray-800 rotate-90' : 'bg-gradient-to-r from-blue-600 to-purple-600'
        }`}
      >
        {isOpen ? (
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
        ) : (
          <span className="text-2xl">✨</span>
        )}
      </button>
    </div>
  );
}