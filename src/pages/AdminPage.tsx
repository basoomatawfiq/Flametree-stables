import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  Calendar,
  Download,
  Image as ImageIcon,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Settings,
  Shield,
  Trash2,
} from 'lucide-react';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
} from '../lib/firebase';
import {
  adminDeleteDoc,
  adminFetchAdmins,
  adminFetchAll,
  adminFetchAuditLogs,
  adminFetchBookings,
  adminFetchInquiries,
  adminSaveDoc,
  adminSaveSettings,
  adminSeedDefaults,
  adminUpdateBooking,
  adminUpdateInquiryStatus,
} from '../lib/dataService';
import { ASSET_MANIFEST } from '../data/assetManifest';
import {
  AdminUserRecord,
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

type AdminTab =
  | 'overview'
  | 'bookings'
  | 'inquiries'
  | 'horses'
  | 'experiences'
  | 'events'
  | 'gallery'
  | 'testimonials'
  | 'settings'
  | 'audit';

interface AdminPageProps {
  settings: SiteSettings;
  onDataUpdated: () => Promise<void>;
}

export function AdminPage({ settings: initialSettings, onDataUpdated }: AdminPageProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [horses, setHorses] = useState<HorseProfile[]>([]);
  const [activities, setActivities] = useState<ExperienceItem[]>([]);
  const [lessons, setLessons] = useState<LessonItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [admins, setAdmins] = useState<AdminUserRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [siteForm, setSiteForm] = useState<SiteSettings>(initialSettings);

  const [bookingFilter, setBookingFilter] = useState<string>('all');
  const [editingHorse, setEditingHorse] = useState<HorseProfile | null>(null);
  const [editingGallery, setEditingGallery] = useState<GalleryItem | null>(null);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [newTestimonial, setNewTestimonial] = useState({ author: '', role: '', quote: '', published: false });
  const [newAdmin, setNewAdmin] = useState({ uid: '', email: '', role: 'admin' as 'admin' | 'editor', displayName: '' });

  useEffect(() => {
    setSiteForm(initialSettings);
  }, [initialSettings]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setAuthError(null);
      if (!u) {
        setIsAuthorized(false);
        setAuthReady(true);
        return;
      }
      if (!u.emailVerified) {
        setIsAuthorized(false);
        setAuthReady(true);
        setAuthError('A verified email account is required to access the Admin Portal.');
        return;
      }
      if (u.email === BOOTSTRAPPED_ADMIN_EMAIL) {
        setIsAuthorized(true);
        setAuthReady(true);
        return;
      }
      try {
        const snap = await getDoc(doc(db, 'admins', u.uid));
        setIsAuthorized(snap.exists());
      } catch {
        setIsAuthorized(false);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 4000);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [b, inq, h, act, les, ev, gal, test, adm, logs] = await Promise.all([
        adminFetchBookings(),
        adminFetchInquiries(),
        adminFetchAll<HorseProfile>('horses'),
        adminFetchAll<ExperienceItem>('activities'),
        adminFetchAll<LessonItem>('lessons'),
        adminFetchAll<EventItem>('events'),
        adminFetchAll<GalleryItem>('gallery'),
        adminFetchAll<TestimonialItem>('testimonials'),
        adminFetchAdmins(),
        adminFetchAuditLogs(),
      ]);
      setBookings(b);
      setInquiries(inq);
      setHorses(h.sort((x, y) => (x.sortOrder ?? 99) - (y.sortOrder ?? 99)));
      setActivities(act.sort((x, y) => (x.sortOrder ?? 99) - (y.sortOrder ?? 99)));
      setLessons(les.sort((x, y) => (x.sortOrder ?? 99) - (y.sortOrder ?? 99)));
      setEvents(ev.sort((x, y) => (x.sortOrder ?? 99) - (y.sortOrder ?? 99)));
      setGallery(gal.sort((x, y) => (x.sortOrder ?? 99) - (y.sortOrder ?? 99)));
      setTestimonials(test);
      setAdmins(adm);
      setAuditLogs(logs);
    } catch (err) {
      console.error(err);
      flash('Unable to refresh some collections. Check permissions or network.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authReady && isAuthorized) {
      void loadAll();
    }
  }, [authReady, isAuthorized]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setAuthError('Google sign-in was cancelled or blocked.');
    }
  };

  const filteredBookings = useMemo(
    () => bookings.filter((b) => bookingFilter === 'all' || b.status === bookingFilter),
    [bookings, bookingFilter]
  );

  const exportBookingsCsv = () => {
    const headers = ['Reference', 'Name', 'Email', 'Phone', 'Activity', 'Date', 'Time', 'Participants', 'Experience', 'Status', 'Notes'];
    const rows = bookings.map((b) => [
      b.reference,
      b.fullName,
      b.email,
      b.phone,
      b.activity,
      b.preferredDate,
      b.preferredTime,
      b.participants,
      b.experienceLevel,
      b.status,
      (b.notes || '').replace(/"/g, '""'),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.map((v) => `"${String(v)}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `flame-tree-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen pt-[72px] bg-[#091B15] text-[#F5F0E6] flex items-center justify-center">
        <p className="text-sm text-[#F5F0E6]/70">Checking session…</p>
      </div>
    );
  }

  if (!user || !isAuthorized) {
    return (
      <div className="min-h-screen pt-[72px] bg-[#091B15] text-[#F5F0E6] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#102B20] border border-[#F5F0E6]/12 p-8 md:p-10 space-y-6">
          <div className="space-y-2">
            <p className="text-[11px] tracking-[0.2em] uppercase text-[#C5A46D]">Admin Portal</p>
            <h1 className="font-serif text-3xl text-[#F5F0E6]">Flame Tree Stables Management</h1>
            <p className="text-sm text-[#F5F0E6]/70 leading-relaxed">
              Sign in with an authorized, verified Google account to manage booking enquiries, herd
              profiles, gallery imagery, and site settings.
            </p>
          </div>
          {authError && (
            <div className="p-3 bg-[#72523B]/25 border border-[#C5A46D]/40 text-xs text-[#F5F0E6]">
              {authError}
            </div>
          )}
          {user && !isAuthorized && (
            <div className="p-3 bg-[#72523B]/25 border border-[#C5A46D]/40 text-xs text-[#F5F0E6] space-y-2">
              <p>
                Signed in as <strong>{user.email}</strong>, which is not yet on the authorized
                administrators list.
              </p>
              <button
                type="button"
                onClick={() => signOut(auth)}
                className="underline underline-offset-4 cursor-pointer"
              >
                Sign out
              </button>
            </div>
          )}
          {!user && (
            <button
              type="button"
              onClick={handleSignIn}
              className="w-full py-3.5 bg-[#C5A46D] text-[#091B15] text-xs tracking-[0.14em] uppercase font-semibold hover:bg-[#d6b885] transition-colors cursor-pointer"
            >
              Sign In With Google
            </button>
          )}
        </div>
      </div>
    );
  }

  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'bookings', label: `Bookings (${bookings.length})` },
    { id: 'inquiries', label: `Messages (${inquiries.length})` },
    { id: 'horses', label: 'Horses' },
    { id: 'experiences', label: 'Programs' },
    { id: 'events', label: 'Events' },
    { id: 'gallery', label: 'Gallery' },
    { id: 'testimonials', label: 'Reflections' },
    { id: 'settings', label: 'Settings & SEO' },
    { id: 'audit', label: 'Users & Log' },
  ];

  return (
    <div className="min-h-screen pt-[72px] bg-[#F5F0E6] text-[#171A17]">
      <div className="bg-[#091B15] text-[#F5F0E6] border-b border-[#F5F0E6]/10">
        <div className="max-w-[1360px] mx-auto px-6 md:px-10 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-[11px] tracking-[0.2em] uppercase text-[#C5A46D]">Admin Portal</p>
            <h1 className="font-serif text-3xl text-[#F5F0E6]">Content & Booking Management</h1>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="text-[#F5F0E6]/65 hidden sm:inline">{user.email}</span>
            <button
              type="button"
              onClick={loadAll}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#F5F0E6]/25 hover:border-[#C5A46D] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#F5F0E6]/25 hover:border-[#C5A46D] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
        <div className="max-w-[1360px] mx-auto px-6 md:px-10 flex items-center gap-1 overflow-x-auto pb-0">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-3 text-xs tracking-[0.08em] uppercase whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                tab === t.id
                  ? 'border-[#C5A46D] text-[#C5A46D]'
                  : 'border-transparent text-[#F5F0E6]/65 hover:text-[#F5F0E6]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-[1360px] mx-auto px-6 md:px-10 py-10 space-y-8">
        {notice && (
          <div className="p-3.5 bg-[#102B20] text-[#F5F0E6] text-xs tracking-[0.04em]">
            {notice}
          </div>
        )}

        {/* OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-10">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Booking Enquiries', value: bookings.length, icon: Calendar },
                { label: 'Contact Messages', value: inquiries.length, icon: Mail },
                { label: 'Managed Horses', value: horses.length, icon: Shield },
                { label: 'Gallery Media', value: gallery.length, icon: ImageIcon },
              ].map((stat) => (
                <div key={stat.label} className="bg-white border border-[#102B20]/10 p-6">
                  <div className="flex items-center justify-between text-[#72523B] mb-3">
                    <span className="text-[11px] tracking-[0.14em] uppercase">{stat.label}</span>
                    <stat.icon className="w-4 h-4" />
                  </div>
                  <p className="font-serif text-4xl text-[#102B20] tabular-nums">{stat.value}</p>
                </div>
              ))}
            </div>

            <div className="bg-white border border-[#102B20]/10 p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-1 max-w-xl">
                <h2 className="font-serif text-2xl text-[#102B20]">Initialize Default Content</h2>
                <p className="text-sm text-[#171A17]/75">
                  Copy the initial verified copy, programs, lessons, honest horse slots, and gallery
                  placeholders into Firestore so every item can be edited live here.
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await adminSeedDefaults();
                  await loadAll();
                  await onDataUpdated();
                  flash('Default site records written to Firestore.');
                }}
                className="px-6 py-3 bg-[#102B20] text-[#F5F0E6] text-xs tracking-[0.14em] uppercase whitespace-nowrap shrink-0 hover:bg-[#091B15] cursor-pointer"
              >
                Initialize Database Content
              </button>
            </div>

            <div className="bg-white border border-[#102B20]/10 p-8">
              <h2 className="font-serif text-2xl text-[#102B20] mb-4">Media Replacement Checklist</h2>
              <div className="divide-y divide-[#102B20]/10">
                {ASSET_MANIFEST.map((m) => (
                  <div key={m.id} className="py-3.5 grid grid-cols-1 md:grid-cols-12 gap-2 text-xs">
                    <span className="md:col-span-3 font-medium text-[#102B20]">{m.label}</span>
                    <span className="md:col-span-2 text-[#72523B] uppercase tracking-[0.06em]">
                      {m.sourceStatus.replace(/-/g, ' ')}
                    </span>
                    <span className="md:col-span-7 text-[#171A17]/75">{m.replacementChecklist}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* BOOKINGS */}
        {tab === 'bookings' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap gap-1 bg-[#EBE4D5] p-1">
                {['all', 'new', 'pending', 'confirmed', 'completed', 'cancelled'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setBookingFilter(st)}
                    className={`px-3.5 py-1.5 text-xs uppercase tracking-[0.08em] cursor-pointer ${
                      bookingFilter === st ? 'bg-[#102B20] text-[#F5F0E6]' : 'text-[#102B20]/75'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={exportBookingsCsv}
                className="inline-flex items-center gap-2 px-4 py-2 border border-[#102B20]/25 bg-white text-xs uppercase tracking-[0.12em] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </div>

            {filteredBookings.length === 0 ? (
              <div className="bg-white border border-[#102B20]/10 p-12 text-center text-sm text-[#72523B]">
                No booking enquiries found for this status filter.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredBookings.map((b) => (
                  <BookingRow
                    key={b.id}
                    booking={b}
                    onSave={async (status, notes) => {
                      await adminUpdateBooking(b.id, status, notes);
                      await loadAll();
                      flash(`Updated ${b.reference} to ${status}.`);
                    }}
                    onDelete={async () => {
                      if (!window.confirm(`Delete booking enquiry ${b.reference}?`)) return;
                      await adminDeleteDoc('bookings', b.id);
                      await loadAll();
                      flash(`Deleted ${b.reference}.`);
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* INQUIRIES */}
        {tab === 'inquiries' && (
          <div className="space-y-4">
            {inquiries.length === 0 ? (
              <div className="bg-white border border-[#102B20]/10 p-12 text-center text-sm text-[#72523B]">
                No general contact messages yet.
              </div>
            ) : (
              inquiries.map((m) => (
                <div key={m.id} className="bg-white border border-[#102B20]/10 p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-mono text-xs text-[#72523B]">
                        {m.reference} · {m.status.toUpperCase()}
                      </p>
                      <h3 className="font-serif text-2xl text-[#102B20]">{m.subject}</h3>
                      <p className="text-xs text-[#171A17]/70">
                        {m.fullName} · {m.email} {m.phone ? `· ${m.phone}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={m.status}
                        onChange={async (e) => {
                          await adminUpdateInquiryStatus(m.id, e.target.value as InquiryRecord['status']);
                          await loadAll();
                          flash('Message status updated.');
                        }}
                        className="border border-[#102B20]/20 bg-[#F5F0E6]/40 px-2.5 py-1.5 text-xs"
                      >
                        <option value="new">New</option>
                        <option value="replied">Replied</option>
                        <option value="archived">Archived</option>
                      </select>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!window.confirm('Delete this message?')) return;
                          await adminDeleteDoc('inquiries', m.id);
                          await loadAll();
                          flash('Message deleted.');
                        }}
                        aria-label="Delete message"
                        className="p-2 text-[#72523B] hover:text-[#102B20] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-[#171A17]/80 leading-relaxed border-t border-[#102B20]/10 pt-3">
                    {m.message}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {/* HORSES */}
        {tab === 'horses' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl text-[#102B20]">Herd Profiles</h2>
              <button
                type="button"
                onClick={() =>
                  setEditingHorse({
                    id: `horse-${Date.now().toString(36)}`,
                    name: '',
                    breed: '',
                    coat: '',
                    personality: '',
                    suitability: 'beginner',
                    facts: '',
                    availability: 'available',
                    imageUrl: '',
                    isPlaceholderImage: false,
                    isVerifiedProfile: true,
                    visible: true,
                    sortOrder: horses.length + 1,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#102B20] text-[#F5F0E6] text-xs uppercase tracking-[0.12em] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Horse
              </button>
            </div>

            {editingHorse && (
              <div className="bg-white border border-[#102B20]/20 p-6 space-y-4">
                <h3 className="font-serif text-xl text-[#102B20]">Edit Horse Profile</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <input
                    placeholder="Horse name"
                    value={editingHorse.name}
                    onChange={(e) => setEditingHorse({ ...editingHorse, name: e.target.value })}
                    className="border border-[#102B20]/20 px-3 py-2"
                  />
                  <input
                    placeholder="Breed (optional)"
                    value={editingHorse.breed || ''}
                    onChange={(e) => setEditingHorse({ ...editingHorse, breed: e.target.value })}
                    className="border border-[#102B20]/20 px-3 py-2"
                  />
                  <select
                    value={editingHorse.suitability}
                    onChange={(e) =>
                      setEditingHorse({ ...editingHorse, suitability: e.target.value as HorseProfile['suitability'] })
                    }
                    className="border border-[#102B20]/20 px-3 py-2"
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="experienced">Experienced</option>
                    <option value="pony">Pony</option>
                    <option value="all-levels">All Levels</option>
                    <option value="pending-confirmation">Pending Confirmation</option>
                  </select>
                  <select
                    value={editingHorse.availability}
                    onChange={(e) =>
                      setEditingHorse({ ...editingHorse, availability: e.target.value as HorseProfile['availability'] })
                    }
                    className="border border-[#102B20]/20 px-3 py-2"
                  >
                    <option value="available">Available</option>
                    <option value="limited">Limited</option>
                    <option value="rest">Resting</option>
                    <option value="pending-confirmation">Pending Confirmation</option>
                  </select>
                  <input
                    placeholder="Image URL"
                    value={editingHorse.imageUrl || ''}
                    onChange={(e) => setEditingHorse({ ...editingHorse, imageUrl: e.target.value })}
                    className="border border-[#102B20]/20 px-3 py-2 md:col-span-2"
                  />
                  <textarea
                    placeholder="Personality & notes"
                    rows={2}
                    value={editingHorse.personality || ''}
                    onChange={(e) => setEditingHorse({ ...editingHorse, personality: e.target.value })}
                    className="border border-[#102B20]/20 px-3 py-2 md:col-span-2"
                  />
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={editingHorse.visible}
                      onChange={(e) => setEditingHorse({ ...editingHorse, visible: e.target.checked })}
                    />
                    Visible publicly
                  </label>
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={Boolean(editingHorse.isVerifiedProfile)}
                      onChange={(e) => setEditingHorse({ ...editingHorse, isVerifiedProfile: e.target.checked })}
                    />
                    Verified real stable profile
                  </label>
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={async () => {
                      const { id, ...payload } = editingHorse;
                      await adminSaveDoc('horses', id, payload as Record<string, unknown>, `Saved horse profile ${editingHorse.name}`);
                      setEditingHorse(null);
                      await loadAll();
                      await onDataUpdated();
                      flash('Horse profile saved.');
                    }}
                    className="px-5 py-2 bg-[#102B20] text-[#F5F0E6] text-xs uppercase tracking-[0.12em] cursor-pointer"
                  >
                    Save Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingHorse(null)}
                    className="px-5 py-2 border border-[#102B20]/20 text-xs uppercase tracking-[0.12em] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {horses.map((h) => (
                <div key={h.id} className="bg-white border border-[#102B20]/10 p-5 space-y-2">
                  <p className="text-[11px] uppercase tracking-[0.08em] text-[#72523B]">
                    {h.visible ? 'Public' : 'Hidden'} · {h.isVerifiedProfile ? 'Verified' : 'Slot'}
                  </p>
                  <h3 className="font-serif text-xl text-[#102B20]">{h.name}</h3>
                  <p className="text-xs text-[#171A17]/70 line-clamp-2">{h.personality}</p>
                  <div className="flex gap-4 pt-3 text-xs uppercase tracking-[0.1em]">
                    <button type="button" onClick={() => setEditingHorse(h)} className="text-[#102B20] underline cursor-pointer">
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm(`Remove ${h.name}?`)) return;
                        await adminDeleteDoc('horses', h.id);
                        await loadAll();
                        await onDataUpdated();
                        flash('Horse profile deleted.');
                      }}
                      className="text-[#72523B] underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PROGRAMS (EXPERIENCES & LESSONS) */}
        {tab === 'experiences' && (
          <div className="space-y-8">
            <div className="bg-white border border-[#102B20]/10 p-6 space-y-4">
              <h2 className="font-serif text-2xl text-[#102B20]">Riding Experiences ({activities.length})</h2>
              <div className="divide-y divide-[#102B20]/10">
                {activities.map((a) => (
                  <div key={a.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                    <div>
                      <p className="font-medium text-[#102B20]">{a.title}</p>
                      <p className="text-xs text-[#72523B]">
                        {a.availabilityStatus} · {a.visible ? 'Visible' : 'Hidden'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const { id, ...rest } = a;
                        await adminSaveDoc('activities', id, { ...rest, visible: !a.visible }, `Toggled visibility on ${a.title}`);
                        await loadAll();
                        await onDataUpdated();
                        flash('Updated experience visibility.');
                      }}
                      className="text-xs uppercase tracking-[0.1em] underline text-[#102B20] cursor-pointer"
                    >
                      {a.visible ? 'Hide' : 'Show'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-[#102B20]/10 p-6 space-y-4">
              <h2 className="font-serif text-2xl text-[#102B20]">Riding Lessons ({lessons.length})</h2>
              <div className="divide-y divide-[#102B20]/10">
                {lessons.map((l) => (
                  <div key={l.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                    <div>
                      <p className="font-medium text-[#102B20]">{l.title}</p>
                      <p className="text-xs text-[#72523B]">
                        {l.level} · {l.visible ? 'Visible' : 'Hidden'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const { id, ...rest } = l;
                        await adminSaveDoc('lessons', id, { ...rest, visible: !l.visible }, `Toggled visibility on ${l.title}`);
                        await loadAll();
                        await onDataUpdated();
                        flash('Updated lesson visibility.');
                      }}
                      className="text-xs uppercase tracking-[0.1em] underline text-[#102B20] cursor-pointer"
                    >
                      {l.visible ? 'Hide' : 'Show'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* EVENTS */}
        {tab === 'events' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl text-[#102B20]">Events & Activities</h2>
              <button
                type="button"
                onClick={() =>
                  setEditingEvent({
                    id: `ev-${Date.now().toString(36)}`,
                    title: '',
                    category: 'special',
                    dateLabel: 'Date TBC',
                    summary: '',
                    status: 'schedule-tbc',
                    visible: true,
                    sortOrder: events.length + 1,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#102B20] text-[#F5F0E6] text-xs uppercase tracking-[0.12em] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Event
              </button>
            </div>

            {editingEvent && (
              <div className="bg-white border border-[#102B20]/20 p-6 space-y-4 text-sm">
                <input
                  placeholder="Event title"
                  value={editingEvent.title}
                  onChange={(e) => setEditingEvent({ ...editingEvent, title: e.target.value })}
                  className="w-full border border-[#102B20]/20 px-3 py-2"
                />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <select
                    value={editingEvent.category}
                    onChange={(e) => setEditingEvent({ ...editingEvent, category: e.target.value as EventItem['category'] })}
                    className="border border-[#102B20]/20 px-3 py-2"
                  >
                    <option value="competition">Competition</option>
                    <option value="gymkhana">Gymkhana</option>
                    <option value="pony-camp">Pony Camp</option>
                    <option value="special">Special</option>
                    <option value="historical">Historical</option>
                  </select>
                  <select
                    value={editingEvent.status}
                    onChange={(e) => setEditingEvent({ ...editingEvent, status: e.target.value as EventItem['status'] })}
                    className="border border-[#102B20]/20 px-3 py-2"
                  >
                    <option value="upcoming-confirmed">Upcoming Confirmed</option>
                    <option value="schedule-tbc">Schedule TBC</option>
                    <option value="past-archive">Past Archive</option>
                  </select>
                  <input
                    placeholder="Date label"
                    value={editingEvent.dateLabel}
                    onChange={(e) => setEditingEvent({ ...editingEvent, dateLabel: e.target.value })}
                    className="border border-[#102B20]/20 px-3 py-2"
                  />
                </div>
                <textarea
                  rows={3}
                  placeholder="Event summary"
                  value={editingEvent.summary || ''}
                  onChange={(e) => setEditingEvent({ ...editingEvent, summary: e.target.value })}
                  className="w-full border border-[#102B20]/20 px-3 py-2"
                />
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={async () => {
                      const { id, ...payload } = editingEvent;
                      await adminSaveDoc('events', id, payload as Record<string, unknown>, `Saved event ${editingEvent.title}`);
                      setEditingEvent(null);
                      await loadAll();
                      await onDataUpdated();
                      flash('Event saved.');
                    }}
                    className="px-5 py-2 bg-[#102B20] text-[#F5F0E6] text-xs uppercase tracking-[0.12em] cursor-pointer"
                  >
                    Save Event
                  </button>
                  <button type="button" onClick={() => setEditingEvent(null)} className="px-5 py-2 border border-[#102B20]/20 text-xs uppercase cursor-pointer">
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-3">
              {events.map((ev) => (
                <div key={ev.id} className="bg-white border border-[#102B20]/10 p-5 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.08em] text-[#72523B]">
                      {ev.dateLabel} · {ev.status}
                    </p>
                    <h3 className="font-serif text-xl text-[#102B20]">{ev.title}</h3>
                  </div>
                  <div className="flex gap-4 text-xs uppercase">
                    <button type="button" onClick={() => setEditingEvent(ev)} className="underline cursor-pointer">
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm('Delete event?')) return;
                        await adminDeleteDoc('events', ev.id);
                        await loadAll();
                        await onDataUpdated();
                        flash('Event deleted.');
                      }}
                      className="text-[#72523B] underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* GALLERY */}
        {tab === 'gallery' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl text-[#102B20]">Gallery & Asset Sources</h2>
              <button
                type="button"
                onClick={() =>
                  setEditingGallery({
                    id: `gal-${Date.now().toString(36)}`,
                    title: '',
                    category: 'horses',
                    caption: '',
                    alt: '',
                    imageUrl: '',
                    sourceStatus: 'verified-stable-photo',
                    visible: true,
                    sortOrder: gallery.length + 1,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#102B20] text-[#F5F0E6] text-xs uppercase tracking-[0.12em] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Photo
              </button>
            </div>

            {editingGallery && (
              <div className="bg-white border border-[#102B20]/20 p-6 space-y-4 text-sm">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    placeholder="Title"
                    value={editingGallery.title}
                    onChange={(e) => setEditingGallery({ ...editingGallery, title: e.target.value })}
                    className="border border-[#102B20]/20 px-3 py-2"
                  />
                  <select
                    value={editingGallery.category}
                    onChange={(e) =>
                      setEditingGallery({ ...editingGallery, category: e.target.value as GalleryItem['category'] })
                    }
                    className="border border-[#102B20]/20 px-3 py-2"
                  >
                    <option value="horses">Horses</option>
                    <option value="riding">Riding</option>
                    <option value="countryside">Countryside</option>
                    <option value="events">Events</option>
                    <option value="stables">Stables</option>
                  </select>
                  <input
                    placeholder="Image URL"
                    value={editingGallery.imageUrl}
                    onChange={(e) => setEditingGallery({ ...editingGallery, imageUrl: e.target.value })}
                    className="border border-[#102B20]/20 px-3 py-2 md:col-span-2"
                  />
                  <select
                    value={editingGallery.sourceStatus}
                    onChange={(e) =>
                      setEditingGallery({
                        ...editingGallery,
                        sourceStatus: e.target.value as GalleryItem['sourceStatus'],
                      })
                    }
                    className="border border-[#102B20]/20 px-3 py-2"
                  >
                    <option value="verified-stable-photo">Verified Stable Photo</option>
                    <option value="illustrative-placeholder">Illustrative Placeholder</option>
                  </select>
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={editingGallery.visible}
                      onChange={(e) => setEditingGallery({ ...editingGallery, visible: e.target.checked })}
                    />
                    Visible in gallery
                  </label>
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={async () => {
                      const { id, ...payload } = editingGallery;
                      await adminSaveDoc('gallery', id, payload as Record<string, unknown>, `Saved gallery image ${editingGallery.title}`);
                      setEditingGallery(null);
                      await loadAll();
                      await onDataUpdated();
                      flash('Gallery item saved.');
                    }}
                    className="px-5 py-2 bg-[#102B20] text-[#F5F0E6] text-xs uppercase tracking-[0.12em] cursor-pointer"
                  >
                    Save Item
                  </button>
                  <button type="button" onClick={() => setEditingGallery(null)} className="px-5 py-2 border border-[#102B20]/20 text-xs uppercase cursor-pointer">
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {gallery.map((g) => (
                <div key={g.id} className="bg-white border border-[#102B20]/10 p-4 space-y-2">
                  <p className="text-[11px] uppercase tracking-[0.06em] text-[#72523B]">
                    {g.category} · {g.sourceStatus.replace(/-/g, ' ')}
                  </p>
                  <h3 className="font-serif text-lg text-[#102B20]">{g.title}</h3>
                  <div className="flex gap-3 text-xs uppercase pt-2">
                    <button type="button" onClick={() => setEditingGallery(g)} className="underline cursor-pointer">
                      Replace / Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm('Delete gallery item?')) return;
                        await adminDeleteDoc('gallery', g.id);
                        await loadAll();
                        await onDataUpdated();
                        flash('Gallery item deleted.');
                      }}
                      className="text-[#72523B] underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TESTIMONIALS */}
        {tab === 'testimonials' && (
          <div className="space-y-6">
            <div className="bg-white border border-[#102B20]/10 p-6 space-y-4">
              <h2 className="font-serif text-2xl text-[#102B20]">Add Verified Visitor Reflection</h2>
              <p className="text-xs text-[#72523B]">
                Only publish real, consented testimonials from actual Flame Tree Stables guests.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <input
                  placeholder="Guest full name"
                  value={newTestimonial.author}
                  onChange={(e) => setNewTestimonial({ ...newTestimonial, author: e.target.value })}
                  className="border border-[#102B20]/20 px-3 py-2"
                />
                <input
                  placeholder="Role or context (optional)"
                  value={newTestimonial.role}
                  onChange={(e) => setNewTestimonial({ ...newTestimonial, role: e.target.value })}
                  className="border border-[#102B20]/20 px-3 py-2"
                />
                <textarea
                  rows={3}
                  placeholder="Approved quote"
                  value={newTestimonial.quote}
                  onChange={(e) => setNewTestimonial({ ...newTestimonial, quote: e.target.value })}
                  className="border border-[#102B20]/20 px-3 py-2 md:col-span-2"
                />
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={newTestimonial.published}
                    onChange={(e) => setNewTestimonial({ ...newTestimonial, published: e.target.checked })}
                  />
                  Publish on homepage
                </label>
              </div>
              <button
                type="button"
                onClick={async () => {
                  if (!newTestimonial.author.trim() || newTestimonial.quote.trim().length < 10) return;
                  await adminSaveDoc(
                    'testimonials',
                    `test-${Date.now().toString(36)}`,
                    { ...newTestimonial },
                    `Added testimonial from ${newTestimonial.author}`
                  );
                  setNewTestimonial({ author: '', role: '', quote: '', published: false });
                  await loadAll();
                  await onDataUpdated();
                  flash('Visitor reflection saved.');
                }}
                className="px-5 py-2 bg-[#102B20] text-[#F5F0E6] text-xs uppercase tracking-[0.12em] cursor-pointer"
              >
                Save Reflection
              </button>
            </div>
            <div className="space-y-3">
              {testimonials.map((t) => (
                <div key={t.id} className="bg-white border border-[#102B20]/10 p-5 flex justify-between gap-4">
                  <div>
                    <p className="font-serif italic text-lg text-[#102B20]">“{t.quote}”</p>
                    <p className="text-xs text-[#72523B] mt-1">
                      {t.author} · {t.published ? 'Published' : 'Draft'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminDeleteDoc('testimonials', t.id);
                      await loadAll();
                      await onDataUpdated();
                      flash('Reflection removed.');
                    }}
                    className="text-xs text-[#72523B] underline self-start cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SETTINGS & SEO */}
        {tab === 'settings' && (
          <div className="bg-white border border-[#102B20]/10 p-8 space-y-6">
            <div className="flex items-center gap-2 text-[#102B20]">
              <Settings className="w-5 h-5 text-[#C5A46D]" />
              <h2 className="font-serif text-2xl">Site Content, Contact, Hours & SEO</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <label className="space-y-1">
                <span className="text-xs uppercase tracking-[0.1em] text-[#72523B]">Hero Headline</span>
                <input
                  value={siteForm.heroHeadline}
                  onChange={(e) => setSiteForm({ ...siteForm, heroHeadline: e.target.value })}
                  className="w-full border border-[#102B20]/20 px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs uppercase tracking-[0.1em] text-[#72523B]">Phone Display</span>
                <input
                  value={siteForm.phone}
                  onChange={(e) => setSiteForm({ ...siteForm, phone: e.target.value })}
                  className="w-full border border-[#102B20]/20 px-3 py-2"
                />
              </label>
              <label className="space-y-1 md:col-span-2">
                <span className="text-xs uppercase tracking-[0.1em] text-[#72523B]">Hero Supporting Text</span>
                <textarea
                  rows={2}
                  value={siteForm.heroSubheadline}
                  onChange={(e) => setSiteForm({ ...siteForm, heroSubheadline: e.target.value })}
                  className="w-full border border-[#102B20]/20 px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs uppercase tracking-[0.1em] text-[#72523B]">WhatsApp Digits</span>
                <input
                  value={siteForm.whatsappNumber}
                  onChange={(e) => setSiteForm({ ...siteForm, whatsappNumber: e.target.value })}
                  className="w-full border border-[#102B20]/20 px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs uppercase tracking-[0.1em] text-[#72523B]">Public Email</span>
                <input
                  value={siteForm.email}
                  onChange={(e) => setSiteForm({ ...siteForm, email: e.target.value })}
                  className="w-full border border-[#102B20]/20 px-3 py-2"
                />
              </label>
              <label className="space-y-1 md:col-span-2">
                <span className="text-xs uppercase tracking-[0.1em] text-[#72523B]">Address</span>
                <input
                  value={siteForm.address}
                  onChange={(e) => setSiteForm({ ...siteForm, address: e.target.value })}
                  className="w-full border border-[#102B20]/20 px-3 py-2"
                />
              </label>
              <label className="space-y-1 md:col-span-2">
                <span className="text-xs uppercase tracking-[0.1em] text-[#72523B]">Visiting Hours Note</span>
                <input
                  value={siteForm.hoursNote}
                  onChange={(e) => setSiteForm({ ...siteForm, hoursNote: e.target.value })}
                  className="w-full border border-[#102B20]/20 px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs uppercase tracking-[0.1em] text-[#72523B]">Facebook URL</span>
                <input
                  value={siteForm.facebookUrl}
                  onChange={(e) => setSiteForm({ ...siteForm, facebookUrl: e.target.value })}
                  className="w-full border border-[#102B20]/20 px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs uppercase tracking-[0.1em] text-[#72523B]">Instagram URL</span>
                <input
                  value={siteForm.instagramUrl}
                  onChange={(e) => setSiteForm({ ...siteForm, instagramUrl: e.target.value })}
                  className="w-full border border-[#102B20]/20 px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs uppercase tracking-[0.1em] text-[#72523B]">SEO Title</span>
                <input
                  value={siteForm.seoTitle}
                  onChange={(e) => setSiteForm({ ...siteForm, seoTitle: e.target.value })}
                  className="w-full border border-[#102B20]/20 px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs uppercase tracking-[0.1em] text-[#72523B]">SEO Meta Description</span>
                <input
                  value={siteForm.seoDescription}
                  onChange={(e) => setSiteForm({ ...siteForm, seoDescription: e.target.value })}
                  className="w-full border border-[#102B20]/20 px-3 py-2"
                />
              </label>
              <label className="flex items-center gap-2 text-xs md:col-span-2">
                <input
                  type="checkbox"
                  checked={siteForm.phoneVerified}
                  onChange={(e) => setSiteForm({ ...siteForm, phoneVerified: e.target.checked })}
                />
                Confirm phone / WhatsApp number is verified and current
              </label>
            </div>
            <button
              type="button"
              onClick={async () => {
                await adminSaveSettings(siteForm);
                await onDataUpdated();
                flash('Website settings saved to Firestore.');
              }}
              className="px-7 py-3 bg-[#102B20] text-[#F5F0E6] text-xs uppercase tracking-[0.14em] cursor-pointer"
            >
              Save Settings
            </button>
          </div>
        )}

        {/* AUDIT & USERS */}
        {tab === 'audit' && (
          <div className="space-y-8">
            <div className="bg-white border border-[#102B20]/10 p-6 space-y-4">
              <h2 className="font-serif text-2xl text-[#102B20]">Authorized Administrators</h2>
              <p className="text-xs text-[#72523B]">
                Primary owner: {BOOTSTRAPPED_ADMIN_EMAIL}. Add additional team members by Firebase Auth UID.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-sm">
                <input
                  placeholder="Auth UID"
                  value={newAdmin.uid}
                  onChange={(e) => setNewAdmin({ ...newAdmin, uid: e.target.value })}
                  className="border border-[#102B20]/20 px-3 py-2"
                />
                <input
                  placeholder="Email"
                  value={newAdmin.email}
                  onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
                  className="border border-[#102B20]/20 px-3 py-2"
                />
                <select
                  value={newAdmin.role}
                  onChange={(e) => setNewAdmin({ ...newAdmin, role: e.target.value as 'admin' | 'editor' })}
                  className="border border-[#102B20]/20 px-3 py-2"
                >
                  <option value="admin">Admin</option>
                  <option value="editor">Editor</option>
                </select>
                <button
                  type="button"
                  onClick={async () => {
                    if (!newAdmin.uid.trim() || !newAdmin.email.trim()) return;
                    await adminSaveDoc(
                      'admins',
                      newAdmin.uid.trim(),
                      { email: newAdmin.email.trim(), role: newAdmin.role, displayName: newAdmin.displayName },
                      `Added admin role for ${newAdmin.email}`
                    );
                    setNewAdmin({ uid: '', email: '', role: 'admin', displayName: '' });
                    await loadAll();
                    flash('Administrator role saved.');
                  }}
                  className="px-4 py-2 bg-[#102B20] text-[#F5F0E6] text-xs uppercase tracking-[0.12em] cursor-pointer"
                >
                  Grant Access
                </button>
              </div>
              <div className="divide-y divide-[#102B20]/10 pt-2">
                {admins.map((a) => (
                  <div key={a.id} className="py-2.5 flex items-center justify-between text-xs">
                    <span>
                      {a.email} · {a.role} · <span className="font-mono text-[#72523B]">{a.id}</span>
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminDeleteDoc('admins', a.id);
                        await loadAll();
                        flash('Admin access revoked.');
                      }}
                      className="text-[#72523B] underline cursor-pointer"
                    >
                      Revoke
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-[#102B20]/10 p-6 space-y-3">
              <h2 className="font-serif text-2xl text-[#102B20]">Admin Activity Log</h2>
              <div className="divide-y divide-[#102B20]/10 text-xs">
                {auditLogs.length === 0 ? (
                  <p className="py-4 text-[#72523B]">No recorded actions yet.</p>
                ) : (
                  auditLogs.map((l) => (
                    <div key={l.id} className="py-2.5 flex flex-wrap justify-between gap-2">
                      <span className="text-[#102B20]">{l.action}</span>
                      <span className="font-mono text-[#72523B]">
                        {l.actorEmail || l.actorUid} · {l.targetPath}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function BookingRow({
  booking,
  onSave,
  onDelete,
}: {
  booking: BookingRecord;
  onSave: (status: BookingStatus, notes: string) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [status, setStatus] = useState<BookingStatus>(booking.status);
  const [notes, setNotes] = useState(booking.internalNotes || '');

  return (
    <div className="bg-white border border-[#102B20]/10 p-6 space-y-4">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-xs text-[#72523B]">
            {booking.reference} · {booking.status.toUpperCase()}
          </p>
          <h3 className="font-serif text-2xl text-[#102B20]">
            {booking.fullName} — {booking.activity}
          </h3>
          <p className="text-xs text-[#171A17]/75">
            {booking.preferredDate} · {booking.preferredTime} · {booking.participants} rider(s) ·{' '}
            {booking.experienceLevel}
          </p>
          <p className="text-xs text-[#171A17]/70">
            <a href={`mailto:${booking.email}`} className="underline">{booking.email}</a> ·{' '}
            <a
              href={`https://wa.me/${booking.phone.replace(/\D/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              {booking.phone}
            </a>
          </p>
          {booking.notes && <p className="text-xs text-[#72523B] pt-1">Guest note: {booking.notes}</p>}
        </div>
        <button
          type="button"
          onClick={onDelete}
          aria-label="Delete booking enquiry"
          className="p-2 text-[#72523B] hover:text-[#102B20] self-start cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-3 pt-3 border-t border-[#102B20]/10">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as BookingStatus)}
          className="border border-[#102B20]/20 px-3 py-2 text-xs bg-[#F5F0E6]/40"
        >
          <option value="new">New</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <input
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Internal stable notes..."
          className="flex-1 border border-[#102B20]/20 px-3 py-2 text-xs"
        />
        <button
          type="button"
          onClick={() => onSave(status, notes)}
          className="px-5 py-2 bg-[#102B20] text-[#F5F0E6] text-xs uppercase tracking-[0.12em] cursor-pointer"
        >
          Save Update
        </button>
      </div>
    </div>
  );
}
