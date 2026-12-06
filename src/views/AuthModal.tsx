import React, { useState, useEffect } from 'react';
import { X, ShieldCheck, ArrowRight, LogOut, CheckCircle2 } from 'lucide-react';
import { UserProfile } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  onLoginSuccess: (updatedUser: UserProfile) => void;
  onLogout: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  user,
  onLoginSuccess,
  onLogout,
}) => {
  // All hooks declared unconditionally before any early return (fixes React Rules of Hooks bug)
  const [step, setStep] = useState<'profile' | 'phone' | 'otp'>(
    user.isLoggedIn ? 'profile' : 'phone'
  );
  const [phoneNumber, setPhoneNumber] = useState(
    user.phone.replace(/\D/g, '').slice(-10) || '9876543210'
  );
  const [fullName, setFullName] = useState(user.name || 'Samarth Patil');
  const [otpCode, setOtpCode] = useState('');
  const [demoOtp] = useState('482910');

  useEffect(() => {
    if (isOpen) {
      setStep(user.isLoggedIn ? 'profile' : 'phone');
      setFullName(user.name || 'Samarth Patil');
      setPhoneNumber(user.phone.replace(/\D/g, '').slice(-10) || '9876543210');
      setOtpCode('');
    }
  }, [isOpen, user.isLoggedIn, user.name, user.phone]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (phoneNumber.length === 10) {
      setStep('otp');
      setOtpCode(demoOtp);
    }
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const formattedPhone = `+91 ${phoneNumber.slice(0, 5)} ${phoneNumber.slice(5)}`;
    const updated: UserProfile = {
      ...user,
      name: fullName.trim() || 'Patient',
      phone: formattedPhone,
      isLoggedIn: true,
    };
    onLoginSuccess(updated);
    onClose();
  };

  const handleUpdateProfileName = (e: React.FormEvent) => {
    e.preventDefault();
    onLoginSuccess({
      ...user,
      name: fullName.trim() || user.name,
    });
    onClose();
  };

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
        aria-label="Account and phone OTP authentication"
        className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 relative"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close account modal"
          className="absolute right-4 top-4 text-slate-400 hover:text-slate-700 p-1"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="space-y-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-lg">
            +
          </div>

          {step === 'profile' ? (
            <form onSubmit={handleUpdateProfileName} className="space-y-4 text-xs">
              <div>
                <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 mb-1.5">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Verified Indian Mobile Session</span>
                </div>
                <h3 className="font-bold text-slate-900 text-lg">
                  Your MediFind Profile
                </h3>
                <p className="text-slate-500 mt-0.5 font-mono">{user.phone}</p>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Display Name (used on Pickup Passes)
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                />
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="submit"
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg transition-colors"
                >
                  Save Profile Changes
                </button>
                <button
                  type="button"
                  onClick={() => setStep('phone')}
                  className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg transition-colors"
                >
                  Change Mobile Number (OTP)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    setStep('phone');
                  }}
                  className="w-full py-2 text-rose-700 hover:bg-rose-50 font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </form>
          ) : (
            <>
              <div>
                <h3 className="font-bold text-slate-900 text-lg">
                  {step === 'phone'
                    ? 'Sign in to MediFind India'
                    : 'Verify Mobile OTP'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {step === 'phone'
                    ? 'Access your saved family vault, chronic refill alerts, and pickup tokens.'
                    : `Enter 6-digit OTP sent to +91 ${phoneNumber}`}
                </p>
              </div>

              {step === 'phone' ? (
                <form onSubmit={handleSendOtp} className="space-y-4 text-xs">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Your Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Mobile Phone Number
                    </label>
                    <div className="flex items-center">
                      <span className="px-3 py-2 bg-slate-100 border border-r-0 border-slate-200 rounded-l-lg text-slate-600 font-mono">
                        +91
                      </span>
                      <input
                        type="tel"
                        required
                        maxLength={10}
                        value={phoneNumber}
                        onChange={(e) =>
                          setPhoneNumber(e.target.value.replace(/\D/g, ''))
                        }
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-r-lg text-slate-900 font-mono"
                        placeholder="9876543210"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>
                      Zero spam guarantee. Phone shared only upon pickup
                      reservation.
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={phoneNumber.length < 10}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
                  >
                    <span>Get 6-Digit OTP</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-4 text-xs">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      One Time Password (OTP)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) =>
                        setOtpCode(e.target.value.replace(/\D/g, ''))
                      }
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-mono text-center text-lg tracking-widest font-bold"
                      placeholder="------"
                    />
                    <span className="text-[11px] text-emerald-700 block mt-1">
                      Verification code autofilled for instant preview: {demoOtp}
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={otpCode.length < 6}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 text-white font-semibold rounded-lg transition-colors"
                  >
                    Verify & Continue
                  </button>

                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => setStep('phone')}
                      className="text-xs text-slate-500 hover:text-slate-800"
                    >
                      Change phone number
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
