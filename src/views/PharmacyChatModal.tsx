import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Send,
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  ShieldCheck,
} from 'lucide-react';
import { Pharmacy, Medicine, ChatMessage } from '../types';

interface PharmacyChatModalProps {
  pharmacy: Pharmacy;
  medicine?: Medicine;
  isOpen: boolean;
  onClose: () => void;
  isCallMode?: boolean;
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
}

export const PharmacyChatModal: React.FC<PharmacyChatModalProps> = ({
  pharmacy,
  medicine,
  isOpen,
  onClose,
  isCallMode = false,
  messages,
  onSendMessage,
}) => {
  // All hooks declared unconditionally at top (fixes React Rules of Hooks violation)
  const [inputMessage, setInputMessage] = useState('');
  const [activeCall, setActiveCall] = useState(isCallMode);
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveCall(isCallMode);
      setIsMuted(false);
      setIsSpeakerOn(true);
    }
  }, [isOpen, isCallMode, pharmacy.id]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    if (isOpen && activeCall) {
      timer = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    } else {
      setCallDuration(0);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isOpen, activeCall]);

  useEffect(() => {
    if (isOpen && !activeCall) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, isOpen, activeCall]);

  if (!isOpen) return null;

  const formatCallTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainder = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainder
      .toString()
      .padStart(2, '0')}`;
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputMessage.trim()) {
      onSendMessage(inputMessage.trim());
      setInputMessage('');
    }
  };

  const quickPrompts = [
    `Is ${medicine?.brandName || 'this medicine'} in fresh expiry batch?`,
    'Can I pick up the strip in 30 minutes?',
    'Do you deliver within 2 km?',
    'Do you accept UPI and card payments?',
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Chat or call ${pharmacy.name}`}
        className="bg-white rounded-2xl max-w-lg w-full h-[600px] max-h-[90vh] shadow-2xl border border-slate-200 flex flex-col relative overflow-hidden"
      >
        {/* Header */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-emerald-600 flex items-center justify-center font-bold text-white text-base shrink-0">
              {pharmacy.name.charAt(0)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="font-bold text-sm leading-tight text-white truncate">
                  {pharmacy.name}
                </h3>
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              </div>
              <p className="text-slate-400 text-[11px] truncate">
                {pharmacy.pharmacistName} ·{' '}
                <span className="text-emerald-400">Online</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!activeCall && (
              <button
                type="button"
                onClick={() => setActiveCall(true)}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 transition-colors"
                title="Direct Voice Call to Pharmacy"
                aria-label="Start voice call with pharmacy"
              >
                <Phone className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close chat modal"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Call Mode Overlay */}
        {activeCall ? (
          <div className="flex-1 bg-gradient-to-b from-slate-900 to-slate-800 text-white p-8 flex flex-col items-center justify-between">
            <div className="text-center space-y-2 mt-4">
              <div className="w-20 h-20 rounded-full bg-emerald-700 flex items-center justify-center font-bold text-2xl mx-auto shadow-lg animate-pulse">
                {pharmacy.name.charAt(0)}
              </div>
              <h4 className="font-bold text-lg text-white">{pharmacy.name}</h4>
              <p className="text-xs text-slate-400 font-mono">{pharmacy.phone}</p>
              <div className="font-mono text-emerald-400 text-sm font-semibold tracking-wider pt-2">
                Connected · {formatCallTime(callDuration)}
              </div>
              <div className="text-[11px] text-slate-400">
                {isMuted ? 'Microphone Muted' : 'Mic Active'} ·{' '}
                {isSpeakerOn ? 'Speaker On' : 'Earpiece'}
              </div>
            </div>

            <div className="bg-slate-800/80 border border-slate-700 p-4 rounded-xl text-xs text-slate-300 max-w-xs text-center space-y-2">
              <p>
                &ldquo;Namaste! This is {pharmacy.pharmacistName} at{' '}
                {pharmacy.name}. How can I assist you with your medicine
                requirements today?&rdquo;
              </p>
              <a
                href={`tel:${pharmacy.phone}`}
                className="inline-block text-[11px] text-emerald-400 hover:underline font-medium"
              >
                Or dial directly via phone app ({pharmacy.phone})
              </a>
            </div>

            {/* In-Call Controls */}
            <div className="flex items-center gap-6 mb-4">
              <button
                type="button"
                onClick={() => setIsMuted(!isMuted)}
                aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
                className={`p-3.5 rounded-full transition-colors ${
                  isMuted
                    ? 'bg-amber-600 text-white'
                    : 'bg-slate-700 hover:bg-slate-600 text-slate-200'
                }`}
              >
                {isMuted ? (
                  <MicOff className="w-5 h-5" />
                ) : (
                  <Mic className="w-5 h-5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveCall(false)}
                aria-label="End voice call and return to chat"
                className="p-4 rounded-full bg-rose-600 hover:bg-rose-700 text-white shadow-lg transition-colors"
              >
                <PhoneOff className="w-6 h-6" />
              </button>

              <button
                type="button"
                onClick={() => setIsSpeakerOn(!isSpeakerOn)}
                aria-label={isSpeakerOn ? 'Turn speaker off' : 'Turn speaker on'}
                className={`p-3.5 rounded-full transition-colors ${
                  isSpeakerOn
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-700 hover:bg-slate-600 text-slate-200'
                }`}
              >
                {isSpeakerOn ? (
                  <Volume2 className="w-5 h-5" />
                ) : (
                  <VolumeX className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>
        ) : (
          /* Normal Chat Interface */
          <>
            {medicine && (
              <div className="bg-slate-50 px-4 py-2 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600 shrink-0">
                <span>
                  Inquiring for: <strong>{medicine.brandName}</strong> (
                  {medicine.packSize})
                </span>
                <span className="font-mono font-bold text-slate-900">
                  ₹
                  {pharmacy.stockInventory[medicine.id]?.price ||
                    medicine.averagePharmacyPrice}
                </span>
              </div>
            )}

            {/* Chat Messages Log */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-xs text-slate-500 px-6 space-y-2">
                  <p className="font-semibold text-slate-700">
                    Start a direct inquiry with {pharmacy.name}
                  </p>
                  <p>
                    Ask about batch expiry, shelf availability, home delivery
                    timing, or Schedule H prescription requirements.
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isUser = msg.sender === 'user';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isUser ? 'items-end' : 'items-start'
                      }`}
                    >
                      <span className="text-[10px] text-slate-400 mb-0.5 px-1">
                        {isUser ? 'You' : msg.senderName} · {msg.timestamp}
                      </span>
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                          isUser
                            ? 'bg-emerald-600 text-white rounded-br-xs'
                            : 'bg-white text-slate-900 border border-slate-200 shadow-xs rounded-bl-xs'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Prompts Chips */}
            <div className="p-2 bg-white border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto text-[11px] shrink-0">
              {quickPrompts.map((prompt, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => onSendMessage(prompt)}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-full whitespace-nowrap transition-colors shrink-0"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <form
              onSubmit={handleSend}
              className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
            >
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="Type your message to pharmacist..."
                className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={!inputMessage.trim()}
                aria-label="Send message"
                className="p-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 text-white rounded-lg transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
