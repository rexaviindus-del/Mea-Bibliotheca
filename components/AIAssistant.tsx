
import React, { useState, useRef, useEffect } from 'react';
import { Book } from '../types';
import { Send, Sparkles, User, Bot, Loader2, BookOpen, Search, Info, Copy, Layers, WifiOff } from 'lucide-react';
import { askLibrarian } from '../services/geminiService';
import VoiceInputButton from './VoiceInputButton';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface AIAssistantProps {
  books: Book[];
  isOnline: boolean;
}

const AIAssistant: React.FC<AIAssistantProps> = ({ books, isOnline }) => {
  const userName = localStorage.getItem('spurgeon_current_user') || 'Friend';
  
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: `Salve, ${userName}! I am the Mea Bibliotheca Guide. I have analyzed your private archive of ${books.length} books. 

I can help you audit your collection for duplicates, summarize specific titles, or find the perfect next read from your own shelves. What is on your mind?`,
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isLoading || !isOnline) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const aiResponseContent = await askLibrarian(input, books);
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: aiResponseContent,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto h-[650px] lg:h-[calc(100vh-16rem)] flex flex-col bg-white rounded-[3rem] border-2 border-[#efebe9] shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-8 duration-700">
      {/* Header */}
      <div className="bg-[#3e2723] px-8 py-6 text-white flex items-center justify-between shadow-xl relative z-10 shrink-0">
        <div className="flex items-center gap-4">
          <div className="bg-[#795548] p-3 rounded-2xl shadow-lg text-white">
            <Sparkles size={24} />
          </div>
          <div>
            <h2 className="text-xl font-black tracking-tight leading-none">Bibliotheca Guide</h2>
            <p className="text-[#a1887f] text-[10px] font-black uppercase tracking-[0.2em] mt-1.5">
              Secure Local Intelligence
            </p>
          </div>
        </div>
        <div className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border-2 ${isOnline ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-400' : 'bg-red-950/20 border-red-500/30 text-red-400'}`}>
          {isOnline ? (
            <>
              <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></div>
              Active Link
            </>
          ) : (
            <>
              <WifiOff size={12} />
              Local Mode
            </>
          )}
        </div>
      </div>

      {!isOnline ? (
        <div className="flex-1 flex flex-col items-center justify-center p-12 text-center space-y-8 bg-[#fdfcf0]">
          <div className="p-10 bg-[#f5f5dc] rounded-full text-[#d7ccc8] border-2 border-dashed border-[#d7ccc8] shadow-inner">
             <WifiOff size={100} strokeWidth={1} />
          </div>
          <div className="space-y-3">
            <h3 className="text-3xl font-black text-[#3e2723] tracking-tight">Offline Scanner Only</h3>
            <p className="text-[#a1887f] max-w-sm leading-relaxed font-medium">
              Intelligence processing requires an external network handoff. Please reconnect your Linux system.
            </p>
          </div>
          <button 
             onClick={() => window.location.reload()}
             className="px-10 py-4 bg-[#795548] text-white rounded-[2rem] font-black text-[10px] uppercase tracking-widest shadow-2xl hover:bg-[#5d4037] active:scale-95 transition-all"
          >
            Attempt Reconnection
          </button>
        </div>
      ) : (
        <>
          {/* Chat Area */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 lg:p-10 space-y-8 bg-[#fdfcf0]/30 no-scrollbar overscroll-contain">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex items-start gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''} animate-in fade-in duration-500`}>
                <div className={`p-3.5 rounded-2xl flex-shrink-0 shadow-lg ${msg.role === 'assistant' ? 'bg-[#795548] text-white' : 'bg-white text-[#3e2723] border-2 border-[#efebe9]'}`}>
                  {msg.role === 'assistant' ? <Bot size={22} /> : <User size={22} />}
                </div>
                <div className={`max-w-[85%] lg:max-w-[75%] space-y-1.5 ${msg.role === 'user' ? 'text-right' : ''}`}>
                  <div className={`p-6 rounded-[2.5rem] text-[15px] leading-relaxed shadow-xl font-medium ${
                    msg.role === 'assistant' 
                    ? 'bg-white text-[#3e2723] rounded-tl-none border-2 border-[#efebe9]' 
                    : 'bg-[#3e2723] text-white rounded-tr-none'
                  }`}>
                    {msg.content.split('\n').map((line, i) => (
                      <p key={i} className={i > 0 ? 'mt-4' : ''}>{line}</p>
                    ))}
                  </div>
                  <p className="text-[9px] font-black text-[#a1887f] uppercase tracking-widest opacity-60">
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex items-start gap-4 animate-in fade-in duration-300">
                <div className="p-3.5 rounded-2xl bg-[#795548] text-white flex-shrink-0 shadow-lg"><Bot size={22} /></div>
                <div className="bg-white p-6 rounded-[2.5rem] rounded-tl-none border-2 border-[#efebe9] shadow-xl flex items-center gap-4">
                  <div className="relative">
                    <div className="absolute inset-0 bg-[#795548] blur-xl opacity-20 animate-pulse"></div>
                    <Loader2 size={20} className="animate-spin text-[#795548] relative z-10" />
                  </div>
                  <span className="text-sm font-black text-[#a1887f] uppercase tracking-widest animate-pulse">Audit in progress...</span>
                </div>
              </div>
            )}
          </div>

          {/* Input Area */}
          <div className="p-6 lg:p-10 bg-white border-t-2 border-[#efebe9] shrink-0">
            <form onSubmit={handleSend} className="relative group flex items-center gap-4">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask your librarian..."
                  className="w-full bg-[#fdfcf0] border-2 border-[#efebe9] rounded-[2.5rem] pl-8 pr-16 py-6 focus:bg-white focus:border-[#795548] outline-none transition-all shadow-inner text-base font-semibold text-[#3e2723] placeholder:text-[#d7ccc8]"
                />
                <div className="absolute right-4 top-1/2 -translate-y-1/2 z-20">
                   <VoiceInputButton onResult={(text) => setInput(text)} />
                </div>
              </div>
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="p-6 bg-[#3e2723] text-white rounded-[2rem] hover:bg-[#795548] transition-all shadow-2xl disabled:opacity-40 disabled:scale-100 active:scale-90 flex-shrink-0"
              >
                <Send size={24} />
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
};

export default AIAssistant;
