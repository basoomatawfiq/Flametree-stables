import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { loadPublicSiteData } from './lib/dataService';
import { playHorseNeigh, setHorseSoundEnabled } from './lib/audio';
import {
  DEFAULT_ARTICLES,
  DEFAULT_EVENTS,
  DEFAULT_EXPERIENCES,
  DEFAULT_GALLERY,
  DEFAULT_HORSES,
  DEFAULT_LESSONS,
  DEFAULT_SETTINGS,
  DEFAULT_THEME,
} from './data/defaults';
import {
  ArticleItem,
  EventItem,
  ExperienceItem,
  GalleryItem,
  HorseProfile,
  LessonItem,
  PageRoute,
  SiteSettings,
  TestimonialItem,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { RoamingHorseOverlay } from './components/RoamingHorseOverlay';
import { BookingModal } from './components/BookingModal';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { CustomCursor } from './components/CustomCursor';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { HorsesPage } from './pages/HorsesPage';
import { ExperiencesPage } from './pages/ExperiencesPage';
import { LessonsPage } from './pages/LessonsPage';
import { EventsPage } from './pages/EventsPage';
import { GalleryPage } from './pages/GalleryPage';
import { JournalPage } from './pages/JournalPage';
import { ContactPage } from './pages/ContactPage';
import { LegalPage } from './pages/LegalPage';
import { AdminPage } from './pages/AdminPage';

const ROUTE_PATHS: Record<PageRoute, string> = {
  home: '/',
  about: '/about',
  horses: '/horses',
  experiences: '/experiences',
  lessons: '/lessons',
  events: '/events',
  gallery: '/gallery',
  journal: '/journal',
  contact: '/contact',
  privacy: '/privacy',
  terms: '/terms',
  admin: '/admin',
};

const BASE_PATH = import.meta.env.BASE_URL.replace(/\/$/, '');

function pathToRoute(pathname: string): PageRoute {
  const appPath =
    BASE_PATH && (pathname === BASE_PATH || pathname.startsWith(`${BASE_PATH}/`))
      ? pathname.slice(BASE_PATH.length) || '/'
      : pathname;
  const clean = appPath.replace(/\/+$/, '') || '/';
  const entry = (Object.entries(ROUTE_PATHS) as [PageRoute, string][]).find(([, p]) => p === clean);
  return entry ? entry[0] : 'home';
}

function getCurrentRoute(): PageRoute {
  if (window.location.protocol === 'file:') {
    const hashPath = window.location.hash.replace(/^#/, '') || '/';
    return pathToRoute(hashPath);
  }
  return pathToRoute(window.location.pathname);
}

export default function App() {
  const [page, setPage] = useState<PageRoute>(() => getCurrentRoute());
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingActivity, setBookingActivity] = useState<string | undefined>(undefined);
  const [localSoundOverride, setLocalSoundOverride] = useState<boolean | null>(null);

  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [horses, setHorses] = useState<HorseProfile[]>(DEFAULT_HORSES);
  const [experiences, setExperiences] = useState<ExperienceItem[]>(DEFAULT_EXPERIENCES);
  const [lessons, setLessons] = useState<LessonItem[]>(DEFAULT_LESSONS);
  const [events, setEvents] = useState<EventItem[]>(DEFAULT_EVENTS);
  const [gallery, setGallery] = useState<GalleryItem[]>(DEFAULT_GALLERY);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [articles, setArticles] = useState<ArticleItem[]>(DEFAULT_ARTICLES);

  const theme = { ...DEFAULT_THEME, ...(settings.theme || {}) };
  const effectiveSound =
    localSoundOverride !== null ? localSoundOverride : theme.horseSoundEnabled;

  const refreshData = useCallback(async () => {
    const data = await loadPublicSiteData();
    setSettings(data.settings);
    setHorses(data.horses);
    setExperiences(data.activities);
    setLessons(data.lessons);
    setEvents(data.events);
    setGallery(data.gallery);
    setTestimonials(data.testimonials);
    setArticles(data.articles);
  }, []);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  // Apply live visual theme tokens from Development Team settings
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--fts-forest', theme.forestColor);
    root.style.setProperty('--fts-midnight', theme.midnightColor);
    root.style.setProperty('--fts-ivory', theme.ivoryColor);
    root.style.setProperty('--fts-gold', theme.goldColor);
    root.style.setProperty('--fts-earth', theme.earthColor);
    root.style.setProperty('--fts-charcoal', theme.charcoalColor);
    root.style.setProperty('--fts-font-scale', String(theme.fontScale || 1));
  }, [
    theme.forestColor,
    theme.midnightColor,
    theme.ivoryColor,
    theme.goldColor,
    theme.earthColor,
    theme.charcoalColor,
    theme.fontScale,
  ]);

  // Sync horse neigh audio setting
  useEffect(() => {
    setHorseSoundEnabled(effectiveSound);
  }, [effectiveSound]);

  useEffect(() => {
    const onPop = () => setPage(getCurrentRoute());
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('hashchange', onPop);
    };
  }, []);

  useEffect(() => {
    const titles: Record<PageRoute, string> = {
      home: settings.seoTitle,
      about: 'About Us — Flame Tree Stables',
      horses: 'Our Horses — Flame Tree Stables',
      experiences: 'Riding Experiences — Flame Tree Stables',
      lessons: 'Riding Lessons — Flame Tree Stables',
      events: 'Events & Activities — Flame Tree Stables',
      gallery: 'Gallery — Flame Tree Stables',
      journal: 'Journal — Flame Tree Stables',
      contact: 'Contact & Directions — Flame Tree Stables',
      privacy: 'Privacy Policy — Flame Tree Stables',
      terms: 'Terms & Safety Notice — Flame Tree Stables',
      admin: 'Restricted Workspace — Flame Tree Stables',
    };
    document.title = titles[page] || settings.seoTitle;
  }, [page, settings.seoTitle]);

  const navigate = useCallback((next: PageRoute) => {
    if (window.location.protocol === 'file:') {
      window.location.hash = `#${ROUTE_PATHS[next]}`;
    } else {
      const destination =
        BASE_PATH + (ROUTE_PATHS[next] === '/' ? '/' : ROUTE_PATHS[next]);
      if (window.location.pathname === destination) return;
      try {
        window.history.pushState({}, '', destination);
      } catch {
        window.location.hash = `#${ROUTE_PATHS[next]}`;
      }
    }
    setPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openBooking = (activity?: string) => {
    playHorseNeigh();
    setBookingActivity(activity);
    setBookingOpen(true);
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#F5F0E6] text-[#171A17]">
        <CustomCursor
          enabled={page !== 'admin' && theme.horseCursorEnabled}
          accentColor={theme.goldColor}
        />

        {page !== 'admin' && settings.announcement && (
          <div className="fixed top-[72px] left-0 right-0 z-30 bg-[#102B20] text-[#F5F0E6] border-b border-[#C5A46D]/30 text-center py-2 px-4 text-xs tracking-[0.06em]">
            {settings.announcement}
          </div>
        )}

        {page !== 'admin' && (
          <Navbar
            currentPage={page}
            onNavigate={navigate}
            onOpenBooking={openBooking}
            settings={settings}
          />
        )}

        <main className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={page}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              {page === 'home' && (
                <HomePage
                  settings={settings}
                  experiences={experiences}
                  horses={horses}
                  testimonials={testimonials}
                  onNavigate={navigate}
                  onOpenBooking={openBooking}
                />
              )}
              {page === 'about' && <AboutPage onNavigate={navigate} onOpenBooking={() => openBooking()} />}
              {page === 'horses' && <HorsesPage horses={horses} onOpenBooking={openBooking} />}
              {page === 'experiences' && (
                <ExperiencesPage experiences={experiences} onOpenBooking={openBooking} />
              )}
              {page === 'lessons' && <LessonsPage lessons={lessons} onOpenBooking={openBooking} />}
              {page === 'events' && <EventsPage events={events} onOpenBooking={openBooking} />}
              {page === 'gallery' && <GalleryPage items={gallery} />}
              {page === 'journal' && <JournalPage articles={articles} />}
              {page === 'contact' && (
                <ContactPage settings={settings} onOpenBooking={() => openBooking()} />
              )}
              {page === 'privacy' && <LegalPage mode="privacy" />}
              {page === 'terms' && <LegalPage mode="terms" />}
              {page === 'admin' && (
                <AdminPage
                  onDataUpdated={refreshData}
                  onRedirectHome={() => navigate('home')}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {page !== 'admin' && (
          <>
            <Footer
              onNavigate={navigate}
              onOpenBooking={() => openBooking()}
              settings={settings}
              soundEnabled={effectiveSound}
              onToggleSound={() => setLocalSoundOverride((prev) => !(prev ?? theme.horseSoundEnabled))}
            />
            <RoamingHorseOverlay
              enabled={theme.footerHorse3DEnabled}
              accentColor={theme.goldColor}
              midnightColor={theme.midnightColor}
            />
            <FloatingWhatsApp settings={settings} />
          </>
        )}

        <BookingModal
          open={bookingOpen}
          onClose={() => setBookingOpen(false)}
          initialActivity={bookingActivity}
          activities={experiences}
          settings={settings}
        />
      </div>
    </ErrorBoundary>
  );
}
