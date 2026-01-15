
import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, AlertCircle } from 'lucide-react';

interface VoiceInputButtonProps {
  onResult: (text: string) => void;
  className?: string;
}

const VoiceInputButton: React.FC<VoiceInputButtonProps> = ({ onResult, className }) => {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        const text = event.results[0][0].transcript;
        onResult(text);
        setIsListening(false);
      };

      recognitionRef.current.onerror = () => {
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    } else {
      setIsSupported(false);
    }
  }, [onResult]);

  const toggleListening = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isSupported) {
      alert("Speech recognition is not supported in this browser. Please try Chrome or Edge.");
      return;
    }
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch (err) {
        console.error("Speech recognition failed:", err);
      }
    }
  };

  return (
    <button
      type="button"
      onClick={toggleListening}
      className={`relative p-2.5 rounded-xl transition-all duration-300 flex items-center justify-center border ${
        !isSupported 
          ? 'bg-gray-100 text-gray-300 border-gray-200 cursor-not-allowed' 
          : isListening 
            ? 'bg-[#bc6c25] text-white border-[#bc6c25] shadow-inner scale-105 animate-pulse' 
            : 'bg-[#efebe9] text-[#795548] border-[#d7ccc8]/50 hover:bg-[#d7ccc8]/30 hover:text-[#3e2723]'
      } ${className}`}
      title={!isSupported ? "Voice search not supported" : (isListening ? "Listening... click to stop" : "Click to speak")}
    >
      {!isSupported ? (
        <AlertCircle size={18} strokeWidth={2} />
      ) : isListening ? (
        <MicOff size={18} strokeWidth={2.5} className="relative z-10" />
      ) : (
        <Mic size={18} strokeWidth={2} className="relative z-10" />
      )}
    </button>
  );
};

export default VoiceInputButton;
