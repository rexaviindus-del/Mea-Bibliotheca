
import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Sparkles, Loader2, X, Command } from 'lucide-react';
import { interpretVoiceCommand } from '../services/geminiService';
import { View } from '../types';

interface VoiceControllerProps {
  onSearch: (query: string) => void;
  onNavigate: (view: View) => void;
  onFilterGenre: (genre: string) => void;
}

const VoiceController: React.FC<VoiceControllerProps> = ({ onSearch, onNavigate, onFilterGenre }) => {
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = async (event: any) => {
        const text = event.results[0][0].transcript;
        setTranscript(text);
        setIsListening(false);
        processCommand(text);
      };

      recognitionRef.current.onerror = () => {
        setIsListening(false);
        setFeedback("I couldn't hear you clearly.");
        setTimeout(() => setFeedback(null), 3000);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, []);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      setTranscript('');
      setFeedback(null);
      recognitionRef.current?.start();
      setIsListening(true);
    }
  };

  const processCommand = async (text: string) => {
    setIsProcessing(true);
    const result = await interpretVoiceCommand(text);
    setIsProcessing(false);

    if (result) {
      switch (result.command) {
        case 'SEARCH':
          if (result.value) {
            onSearch(result.value);
            setFeedback(`Searching for "${result.value}"`);
          }
          break;
        case 'NAVIGATE':
          if (result.value) {
            onNavigate(result.value as View);
            setFeedback(`Navigating to ${result.value}`);
          }
          break;
        case 'FILTER_GENRE':
          if (result.value) {
            onFilterGenre(result.value);
            setFeedback(`Filtering by ${result.value}`);
          }
          break;
        case 'CLEAR':
          onSearch('');
          onFilterGenre('All Genres');
          setFeedback("Filters cleared");
          break;
        default:
          setFeedback("I didn't quite catch that command.");
      }
      setTimeout(() => setFeedback(null), 3000);
    }
  };

  if (!recognitionRef.current) return null;

  return (
    <div className="fixed bottom-24 right-6 lg:bottom-10 lg:right-10 z-[100] flex flex-col items-end gap-4">
      {feedback && (
        <div className="bg-[#3e2723] text-white px-6 py-3 rounded-2xl shadow-2xl border border-[#795548] animate-in slide-in-from-right-4 duration-300">
          <p className="text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
            <Command size={12} /> {feedback}
          </p>
        </div>
      )}

      {isListening && (
        <div className="bg-white/90 backdrop-blur-xl border-2 border-[#795548] p-6 rounded-[2.5rem] shadow-2xl mb-2 w-64 animate-in zoom-in-95 duration-200">
          <div className="flex justify-between items-start mb-4">
             <p className="text-[10px] font-black text-[#a1887f] uppercase tracking-widest">Bibliotheca Listening...</p>
             <button onClick={toggleListening} className="text-[#bf360c]"><X size={16} /></button>
          </div>
          <div className="flex justify-center gap-1 h-8 items-center">
             {[...Array(5)].map((_, i) => (
               <div key={i} className="w-1.5 bg-[#795548] rounded-full animate-bounce" style={{ height: '60%', animationDelay: `${i * 0.1}s` }}></div>
             ))}
          </div>
        </div>
      )}

      <button
        onClick={toggleListening}
        className={`group relative p-5 rounded-full shadow-2xl transition-all duration-500 hover:scale-110 active:scale-95 ${
          isListening 
          ? 'bg-[#bf360c] text-white ring-8 ring-[#ffccbc]/50' 
          : isProcessing 
            ? 'bg-[#bc6c25] text-white' 
            : 'bg-[#795548] text-white'
        }`}
      >
        <div className="absolute inset-0 rounded-full bg-white opacity-0 group-hover:opacity-10 transition-opacity"></div>
        {isProcessing ? (
          <Loader2 size={28} className="animate-spin" />
        ) : isListening ? (
          <MicOff size={28} />
        ) : (
          <Mic size={28} />
        )}
        <div className={`absolute -top-1 -right-1 bg-[#bc6c25] text-white p-1 rounded-full border-2 border-white transition-transform ${isListening ? 'scale-110' : 'scale-0'}`}>
          <Sparkles size={10} />
        </div>
      </button>
    </div>
  );
};

export default VoiceController;
