import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { LogoMark } from './LogoMark';
import { PageRoute, SiteSettings } from '../types';

interface NavbarProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute) => void;
  onOpenBooking: (activity?: string) => void;
  settings: SiteSettings;
}

const PRIMARY_LINKS: { id: PageRoute; label: string }[] = [
  { id: 'about', label: 'About' },
  { id: 'horses', label: 'Horses' },
  { id: 'experiences', label: 'Experiences' },
  { id: 'gallery', label: 'Gallery' },
  { id: 'contact', label: 'Contact' },
];

const ALL_MENU_LINKS: { id: PageRoute; label: string; note: string }[] = [
  { id: 'home', label: 'Home', note: 'Editorial overview' },
  { id: 'about', label: 'About Us', note: 'Heritage & philosophy' },
  { id: 'horses', label: 'Our Horses', note: 'Herd directory' },
  { id: 'experiences', label: 'Riding Experiences', note: 'Trails & programs' },
  { id: 'lessons', label: 'Riding Lessons', note: 'Beginner to advanced' },
  { id: 'events', label: 'Events & Activities', note: 'Equator Event & calendar' },
  { id: 'gallery', label: 'Gallery', note: 'Visual archive' },
  { id: 'journal', label: 'Journal', note: 'Guides & countryside notes' },
  { id: 'contact', label: 'Contact', note: 'Directions & enquiries' },
];

export function Navbar({ currentPage, onNavigate, onOpenBooking, settings }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const isLightBackdrop = currentPage !== 'home' && currentPage !== 'admin' && !scrolled && !menuOpen;
  const headerTone =
    scrolled || menuOpen || currentPage === 'admin'
      ? 'bg-[#091B15]/96 border-b border-[#F5F0E6]/10 text-[#F5F0E6]'
      : isLightBackdrop
      ? 'bg-[#F5F0E6]/92 border-b border-[#102B20]/10 text-[#102B20]'
      : 'bg-gradient-to-b from-[#091B15]/75 to-transparent border-b border-transparent text-[#F5F0E6]';

  const handleGo = (page: PageRoute) => {
    setMenuOpen(false);
    onNavigate(page);
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-300 ${headerTone}`}
      >
        <div className="max-w-[1360px] mx-auto px-5 md:px-10 h-[72px] flex items-center justify-between gap-8">
          {/* Zone 1: Single clean wordmark */}
          <button
            type="button"
            onClick={() => handleGo('home')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer group"
          >
            <LogoMark
              className="w-6 h-6 transition-transform duration-300 group-hover:scale-105"
              strokeColor={isLightBackdrop ? '#102B20' : '#C5A46D'}
            />
            <span className="font-serif text-xl tracking-[0.02em] font-medium whitespace-nowrap shrink-0">
              Flame Tree Stables
            </span>
          </button>

          {/* Zone 2: 5 concise single-line text links */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Primary">
            {PRIMARY_LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => handleGo(link.id)}
                data-active={currentPage === link.id}
                className="nav-link-line text-[13px] tracking-[0.04em] font-medium whitespace-nowrap shrink-0 cursor-pointer opacity-90 hover:opacity-100 transition-opacity"
              >
                {link.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 primary action + compact menu button for mobile/full-directory */}
          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => onOpenBooking()}
              className={`hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-[12px] tracking-[0.12em] uppercase font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isLightBackdrop
                  ? 'bg-[#102B20] text-[#F5F0E6] hover:bg-[#091B15]'
                  : 'bg-[#C5A46D] text-[#091B15] hover:bg-[#d4b682]'
              }`}
            >
              Book a Ride
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open full navigation menu'}
              aria-expanded={menuOpen}
              className="p-2 flex items-center justify-center whitespace-nowrap shrink-0 cursor-pointer hover:opacity-75 transition-opacity"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Full-screen editorial navigation drawer */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-40 bg-[#091B15] text-[#F5F0E6] pt-[88px] pb-10 px-6 md:px-14 overflow-y-auto"
          >
            <div className="max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 pt-6">
              <div className="lg:col-span-7 flex flex-col divide-y divide-[#F5F0E6]/10 border-t border-b border-[#F5F0E6]/10">
                {ALL_MENU_LINKS.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleGo(item.id)}
                    className="group py-4 flex items-baseline justify-between text-left cursor-pointer"
                  >
                    <span className="flex items-baseline gap-4">
                      <span className="font-mono text-xs text-[#C5A46D]/80 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span
                        className={`font-serif text-3xl md:text-4xl transition-transform duration-300 group-hover:translate-x-2 ${
                          currentPage === item.id ? 'text-[#C5A46D] italic' : 'text-[#F5F0E6]'
                        }`}
                      >
                        {item.label}
                      </span>
                    </span>
                    <span className="hidden sm:inline text-xs tracking-[0.08em] text-[#F5F0E6]/50">
                      {item.note}
                    </span>
                  </button>
                ))}
              </div>

              <div className="lg:col-span-5 flex flex-col justify-between gap-10 lg:pl-8">
                <div>
                  <p className="text-xs tracking-[0.18em] uppercase text-[#C5A46D] mb-4">
                    Visit the Stables
                  </p>
                  <p className="font-serif text-2xl leading-snug text-[#F5F0E6]/95 mb-4">
                    {settings.address}
                  </p>
                  <p className="text-sm text-[#F5F0E6]/70 leading-relaxed max-w-sm">
                    {settings.hoursNote}
                  </p>
                </div>

                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenBooking();
                    }}
                    className="w-full sm:w-auto px-7 py-3.5 bg-[#C5A46D] text-[#091B15] text-xs tracking-[0.14em] uppercase font-semibold hover:bg-[#d4b682] transition-colors cursor-pointer"
                  >
                    Book Your Ride
                  </button>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#F5F0E6]/70 pt-2">
                    <a
                      href={`https://wa.me/${settings.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent('Hello Flame Tree Stables, I would like to enquire about a riding visit.')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-4 hover:text-[#C5A46D] transition-colors"
                    >
                      WhatsApp ({settings.phone})
                    </a>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => handleGo('admin')}
                      className="underline underline-offset-4 hover:text-[#C5A46D] transition-colors cursor-pointer"
                    >
                      Admin Portal
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
