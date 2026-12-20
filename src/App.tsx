import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { testConnection } from './lib/firebase';
import { loadPublicSiteData } from './lib/dataService';
import {
  DEFAULT_ARTICLES,
  DEFAULT_EVENTS,
  DEFAULT_EXPERIENCES,
  DEFAULT_GALLERY,
  DEFAULT_HORSES,
  DEFAULT_LESSONS,
  DEFAULT_SETTINGS,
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

function pathToRoute(pathname: string): PageRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const entry = (Object.entries(ROUTE_PATHS) as [PageRoute, string][]).find(([, p]) => p === clean);
  return entry ? entry[0] : 'home';
}

export default function App() {
  const [page, setPage] = useState<PageRoute>(() => pathToRoute(window.location.pathname));
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingActivity, setBookingActivity] = useState<string | undefined>(undefined);

  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [horses, setHorses] = useState<HorseProfile[]>(DEFAULT_HORSES);
  const [experiences, setExperiences] = useState<ExperienceItem[]>(DEFAULT_EXPERIENCES);
  const [lessons, setLessons] = useState<LessonItem[]>(DEFAULT_LESSONS);
  const [events, setEvents] = useState<EventItem[]>(DEFAULT_EVENTS);
  const [gallery, setGallery] = useState<GalleryItem[]>(DEFAULT_GALLERY);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [articles, setArticles] = useState<ArticleItem[]>(DEFAULT_ARTICLES);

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
    void testConnection();
    void refreshData();
  }, [refreshData]);

  useEffect(() => {
    const onPop = () => setPage(pathToRoute(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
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
      admin: 'Admin Portal — Flame Tree Stables',
    };
    document.title = titles[page] || settings.seoTitle;
  }, [page, settings.seoTitle]);

  const navigate = (next: PageRoute) => {
    if (window.location.pathname !== ROUTE_PATHS[next]) {
      window.history.pushState({}, '', ROUTE_PATHS[next]);
    }
    setPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openBooking = (activity?: string) => {
    setBookingActivity(activity);
    setBookingOpen(true);
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#F5F0E6] text-[#171A17]">
        <CustomCursor />

        <Navbar
          currentPage={page}
          onNavigate={navigate}
          onOpenBooking={openBooking}
          settings={settings}
        />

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
              {page === 'admin' && <AdminPage settings={settings} onDataUpdated={refreshData} />}
            </motion.div>
          </AnimatePresence>
        </main>

        {page !== 'admin' && (
          <>
            <Footer onNavigate={navigate} onOpenBooking={() => openBooking()} settings={settings} />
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
