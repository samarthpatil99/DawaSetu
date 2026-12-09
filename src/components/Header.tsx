import React, { useState, useEffect, useRef } from 'react';
import {
  MapPin,
  Clock,
  User,
  ChevronDown,
  CheckCircle2,
  ShieldCheck,
  PhoneCall,
  ShoppingBag,
} from 'lucide-react';
import { INDIAN_CITIES } from '../data/mockData';
import { UserProfile } from '../types';

interface HeaderProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  selectedCity: string;
  setSelectedCity: (city: string) => void;
  selectedLocality: string;
  setSelectedLocality: (locality: string) => void;
  user: UserProfile;
  onOpenAuth: () => void;
  onOpenBasket: () => void;
  reservationCount: number;
  basketCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  setCurrentTab,
  selectedCity,
  setSelectedCity,
  selectedLocality,
  setSelectedLocality,
  user,
  onOpenAuth,
  onOpenBasket,
  reservationCount,
  basketCount,
}) => {
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const pickerRef = useRef<HTMLDivElement | null>(null);
  const currentCityObj = INDIAN_CITIES.find((c) => c.name === selectedCity) || INDIAN_CITIES[0];

  useEffect(() => {
    if (!showLocationPicker) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setShowLocationPicker(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowLocationPicker(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [showLocationPicker]);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      {/* Micro trust strip */}
      <div className="bg-slate-900 text-slate-300 text-xs px-4 py-1.5 flex items-center justify-between border-b border-slate-800">
        <div className="max-w-7xl mx-auto w-full flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Sample pharmacies · Demo only
            </span>
            <span className="hidden md:inline text-slate-600">|</span>
            <span className="hidden md:inline text-slate-400">
              Zero Direct Dispensing · 6 Major Indian Metro Cities
            </span>
          </div>
          <div className="flex items-center gap-4 text-slate-400 text-xs">
            <span className="hidden sm:inline">24x7 Emergency Inquiries:</span>
            <a
              href="tel:112"
              className="text-white hover:text-emerald-400 font-medium flex items-center gap-1"
            >
              <PhoneCall className="w-3 h-3 text-emerald-400" />
              National Helpline 112
            </a>
          </div>
        </div>
      </div>

      {/* Main Top Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 min-h-16 py-2 flex flex-wrap items-center justify-between gap-3">
        {/* Zone 1: Brand Wordmark + Responsive Location Switcher */}
        <div className="flex items-center gap-2 sm:gap-4 w-full justify-between sm:w-auto">
          <button
            type="button"
            onClick={() => setCurrentTab('home')}
            className="flex items-center gap-2 text-left focus:outline-none"
          >
            <div className="w-9 h-9 rounded-lg bg-emerald-600 flex items-center justify-center text-white shadow-sm font-bold text-lg">
              +
            </div>
            <div>
              <span className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 block leading-tight">
                MediFind<span className="text-emerald-600 font-extrabold">.in</span>
              </span>
              <span className="text-[10px] tracking-wider uppercase text-slate-500 font-medium hidden sm:block">
                India Medicine Finder
              </span>
            </div>
          </button>

          {/* Responsive Location Switcher Dropdown (Visible on all screen sizes) */}
          <div className="relative" ref={pickerRef}>
            <button
              type="button"
              onClick={() => setShowLocationPicker(!showLocationPicker)}
              aria-expanded={showLocationPicker}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors font-medium border border-slate-200"
              aria-label="Select delivery city and locality"
            >
              <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="max-w-[76px] sm:max-w-[145px] truncate">
                {selectedLocality}, {selectedCity}
              </span>
              <ChevronDown className="w-3 h-3 text-slate-500 shrink-0" />
            </button>

            {showLocationPicker && (
              <div className="absolute right-0 sm:right-auto sm:left-0 top-full mt-1.5 w-64 sm:w-72 bg-white border border-slate-200 rounded-xl shadow-xl p-3.5 z-50">
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Select Your City (All 6 Cities Active)
                </p>
                <div className="grid grid-cols-2 gap-1.5 mb-3">
                  {INDIAN_CITIES.map((city) => (
                    <button
                      type="button"
                      key={city.name}
                      onClick={() => {
                        setSelectedCity(city.name);
                        setSelectedLocality(city.localities[0]);
                      }}
                      className={`px-2 py-1.5 text-xs text-left rounded font-medium transition-colors ${
                        selectedCity === city.name
                          ? 'bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200'
                          : 'text-slate-700 hover:bg-slate-50 border border-transparent'
                      }`}
                    >
                      {city.name}
                    </button>
                  ))}
                </div>

                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Localities in {selectedCity}
                </p>
                <div className="max-h-40 overflow-y-auto space-y-1">
                  {currentCityObj.localities.map((loc) => (
                    <button
                      type="button"
                      key={loc}
                      onClick={() => {
                        setSelectedLocality(loc);
                        setShowLocationPicker(false);
                      }}
                      className={`w-full px-2 py-1.5 text-xs text-left rounded flex items-center justify-between ${
                        selectedLocality === loc
                          ? 'bg-slate-100 text-slate-900 font-semibold'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span>{loc}</span>
                      {selectedLocality === loc && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Zone 2: Concise Nav Links */}
        <nav className="hidden lg:flex order-last w-full justify-center items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => setCurrentTab('search')}
            className={`whitespace-nowrap transition-colors hover:text-slate-900 py-1 ${
              currentTab === 'search'
                ? 'text-emerald-700 font-semibold border-b-2 border-emerald-600'
                : ''
            }`}
          >
            Find Medicine
          </button>
          <button
            type="button"
            onClick={() => setCurrentTab('prescription')}
            className={`whitespace-nowrap transition-colors hover:text-slate-900 py-1 ${
              currentTab === 'prescription'
                ? 'text-emerald-700 font-semibold border-b-2 border-emerald-600'
                : ''
            }`}
          >
            Upload Rx & OCR
          </button>
          <button
            type="button"
            onClick={() => setCurrentTab('vault')}
            className={`whitespace-nowrap transition-colors hover:text-slate-900 py-1 ${
              currentTab === 'vault'
                ? 'text-emerald-700 font-semibold border-b-2 border-emerald-600'
                : ''
            }`}
          >
            Family Vault
          </button>
          <button
            type="button"
            onClick={() => setCurrentTab('partner')}
            className={`whitespace-nowrap transition-colors hover:text-slate-900 py-1 ${
              currentTab === 'partner'
                ? 'text-emerald-700 font-semibold border-b-2 border-emerald-600'
                : ''
            }`}
          >
            Chemist Portal
          </button>
          <button
            type="button"
            onClick={() => setCurrentTab('admin')}
            className={`whitespace-nowrap transition-colors hover:text-slate-900 py-1 text-xs text-slate-500 ${
              currentTab === 'admin'
                ? 'text-emerald-700 font-semibold border-b-2 border-emerald-600'
                : ''
            }`}
          >
            Govt / Admin
          </button>
        </nav>

        {/* Zone 3: Basket, Pickups & User Profile */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenBasket}
            aria-label={`Open medicine basket (${basketCount} items)`}
            className="relative px-2.5 sm:px-3 py-2 text-xs font-semibold text-slate-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-emerald-700" />
            <span className="hidden sm:inline">Basket</span>
            {basketCount > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 bg-emerald-700 text-white rounded-full text-[10px] font-bold flex items-center justify-center font-mono">
                {basketCount}
              </span>
            )}
          </button>

          <button
            type="button"
            aria-label={`View pickups (${reservationCount})`}
            onClick={() => setCurrentTab('reservations')}
            className="relative px-2.5 sm:px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <Clock className="w-3.5 h-3.5 text-slate-600" />
            <span className="hidden md:inline">Pickups</span>
            {reservationCount > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 bg-emerald-600 text-white rounded-full text-[10px] font-bold flex items-center justify-center font-mono">
                {reservationCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenAuth}
            className="px-3 sm:px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shadow-sm"
          >
            <User className="w-3.5 h-3.5" />
            <span>{user.isLoggedIn ? user.name.split(' ')[0] : 'Sign In'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
