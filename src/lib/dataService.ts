import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  deleteDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  AdminUserRecord,
  ArticleItem,
  AuditLogRecord,
  BookingRecord,
  BookingStatus,
  EventItem,
  ExperienceItem,
  GalleryItem,
  HorseProfile,
  InquiryRecord,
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
} from '../data/defaults';

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${rand}`;
}

export async function logAdminAction(action: string, targetPath: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const id = makeDocId('log').toLowerCase();
  try {
    await setDoc(doc(db, 'auditLogs', id), {
      actorUid: user.uid,
      actorEmail: user.email || '',
      action: action.slice(0, 160),
      targetPath: targetPath.slice(0, 240),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Audit log write skipped:', error);
  }
}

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
  const id = `bk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const reference = `FTS-${new Date().getFullYear().toString().slice(-2)}${(new Date().getMonth() + 1)
    .toString()
    .padStart(2, '0')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  const payload = {
    reference,
    fullName: input.fullName.trim().slice(0, 120),
    email: input.email.trim().toLowerCase().slice(0, 160),
    phone: input.phone.trim().slice(0, 40),
    activity: input.activity.trim().slice(0, 120),
    preferredDate: input.preferredDate.trim().slice(0, 20),
    preferredTime: input.preferredTime.trim().slice(0, 40),
    participants: Math.max(1, Math.min(30, Math.round(input.participants))),
    experienceLevel: input.experienceLevel,
    participantAges: (input.participantAges || '').trim().slice(0, 120),
    notes: (input.notes || '').trim().slice(0, 1200),
    internalNotes: '',
    status: 'new' as const,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'bookings', id), payload);
    return { id, reference };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `bookings/${id}`);
  }
}

export async function submitGeneralInquiry(input: {
  fullName: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}): Promise<{ id: string; reference: string }> {
  const id = `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const reference = `MSG-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

  const payload = {
    reference,
    fullName: input.fullName.trim().slice(0, 120),
    email: input.email.trim().toLowerCase().slice(0, 160),
    phone: (input.phone || '').trim().slice(0, 40),
    subject: input.subject.trim().slice(0, 140),
    message: input.message.trim().slice(0, 2000),
    status: 'new' as const,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'inquiries', id), payload);
    return { id, reference };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `inquiries/${id}`);
  }
}

// Public content loaders (bounded queries, gracefully falling back to bundled defaults if collection is empty)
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
  const safeGet = async <T,>(fn: () => Promise<T>, fallback: T): Promise<T> => {
    try {
      return await fn();
    } catch {
      return fallback;
    }
  };

  const [settingsSnap, horsesSnap, activitiesSnap, lessonsSnap, eventsSnap, gallerySnap, testSnap, artSnap] =
    await Promise.all([
      safeGet(() => getDoc(doc(db, 'settings', 'site')), null),
      safeGet(() => getDocs(query(collection(db, 'horses'), where('visible', '==', true), limit(40))), null),
      safeGet(() => getDocs(query(collection(db, 'activities'), where('visible', '==', true), limit(30))), null),
      safeGet(() => getDocs(query(collection(db, 'lessons'), where('visible', '==', true), limit(30))), null),
      safeGet(() => getDocs(query(collection(db, 'events'), where('visible', '==', true), limit(30))), null),
      safeGet(() => getDocs(query(collection(db, 'gallery'), where('visible', '==', true), limit(60))), null),
      safeGet(() => getDocs(query(collection(db, 'testimonials'), where('published', '==', true), limit(20))), null),
      safeGet(() => getDocs(query(collection(db, 'articles'), where('published', '==', true), limit(20))), null),
    ]);

  const sortByOrder = <T extends { sortOrder?: number }>(items: T[]) =>
    [...items].sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));

  return {
    settings:
      settingsSnap && settingsSnap.exists()
        ? { ...DEFAULT_SETTINGS, ...(settingsSnap.data() as Partial<SiteSettings>) }
        : DEFAULT_SETTINGS,
    horses:
      horsesSnap && !horsesSnap.empty
        ? sortByOrder(horsesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<HorseProfile, 'id'>) })))
        : DEFAULT_HORSES,
    activities:
      activitiesSnap && !activitiesSnap.empty
        ? sortByOrder(activitiesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ExperienceItem, 'id'>) })))
        : DEFAULT_EXPERIENCES,
    lessons:
      lessonsSnap && !lessonsSnap.empty
        ? sortByOrder(lessonsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LessonItem, 'id'>) })))
        : DEFAULT_LESSONS,
    events:
      eventsSnap && !eventsSnap.empty
        ? sortByOrder(eventsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EventItem, 'id'>) })))
        : DEFAULT_EVENTS,
    gallery:
      gallerySnap && !gallerySnap.empty
        ? sortByOrder(gallerySnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GalleryItem, 'id'>) })))
        : DEFAULT_GALLERY,
    testimonials:
      testSnap && !testSnap.empty
        ? testSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TestimonialItem, 'id'>) }))
        : [],
    articles:
      artSnap && !artSnap.empty
        ? artSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ArticleItem, 'id'>) }))
        : DEFAULT_ARTICLES,
  };
}

// ---- Admin Operations ----

export async function adminFetchBookings(): Promise<BookingRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'bookings'), orderBy('createdAt', 'desc'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BookingRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'bookings');
  }
}

export async function adminUpdateBooking(id: string, status: BookingStatus, internalNotes: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'bookings', id), {
      status,
      internalNotes: internalNotes.slice(0, 1200),
      updatedAt: serverTimestamp(),
    });
    await logAdminAction(`Updated booking status to ${status}`, `bookings/${id}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${id}`);
  }
}

export async function adminDeleteDoc(col: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, col, id));
    await logAdminAction(`Deleted record from ${col}`, `${col}/${id}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${col}/${id}`);
  }
}

export async function adminSaveDoc<T extends Record<string, unknown>>(
  col: string,
  id: string,
  data: T,
  label: string,
): Promise<void> {
  try {
    await setDoc(doc(db, col, id), data, { merge: false });
    await logAdminAction(label, `${col}/${id}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${col}/${id}`);
  }
}

export async function adminFetchAll<T>(col: string, max = 80): Promise<T[]> {
  try {
    const snap = await getDocs(query(collection(db, col), limit(max)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) })) as T[];
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, col);
  }
}

export async function adminFetchInquiries(): Promise<InquiryRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InquiryRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'inquiries');
  }
}

export async function adminUpdateInquiryStatus(id: string, status: InquiryRecord['status']): Promise<void> {
  try {
    await updateDoc(doc(db, 'inquiries', id), { status });
    await logAdminAction(`Marked enquiry ${status}`, `inquiries/${id}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `inquiries/${id}`);
  }
}

export async function adminSaveSettings(settings: SiteSettings): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'site'), {
      ...settings,
      updatedAt: serverTimestamp(),
    });
    await logAdminAction('Updated site settings', 'settings/site');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/site');
  }
}

export async function adminFetchAdmins(): Promise<AdminUserRecord[]> {
  return adminFetchAll<AdminUserRecord>('admins', 50);
}

export async function adminFetchAuditLogs(): Promise<AuditLogRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(60)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLogRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'auditLogs');
  }
}

export async function adminSeedDefaults(): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, 'settings', 'site'), { ...DEFAULT_SETTINGS, updatedAt: serverTimestamp() });
  DEFAULT_HORSES.forEach((h) => {
    const { id, ...rest } = h;
    batch.set(doc(db, 'horses', id), { ...rest, updatedAt: serverTimestamp() });
  });
  DEFAULT_EXPERIENCES.forEach((e) => {
    const { id, ...rest } = e;
    batch.set(doc(db, 'activities', id), rest);
  });
  DEFAULT_LESSONS.forEach((l) => {
    const { id, ...rest } = l;
    batch.set(doc(db, 'lessons', id), rest);
  });
  DEFAULT_EVENTS.forEach((ev) => {
    const { id, ...rest } = ev;
    batch.set(doc(db, 'events', id), rest);
  });
  DEFAULT_GALLERY.forEach((g) => {
    const { id, ...rest } = g;
    batch.set(doc(db, 'gallery', id), rest);
  });
  DEFAULT_ARTICLES.forEach((a) => {
    const { id, ...rest } = a;
    batch.set(doc(db, 'articles', id), rest);
  });
  try {
    await batch.commit();
    await logAdminAction('Initialized default site content in Firestore', 'batch/seed');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch/seed');
  }
}
