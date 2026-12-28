import {
  ArticleItem,
  BookingRecord,
  EventItem,
  ExperienceItem,
  GalleryItem,
  HorseProfile,
  LessonItem,
  SiteSettings,
  TestimonialItem,
} from '../types';
import {
  DEFAULT_ARTICLES,
  DEFAULT_EVENTS,
  DEFAULT_EXPERIENCES,
  DEFAULT_GALLERY,
  DEFAULT_HORSES,
  DEFAULT_LESSONS,
  DEFAULT_SETTINGS,
  DEFAULT_THEME,
} from '../data/defaults';

export async function submitBookingEnquiry(input: {
  fullName: string;
  email: string;
  phone: string;
  activity: string;
  preferredDate: string;
  preferredTime: string;
  participants: number;
  experienceLevel: BookingRecord['experienceLevel'];
  participantAges?: string;
  notes?: string;
}): Promise<{ id: string; reference: string }> {
  const res = await fetch('/api/public/bookings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    throw new Error('Could not record booking enquiry.');
  }
  return (await res.json()) as { id: string; reference: string };
}

export async function submitGeneralInquiry(input: {
  fullName: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}): Promise<{ id: string; reference: string }> {
  const res = await fetch('/api/public/inquiries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    throw new Error('Could not submit message.');
  }
  return (await res.json()) as { id: string; reference: string };
}

export async function loadPublicSiteData(): Promise<{
  settings: SiteSettings;
  horses: HorseProfile[];
  activities: ExperienceItem[];
  lessons: LessonItem[];
  events: EventItem[];
  gallery: GalleryItem[];
  testimonials: TestimonialItem[];
  articles: ArticleItem[];
}> {
  try {
    const res = await fetch('/api/public/site', { cache: 'no-store' });
    if (!res.ok) throw new Error('Public API unavailable');
    const data = (await res.json()) as {
      settings?: Partial<SiteSettings>;
      horses?: HorseProfile[];
      activities?: ExperienceItem[];
      lessons?: LessonItem[];
      events?: EventItem[];
      gallery?: GalleryItem[];
      testimonials?: TestimonialItem[];
      articles?: ArticleItem[];
    };

    const sortByOrder = <T extends { sortOrder?: number }>(items: T[]) =>
      [...items].sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));

    return {
      settings: {
        ...DEFAULT_SETTINGS,
        ...(data.settings || {}),
        theme: {
          ...DEFAULT_THEME,
          ...(data.settings?.theme || {}),
        },
      },
      horses:
        data.horses && data.horses.length > 0 ? sortByOrder(data.horses) : DEFAULT_HORSES,
      activities:
        data.activities && data.activities.length > 0
          ? sortByOrder(data.activities)
          : DEFAULT_EXPERIENCES,
      lessons:
        data.lessons && data.lessons.length > 0 ? sortByOrder(data.lessons) : DEFAULT_LESSONS,
      events:
        data.events && data.events.length > 0 ? sortByOrder(data.events) : DEFAULT_EVENTS,
      gallery:
        data.gallery && data.gallery.length > 0 ? sortByOrder(data.gallery) : DEFAULT_GALLERY,
      testimonials: data.testimonials && data.testimonials.length > 0 ? data.testimonials : [],
      articles:
        data.articles && data.articles.length > 0 ? data.articles : DEFAULT_ARTICLES,
    };
  } catch {
    return {
      settings: { ...DEFAULT_SETTINGS, theme: { ...DEFAULT_THEME } },
      horses: DEFAULT_HORSES,
      activities: DEFAULT_EXPERIENCES,
      lessons: DEFAULT_LESSONS,
      events: DEFAULT_EVENTS,
      gallery: DEFAULT_GALLERY,
      testimonials: [],
      articles: DEFAULT_ARTICLES,
    };
  }
}
