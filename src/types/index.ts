export type PageRoute =
  | 'home'
  | 'about'
  | 'horses'
  | 'experiences'
  | 'lessons'
  | 'events'
  | 'gallery'
  | 'journal'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'admin';

export type BookingStatus = 'new' | 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface BookingRecord {
  id: string;
  reference: string;
  fullName: string;
  email: string;
  phone: string;
  activity: string;
  preferredDate: string;
  preferredTime: string;
  participants: number;
  experienceLevel: 'first-time' | 'beginner' | 'intermediate' | 'experienced' | 'mixed-group';
  participantAges?: string;
  notes?: string;
  status: BookingStatus;
  internalNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InquiryRecord {
  id: string;
  reference: string;
  fullName: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: 'new' | 'replied' | 'archived';
  createdAt?: unknown;
}

export interface HorseProfile {
  id: string;
  name: string;
  breed?: string;
  coat?: string;
  personality?: string;
  suitability: 'beginner' | 'intermediate' | 'experienced' | 'pony' | 'all-levels' | 'pending-confirmation';
  facts?: string;
  availability: 'available' | 'limited' | 'rest' | 'pending-confirmation';
  imageUrl?: string;
  isPlaceholderImage?: boolean;
  isVerifiedProfile?: boolean;
  visible: boolean;
  sortOrder: number;
}

export interface ExperienceItem {
  id: string;
  slug: string;
  title: string;
  category?: string;
  summary: string;
  description?: string;
  audience: string;
  durationNote?: string;
  requirements?: string;
  safetyNote?: string;
  availabilityStatus: 'confirm-on-enquiry' | 'available' | 'seasonal' | 'paused';
  imageUrl?: string;
  imagePosition?: string;
  visible: boolean;
  sortOrder: number;
}

export interface LessonItem {
  id: string;
  title: string;
  level: 'beginner' | 'intermediate' | 'advanced' | 'private' | 'group' | 'youth';
  summary: string;
  focus?: string;
  agePolicyNote?: string;
  priceNote?: string;
  visible: boolean;
  sortOrder: number;
}

export interface EventItem {
  id: string;
  title: string;
  category: 'competition' | 'gymkhana' | 'pony-camp' | 'special' | 'historical';
  dateLabel: string;
  summary?: string;
  status: 'upcoming-confirmed' | 'schedule-tbc' | 'past-archive';
  imageUrl?: string;
  visible: boolean;
  sortOrder: number;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: 'horses' | 'riding' | 'countryside' | 'events' | 'stables';
  caption?: string;
  alt?: string;
  imageUrl: string;
  imagePosition?: string;
  sourceStatus: 'verified-stable-photo' | 'illustrative-placeholder';
  visible: boolean;
  sortOrder: number;
}

export interface TestimonialItem {
  id: string;
  author: string;
  role?: string;
  quote: string;
  published: boolean;
}

export interface ArticleItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  body?: string;
  published: boolean;
  dateLabel?: string;
}

export interface SiteSettings {
  phone: string;
  whatsappNumber: string;
  phoneVerified: boolean;
  email: string;
  address: string;
  hoursNote: string;
  facebookUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  heroHeadline: string;
  heroSubheadline: string;
  seoTitle: string;
  seoDescription: string;
  announcement: string;
}

export interface AdminUserRecord {
  id: string;
  email: string;
  role: 'owner' | 'admin' | 'editor';
  displayName?: string;
}

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  actorEmail?: string;
  action: string;
  targetPath: string;
  createdAt?: unknown;
}
