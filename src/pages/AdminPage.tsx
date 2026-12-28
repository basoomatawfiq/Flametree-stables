import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  Shield,
  Users,
  Palette,
  Inbox,
  Mail,
  LogOut,
  Plus,
  Trash2,
  Download,
  Check,
  Code2,
  KeyRound,
  LayoutDashboard,
  FileText,
} from 'lucide-react';
import {
  claimDevHead,
  claimSystemAdmin,
  createAdminUser,
  deleteAdminUser,
  deleteBookingRecord,
  deleteContentRecord,
  deleteInquiryRecord,
  fetchAdminBootstrap,
  fetchAdminInitStatus,
  fetchAdminUsers,
  loginAdmin,
  logoutAdmin,
  patchBookingStatus,
  patchInquiryStatus,
  saveAdminSettings,
  saveContentRecord,
  saveDevTheme,
  updateOwnCredentials,
} from '../lib/adminApi';
import {
  AdminUserRecord,
  AuditLogRecord,
  BookingRecord,
  BookingStatus,
  DevTeamStatus,
  InquiryRecord,
  SiteSettings,
  ThemeConfig,
} from '../types';
import { DEFAULT_SETTINGS, DEFAULT_THEME } from '../data/defaults';
import { LogoMark } from '../components/LogoMark';

interface AdminPageProps {
  onDataUpdated: () => Promise<void>;
  onRedirectHome: () => void;
}

type TabId = 'overview' | 'bookings' | 'messages' | 'content' | 'dev-team' | 'security';
type ContentCol = 'horses' | 'activities' | 'lessons' | 'events' | 'gallery' | 'testimonials' | 'articles';

const COLLECTION_OPTIONS: { id: ContentCol; label: string }[] = [
  { id: 'horses', label: 'Horses' },
  { id: 'activities', label: 'Experiences' },
  { id: 'lessons', label: 'Lessons' },
  { id: 'events', label: 'Events' },
  { id: 'gallery', label: 'Gallery' },
  { id: 'testimonials', label: 'Reflections' },
  { id: 'articles', label: 'Journal' },
];

export function AdminPage({ onDataUpdated, onRedirectHome }: AdminPageProps) {
  // Token lives strictly in React state memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AdminUserRecord | null>(null);
  const [initialized, setInitialized] = useState<boolean | null>(null);

  // Auth form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);

  // Workspace data
  const [tab, setTab] = useState<TabId>('overview');
  const [toast, setToast] = useState<string | null>(null);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [theme, setTheme] = useState<ThemeConfig>(DEFAULT_THEME);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [contentMap, setContentMap] = useState<Record<ContentCol, Record<string, unknown>[]>>({
    horses: [],
    activities: [],
    lessons: [],
    events: [],
    gallery: [],
    testimonials: [],
    articles: [],
  });
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [devTeam, setDevTeam] = useState<DevTeamStatus>({ claimed: false });
  const [adminsList, setAdminsList] = useState<AdminUserRecord[]>([]);

  // Content editor state
  const [activeCol, setActiveCol] = useState<ContentCol>('horses');
  const [editorId, setEditorId] = useState('');
  const [editorJson, setEditorJson] = useState('');
  const [editorError, setEditorError] = useState<string | null>(null);

  // Credential rotation state
  const [credCurrentPw, setCredCurrentPw] = useState('');
  const [credNewEmail, setCredNewEmail] = useState('');
  const [credNewName, setCredNewName] = useState('');
  const [credNewPw, setCredNewPw] = useState('');

  // New admin state
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminPw, setNewAdminPw] = useState('');
  const [newAdminRole, setNewAdminRole] = useState<'admin' | 'editor'>('admin');

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    fetchAdminInitStatus()
      .then((res) => setInitialized(res.initialized))
      .catch(() => setInitialized(true));
  }, []);

  const loadWorkspace = useCallback(
    async (activeToken: string, activeUser: AdminUserRecord) => {
      try {
        const data = await fetchAdminBootstrap(activeToken);
        setSettings(data.settings);
        setTheme({ ...DEFAULT_THEME, ...(data.settings.theme || {}) });
        setBookings(data.bookings || []);
        setInquiries(data.inquiries || []);
        setContentMap({
          horses: data.horses || [],
          activities: data.activities || [],
          lessons: data.lessons || [],
          events: data.events || [],
          gallery: data.gallery || [],
          testimonials: data.testimonials || [],
          articles: data.articles || [],
        });
        setAuditLogs(data.auditLogs || []);
        setDevTeam({
          ...data.devTeam,
          isCurrentUserDevHead: Boolean(data.devTeam.claimed && data.devTeam.devHeadId === activeUser.id),
        });
        if (activeUser.role === 'system_admin') {
          const usersRes = await fetchAdminUsers(activeToken);
          setAdminsList(usersRes.users || []);
        }
      } catch {
        setToken(null);
        setUser(null);
        onRedirectHome();
      }
    },
    [onRedirectHome]
  );

  const handleClaim = async (e: FormEvent) => {
    e.preventDefault();
    setClaimError(null);
    setAuthBusy(true);
    try {
      const res = await claimSystemAdmin({ email, displayName, password });
      setToken(res.token);
      setUser(res.user);
      setInitialized(true);
      setPassword('');
      await loadWorkspace(res.token, res.user);
      notify('System Admin account initialized.');
    } catch (err) {
      setClaimError(err instanceof Error ? err.message : 'Could not complete claim.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      const res = await loginAdmin({ email, password });
      setToken(res.token);
      setUser(res.user);
      setPassword('');
      await loadWorkspace(res.token, res.user);
    } catch {
      // Security requirement: any wrong login attempt immediately redirects to the Home page
      setEmail('');
      setPassword('');
      onRedirectHome();
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    if (token) await logoutAdmin(token);
    setToken(null);
    setUser(null);
    onRedirectHome();
  };

  const handleBookingUpdate = async (id: string, status: BookingStatus, notes: string) => {
    if (!token || !user) return;
    await patchBookingStatus(token, id, status, notes);
    await loadWorkspace(token, user);
    notify('Booking updated.');
  };

  const handleBookingDelete = async (id: string) => {
    if (!token || !user) return;
    await deleteBookingRecord(token, id);
    await loadWorkspace(token, user);
    notify('Booking removed.');
  };

  const handleExportCsv = () => {
    const header = ['Reference', 'Name', 'Email', 'Phone', 'Activity', 'Date', 'Time', 'Guests', 'Level', 'Status'];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = bookings.map((b) =>
      [b.reference, b.fullName, b.email, b.phone, b.activity, b.preferredDate, b.preferredTime, b.participants, b.experienceLevel, b.status]
        .map(esc)
        .join(',')
    );
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `flame-tree-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleInquiryStatus = async (id: string, status: InquiryRecord['status']) => {
    if (!token || !user) return;
    await patchInquiryStatus(token, id, status);
    await loadWorkspace(token, user);
    notify('Message updated.');
  };

  const handleInquiryDelete = async (id: string) => {
    if (!token || !user) return;
    await deleteInquiryRecord(token, id);
    await loadWorkspace(token, user);
    notify('Message deleted.');
  };

  const handleSaveTheme = async () => {
    if (!token || !user) return;
    try {
      await saveDevTheme(token, theme);
      await saveAdminSettings(token, { ...settings, theme });
      await onDataUpdated();
      await loadWorkspace(token, user);
      notify('Visual & site changes published live.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save visual changes.');
    }
  };

  const handleClaimDevHead = async () => {
    if (!token || !user) return;
    try {
      const updated = await claimDevHead(token);
      setDevTeam(updated);
      await loadWorkspace(token, user);
      notify('Development Head position claimed.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Development Head already claimed.');
    }
  };

  const handleSaveContent = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !user) return;
    setEditorError(null);
    const id = editorId.trim();
    if (!/^[a-zA-Z0-9_-]{1,80}$/.test(id)) {
      setEditorError('Use letters, numbers, hyphens, or underscores for Record ID.');
      return;
    }
    try {
      const parsed = JSON.parse(editorJson) as Record<string, unknown>;
      await saveContentRecord(token, activeCol, id, parsed);
      await onDataUpdated();
      await loadWorkspace(token, user);
      notify(`Saved ${activeCol}/${id}.`);
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : 'Invalid JSON payload.');
    }
  };

  const handleDeleteContent = async (col: ContentCol, id: string) => {
    if (!token || !user) return;
    await deleteContentRecord(token, col, id);
    await onDataUpdated();
    await loadWorkspace(token, user);
    notify(`Deleted ${col}/${id}.`);
  };

  const handleUpdateCredentials = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !user) return;
    try {
      const res = await updateOwnCredentials(token, {
        currentPassword: credCurrentPw,
        newEmail: credNewEmail.trim() || undefined,
        newDisplayName: credNewName.trim() || undefined,
        newPassword: credNewPw || undefined,
      });
      setToken(res.token);
      setUser(res.user);
      setCredCurrentPw('');
      setCredNewPw('');
      await loadWorkspace(res.token, res.user);
      notify('Credentials updated securely.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update credentials.');
    }
  };

  const handleAddAdmin = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !user) return;
    try {
      await createAdminUser(token, {
        email: newAdminEmail.trim(),
        displayName: newAdminName.trim() || undefined,
        password: newAdminPw,
        role: newAdminRole,
      });
      setNewAdminEmail('');
      setNewAdminName('');
      setNewAdminPw('');
      await loadWorkspace(token, user);
      notify('New administrator added.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not add administrator.');
    }
  };

  const handleRemoveAdmin = async (id: string) => {
    if (!token || !user) return;
    try {
      await deleteAdminUser(token, id);
      await loadWorkspace(token, user);
      notify('Administrator removed.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not remove administrator.');
    }
  };

  const canEditVisuals = Boolean(user?.role === 'system_admin' || devTeam.isCurrentUserDevHead);

  // ---- UNAUTHENTICATED SCREEN (First-Claim Setup or Sign-In) ----
  if (!token || !user) {
    return (
      <div className="min-h-screen bg-[#091B15] text-[#F5F0E6] flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-md border border-[#F5F0E6]/15 bg-[#102B20]/70 p-8 md:p-10 space-y-7">
          <div className="flex items-center gap-3">
            <LogoMark className="w-7 h-7" strokeColor="#C5A46D" />
            <div>
              <h1 className="font-serif text-2xl leading-none">Flame Tree Stables</h1>
              <p className="text-[11px] tracking-[0.18em] uppercase text-[#C5A46D] mt-1">
                Private Workspace
              </p>
            </div>
          </div>

          {initialized === null ? (
            <p className="text-sm text-[#F5F0E6]/65">Checking access status…</p>
          ) : !initialized ? (
            <form onSubmit={handleClaim} className="space-y-4">
              <div className="space-y-1.5 border-b border-[#F5F0E6]/12 pb-4">
                <p className="font-serif text-xl text-[#F5F0E6]">Claim System Administrator</p>
                <p className="text-xs text-[#F5F0E6]/65 leading-relaxed">
                  First-time setup is open. The first individual to register below permanently claims
                  the System Admin role and locks setup.
                </p>
              </div>
              {claimError && (
                <p className="text-xs text-[#e3b7a0] bg-[#72523B]/25 border border-[#72523B]/50 px-3 py-2">
                  {claimError}
                </p>
              )}
              <div>
                <label className="block text-[11px] tracking-[0.14em] uppercase text-[#C5A46D] mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full bg-[#091B15] border border-[#F5F0E6]/20 px-3.5 py-2.5 text-sm text-[#F5F0E6] focus:border-[#C5A46D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] tracking-[0.14em] uppercase text-[#C5A46D] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#091B15] border border-[#F5F0E6]/20 px-3.5 py-2.5 text-sm text-[#F5F0E6] focus:border-[#C5A46D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] tracking-[0.14em] uppercase text-[#C5A46D] mb-1">
                  Password (10+ chars, Aa1)
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#091B15] border border-[#F5F0E6]/20 px-3.5 py-2.5 text-sm text-[#F5F0E6] focus:border-[#C5A46D] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-3 bg-[#C5A46D] text-[#091B15] text-xs tracking-[0.14em] uppercase font-semibold hover:bg-[#d6b885] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {authBusy ? 'Claiming…' : 'Claim System Admin'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4" autoComplete="off">
              <div className="space-y-1 border-b border-[#F5F0E6]/12 pb-3">
                <p className="font-serif text-xl">Authorized Sign In</p>
                <p className="text-xs text-[#F5F0E6]/60">
                  Enter your assigned credentials to continue.
                </p>
              </div>
              <div>
                <label className="block text-[11px] tracking-[0.14em] uppercase text-[#C5A46D] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  autoComplete="off"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#091B15] border border-[#F5F0E6]/20 px-3.5 py-2.5 text-sm text-[#F5F0E6] focus:border-[#C5A46D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] tracking-[0.14em] uppercase text-[#C5A46D] mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  autoComplete="off"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#091B15] border border-[#F5F0E6]/20 px-3.5 py-2.5 text-sm text-[#F5F0E6] focus:border-[#C5A46D] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-3 bg-[#C5A46D] text-[#091B15] text-xs tracking-[0.14em] uppercase font-semibold hover:bg-[#d6b885] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {authBusy ? 'Verifying…' : 'Sign In'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // ---- AUTHENTICATED WORKSPACE ----
  const navItems: { id: TabId; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'bookings', label: `Bookings (${bookings.length})`, icon: Inbox },
    { id: 'messages', label: `Messages (${inquiries.length})`, icon: Mail },
    { id: 'content', label: 'Content CMS', icon: FileText },
    { id: 'dev-team', label: 'Development Team', icon: Code2 },
    { id: 'security', label: 'Admins & Security', icon: Shield },
  ];

  return (
    <div className="min-h-screen bg-[#091B15] text-[#F5F0E6] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-[#F5F0E6]/12 bg-[#0c2119] p-6 flex flex-col justify-between gap-8">
        <div className="space-y-8">
          <div className="flex items-center gap-2.5">
            <LogoMark className="w-6 h-6" strokeColor="#C5A46D" />
            <div>
              <p className="font-serif text-lg leading-none">Flame Tree</p>
              <p className="text-[10px] tracking-[0.18em] uppercase text-[#C5A46D] mt-1">
                {user.role === 'system_admin' ? 'System Admin' : user.role}
              </p>
            </div>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 text-xs tracking-[0.06em] whitespace-nowrap transition-colors cursor-pointer ${
                    tab === item.id
                      ? 'bg-[#C5A46D] text-[#091B15] font-semibold'
                      : 'text-[#F5F0E6]/75 hover:text-[#F5F0E6] hover:bg-[#F5F0E6]/6'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t border-[#F5F0E6]/12 pt-5">
          <div className="text-xs">
            <p className="font-medium text-[#F5F0E6] truncate">{user.displayName || user.email}</p>
            <p className="text-[#F5F0E6]/50 truncate">{user.email}</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onRedirectHome}
              className="flex-1 py-2 border border-[#F5F0E6]/20 text-[11px] uppercase tracking-[0.1em] hover:border-[#C5A46D] hover:text-[#C5A46D] cursor-pointer"
            >
              View Site
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-2 border border-[#F5F0E6]/20 text-[#F5F0E6]/80 hover:text-[#C5A46D] cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-10 max-w-6xl w-full mx-auto space-y-8">
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 bg-[#C5A46D] text-[#091B15] px-5 py-3 text-xs tracking-[0.08em] uppercase font-semibold shadow-xl flex items-center gap-2">
            <Check className="w-4 h-4" /> {toast}
          </div>
        )}

        {/* OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-8">
            <header className="border-b border-[#F5F0E6]/12 pb-5">
              <p className="text-[11px] tracking-[0.2em] uppercase text-[#C5A46D]">Overview</p>
              <h2 className="font-serif text-4xl mt-1">Command Console</h2>
            </header>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="border border-[#F5F0E6]/12 p-5 bg-[#102B20]/45">
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#C5A46D]">Bookings</p>
                <p className="font-serif text-4xl mt-2 tabular-nums">{bookings.length}</p>
              </div>
              <div className="border border-[#F5F0E6]/12 p-5 bg-[#102B20]/45">
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#C5A46D]">Messages</p>
                <p className="font-serif text-4xl mt-2 tabular-nums">{inquiries.length}</p>
              </div>
              <div className="border border-[#F5F0E6]/12 p-5 bg-[#102B20]/45">
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#C5A46D]">Dev Head</p>
                <p className="font-serif text-xl mt-3 truncate">
                  {devTeam.claimed ? devTeam.devHeadName || devTeam.devHeadEmail : 'Unclaimed'}
                </p>
              </div>
              <div className="border border-[#F5F0E6]/12 p-5 bg-[#102B20]/45">
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#C5A46D]">Audit Events</p>
                <p className="font-serif text-4xl mt-2 tabular-nums">{auditLogs.length}</p>
              </div>
            </div>
            <div className="border border-[#F5F0E6]/12 p-6 space-y-4">
              <h3 className="font-serif text-2xl">Recent Security & Activity Log</h3>
              <div className="divide-y divide-[#F5F0E6]/10 text-xs">
                {auditLogs.slice(0, 8).map((log) => (
                  <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span>
                      <strong className="text-[#C5A46D]">{log.actorEmail || 'system'}</strong> — {log.action}
                    </span>
                    <span className="font-mono text-[#F5F0E6]/45">{log.createdAt?.slice(0, 19).replace('T', ' ')}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* BOOKINGS */}
        {tab === 'bookings' && (
          <div className="space-y-6">
            <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#F5F0E6]/12 pb-5">
              <div>
                <p className="text-[11px] tracking-[0.2em] uppercase text-[#C5A46D]">Reservations</p>
                <h2 className="font-serif text-4xl mt-1">Booking Enquiries</h2>
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#C5A46D]/60 text-[#C5A46D] text-xs tracking-[0.12em] uppercase hover:bg-[#C5A46D] hover:text-[#091B15] cursor-pointer"
              >
                <Download className="w-4 h-4" /> Export CSV
              </button>
            </header>
            {bookings.length === 0 ? (
              <p className="text-sm text-[#F5F0E6]/60 py-10">No booking enquiries received yet.</p>
            ) : (
              <div className="space-y-4">
                {bookings.map((b) => (
                  <div key={b.id} className="border border-[#F5F0E6]/14 bg-[#102B20]/35 p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="font-mono text-xs text-[#C5A46D]">{b.reference}</span>
                        <h3 className="font-serif text-2xl">{b.fullName}</h3>
                        <p className="text-xs text-[#F5F0E6]/65">
                          {b.email} · {b.phone} · {b.activity} · {b.preferredDate} ({b.preferredTime}) · {b.participants} guest(s)
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          value={b.status}
                          onChange={(e) =>
                            void handleBookingUpdate(b.id, e.target.value as BookingStatus, b.internalNotes || '')
                          }
                          className="bg-[#091B15] border border-[#F5F0E6]/25 px-3 py-1.5 text-xs uppercase tracking-[0.06em]"
                        >
                          <option value="new">New</option>
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => void handleBookingDelete(b.id)}
                          className="p-2 text-[#F5F0E6]/50 hover:text-[#e3b7a0] cursor-pointer"
                          title="Delete booking"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    {b.notes && <p className="text-xs text-[#F5F0E6]/80">Guest note: {b.notes}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MESSAGES */}
        {tab === 'messages' && (
          <div className="space-y-6">
            <header className="border-b border-[#F5F0E6]/12 pb-5">
              <p className="text-[11px] tracking-[0.2em] uppercase text-[#C5A46D]">Inbox</p>
              <h2 className="font-serif text-4xl mt-1">Contact Messages</h2>
            </header>
            {inquiries.length === 0 ? (
              <p className="text-sm text-[#F5F0E6]/60 py-10">No messages received yet.</p>
            ) : (
              <div className="space-y-4">
                {inquiries.map((m) => (
                  <div key={m.id} className="border border-[#F5F0E6]/14 bg-[#102B20]/35 p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="font-mono text-xs text-[#C5A46D]">{m.reference}</span>
                        <h3 className="font-serif text-2xl">{m.subject}</h3>
                        <p className="text-xs text-[#F5F0E6]/65">
                          {m.fullName} · {m.email} {m.phone ? `· ${m.phone}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          value={m.status}
                          onChange={(e) =>
                            void handleInquiryStatus(m.id, e.target.value as InquiryRecord['status'])
                          }
                          className="bg-[#091B15] border border-[#F5F0E6]/25 px-3 py-1.5 text-xs uppercase"
                        >
                          <option value="new">New</option>
                          <option value="replied">Replied</option>
                          <option value="archived">Archived</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => void handleInquiryDelete(m.id)}
                          className="p-2 text-[#F5F0E6]/50 hover:text-[#e3b7a0] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-[#F5F0E6]/85 leading-relaxed">{m.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* CONTENT CMS */}
        {tab === 'content' && (
          <div className="space-y-6">
            <header className="border-b border-[#F5F0E6]/12 pb-5">
              <p className="text-[11px] tracking-[0.2em] uppercase text-[#C5A46D]">Content Studio</p>
              <h2 className="font-serif text-4xl mt-1">Manage Site Records</h2>
            </header>
            <div className="flex flex-wrap gap-1 border-b border-[#F5F0E6]/12 pb-4">
              {COLLECTION_OPTIONS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveCol(c.id)}
                  className={`px-3.5 py-2 text-xs uppercase tracking-[0.08em] cursor-pointer ${
                    activeCol === c.id ? 'bg-[#C5A46D] text-[#091B15] font-semibold' : 'text-[#F5F0E6]/70 hover:text-[#F5F0E6]'
                  }`}
                >
                  {c.label} ({contentMap[c.id].length})
                </button>
              ))}
            </div>

            <form onSubmit={handleSaveContent} className="border border-[#F5F0E6]/14 bg-[#102B20]/35 p-6 space-y-4">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="sm:w-64">
                  <label className="block text-[11px] uppercase tracking-[0.14em] text-[#C5A46D] mb-1">
                    Record ID
                  </label>
                  <input
                    value={editorId}
                    onChange={(e) => setEditorId(e.target.value)}
                    placeholder="e.g. horse-04"
                    className="w-full bg-[#091B15] border border-[#F5F0E6]/20 px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex-1 text-xs text-[#F5F0E6]/60 self-end pb-2">
                  Paste or edit valid JSON fields to create/update entries in <strong>{activeCol}</strong>. Overrides bundled site defaults live.
                </div>
              </div>
              <textarea
                rows={7}
                value={editorJson}
                onChange={(e) => setEditorJson(e.target.value)}
                placeholder='{"name":"Shadow","suitability":"intermediate","availability":"available","visible":true,"sortOrder":1}'
                className="w-full font-mono text-xs bg-[#091B15] border border-[#F5F0E6]/20 p-3 text-[#F5F0E6] focus:border-[#C5A46D] focus:outline-none"
              />
              {editorError && <p className="text-xs text-[#e3b7a0]">{editorError}</p>}
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#C5A46D] text-[#091B15] text-xs uppercase tracking-[0.12em] font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Save Record
              </button>
            </form>

            <div className="divide-y divide-[#F5F0E6]/10 border border-[#F5F0E6]/12">
              {contentMap[activeCol].length === 0 ? (
                <p className="p-5 text-xs text-[#F5F0E6]/55">
                  No custom override records yet — site displays curated defaults.
                </p>
              ) : (
                contentMap[activeCol].map((item) => {
                  const id = String(item.id || '');
                  return (
                    <div key={id} className="p-4 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-mono text-xs text-[#C5A46D]">{id}</p>
                        <p className="text-sm truncate">{String(item.name || item.title || item.author || id)}</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditorId(id);
                            setEditorJson(JSON.stringify(item, null, 2));
                          }}
                          className="px-3 py-1.5 border border-[#F5F0E6]/25 text-xs cursor-pointer hover:border-[#C5A46D]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteContent(activeCol, id)}
                          className="p-1.5 text-[#F5F0E6]/50 hover:text-[#e3b7a0] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* DEVELOPMENT TEAM (First-Claim Development Head + Live Visual Controls) */}
        {tab === 'dev-team' && (
          <div className="space-y-7">
            <header className="border-b border-[#F5F0E6]/12 pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-[11px] tracking-[0.2em] uppercase text-[#C5A46D]">Development Team</p>
                <h2 className="font-serif text-4xl mt-1">Visual & Experience Studio</h2>
              </div>
              <div className="text-xs text-[#F5F0E6]/75">
                {devTeam.claimed ? (
                  <span>
                    Development Head: <strong className="text-[#C5A46D]">{devTeam.devHeadName || devTeam.devHeadEmail}</strong>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleClaimDevHead()}
                    className="px-5 py-2.5 bg-[#C5A46D] text-[#091B15] text-xs uppercase tracking-[0.12em] font-semibold cursor-pointer hover:bg-[#d6b885]"
                  >
                    Claim Development Head
                  </button>
                )}
              </div>
            </header>

            {!devTeam.claimed && (
              <div className="border border-[#C5A46D]/45 bg-[#C5A46D]/10 p-5 text-sm text-[#F5F0E6]/90">
                The <strong>Development Head</strong> role is currently unclaimed. The first
                authenticated team member to claim it permanently leads visual and experience controls
                inside this section.
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Brand Palette */}
              <div className="border border-[#F5F0E6]/14 bg-[#102B20]/35 p-6 space-y-4">
                <div className="flex items-center gap-2 text-[#C5A46D]">
                  <Palette className="w-4 h-4" />
                  <h3 className="font-serif text-2xl text-[#F5F0E6]">Live Color Palette</h3>
                </div>
                <div className="grid grid-cols-2 gap-4 text-xs">
                  {(
                    [
                      ['forestColor', 'Forest Green'],
                      ['midnightColor', 'Midnight Green'],
                      ['ivoryColor', 'Warm Ivory'],
                      ['goldColor', 'Champagne Gold'],
                      ['earthColor', 'Earth Brown'],
                      ['charcoalColor', 'Charcoal Text'],
                    ] as [keyof ThemeConfig, string][]
                  ).map(([key, label]) => (
                    <label key={key} className="space-y-1 block">
                      <span className="text-[#F5F0E6]/70 uppercase tracking-[0.08em]">{label}</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          disabled={!canEditVisuals}
                          value={String(theme[key])}
                          onChange={(e) => setTheme((prev) => ({ ...prev, [key]: e.target.value }))}
                          className="w-9 h-9 bg-transparent border border-[#F5F0E6]/25 cursor-pointer"
                        />
                        <span className="font-mono">{String(theme[key])}</span>
                      </div>
                    </label>
                  ))}
                </div>

                <div className="pt-2 space-y-3 text-xs">
                  <label className="block space-y-1">
                    <span className="flex justify-between text-[#F5F0E6]/75">
                      <span>Hero Overlay Darkness</span>
                      <span className="font-mono">{Math.round(theme.heroOverlayOpacity * 100)}%</span>
                    </span>
                    <input
                      type="range"
                      min={0.3}
                      max={0.92}
                      step={0.02}
                      disabled={!canEditVisuals}
                      value={theme.heroOverlayOpacity}
                      onChange={(e) =>
                        setTheme((prev) => ({ ...prev, heroOverlayOpacity: Number(e.target.value) }))
                      }
                      className="w-full accent-[#C5A46D]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="flex justify-between text-[#F5F0E6]/75">
                      <span>Typography Scale</span>
                      <span className="font-mono">{theme.fontScale.toFixed(2)}×</span>
                    </span>
                    <input
                      type="range"
                      min={0.92}
                      max={1.12}
                      step={0.02}
                      disabled={!canEditVisuals}
                      value={theme.fontScale}
                      onChange={(e) => setTheme((prev) => ({ ...prev, fontScale: Number(e.target.value) }))}
                      className="w-full accent-[#C5A46D]"
                    />
                  </label>
                </div>
              </div>

              {/* Experience & Copy Controls */}
              <div className="border border-[#F5F0E6]/14 bg-[#102B20]/35 p-6 space-y-4">
                <h3 className="font-serif text-2xl">Interactive & Site Copy</h3>
                <div className="space-y-3 text-xs">
                  <label className="flex items-center justify-between py-2 border-b border-[#F5F0E6]/10 cursor-pointer">
                    <span>Running Horse Cursor (Desktop)</span>
                    <input
                      type="checkbox"
                      disabled={!canEditVisuals}
                      checked={theme.horseCursorEnabled}
                      onChange={(e) => setTheme((prev) => ({ ...prev, horseCursorEnabled: e.target.checked }))}
                      className="accent-[#C5A46D]"
                    />
                  </label>
                  <label className="flex items-center justify-between py-2 border-b border-[#F5F0E6]/10 cursor-pointer">
                    <span>Horse Neigh Sound on Tap</span>
                    <input
                      type="checkbox"
                      disabled={!canEditVisuals}
                      checked={theme.horseSoundEnabled}
                      onChange={(e) => setTheme((prev) => ({ ...prev, horseSoundEnabled: e.target.checked }))}
                      className="accent-[#C5A46D]"
                    />
                  </label>
                  <label className="flex items-center justify-between py-2 border-b border-[#F5F0E6]/10 cursor-pointer">
                    <span>Roaming Liquid Horse Follower</span>
                    <input
                      type="checkbox"
                      disabled={!canEditVisuals}
                      checked={theme.footerHorse3DEnabled}
                      onChange={(e) => setTheme((prev) => ({ ...prev, footerHorse3DEnabled: e.target.checked }))}
                      className="accent-[#C5A46D]"
                    />
                  </label>

                  <label className="block space-y-1 pt-2">
                    <span className="text-[#F5F0E6]/70 uppercase tracking-[0.08em]">Hero Headline</span>
                    <input
                      disabled={!canEditVisuals}
                      value={settings.heroHeadline}
                      onChange={(e) => setSettings((prev) => ({ ...prev, heroHeadline: e.target.value }))}
                      className="w-full bg-[#091B15] border border-[#F5F0E6]/20 px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[#F5F0E6]/70 uppercase tracking-[0.08em]">Hero Subheadline</span>
                    <textarea
                      rows={2}
                      disabled={!canEditVisuals}
                      value={settings.heroSubheadline}
                      onChange={(e) => setSettings((prev) => ({ ...prev, heroSubheadline: e.target.value }))}
                      className="w-full bg-[#091B15] border border-[#F5F0E6]/20 px-3 py-2 text-xs"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[#F5F0E6]/70 uppercase tracking-[0.08em]">Announcement Bar</span>
                    <input
                      disabled={!canEditVisuals}
                      value={settings.announcement}
                      onChange={(e) => setSettings((prev) => ({ ...prev, announcement: e.target.value }))}
                      placeholder="Leave empty to hide"
                      className="w-full bg-[#091B15] border border-[#F5F0E6]/20 px-3 py-2 text-xs"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[#F5F0E6]/70 uppercase tracking-[0.08em]">Google Maps Destination</span>
                    <input
                      disabled={!canEditVisuals}
                      value={theme.mapQuery}
                      onChange={(e) => setTheme((prev) => ({ ...prev, mapQuery: e.target.value }))}
                      className="w-full bg-[#091B15] border border-[#F5F0E6]/20 px-3 py-2 text-xs"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[#F5F0E6]/70 uppercase tracking-[0.08em]">Phone / WhatsApp</span>
                    <input
                      disabled={!canEditVisuals}
                      value={settings.phone}
                      onChange={(e) => setSettings((prev) => ({ ...prev, phone: e.target.value }))}
                      className="w-full bg-[#091B15] border border-[#F5F0E6]/20 px-3 py-2 text-xs"
                    />
                  </label>
                </div>
              </div>
            </div>

            {canEditVisuals && (
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void handleSaveTheme()}
                  className="px-7 py-3 bg-[#C5A46D] text-[#091B15] text-xs uppercase tracking-[0.14em] font-semibold hover:bg-[#d6b885] cursor-pointer"
                >
                  Publish Visual & Site Changes
                </button>
                <button
                  type="button"
                  onClick={() => setTheme(DEFAULT_THEME)}
                  className="px-6 py-3 border border-[#F5F0E6]/25 text-xs uppercase tracking-[0.12em] cursor-pointer hover:border-[#C5A46D]"
                >
                  Reset Palette Defaults
                </button>
              </div>
            )}
          </div>
        )}

        {/* ADMINS & SECURITY */}
        {tab === 'security' && (
          <div className="space-y-8">
            <header className="border-b border-[#F5F0E6]/12 pb-5">
              <p className="text-[11px] tracking-[0.2em] uppercase text-[#C5A46D]">Access Control</p>
              <h2 className="font-serif text-4xl mt-1">Admins & Security</h2>
            </header>

            {/* Change own credentials */}
            <form
              onSubmit={handleUpdateCredentials}
              className="border border-[#F5F0E6]/14 bg-[#102B20]/35 p-6 space-y-4 max-w-2xl"
            >
              <div className="flex items-center gap-2 text-[#C5A46D]">
                <KeyRound className="w-4 h-4" />
                <h3 className="font-serif text-2xl text-[#F5F0E6]">Change Your Credentials</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <label className="block space-y-1">
                  <span className="uppercase tracking-[0.1em] text-[#F5F0E6]/70">Current Password *</span>
                  <input
                    type="password"
                    required
                    value={credCurrentPw}
                    onChange={(e) => setCredCurrentPw(e.target.value)}
                    className="w-full bg-[#091B15] border border-[#F5F0E6]/20 px-3 py-2 text-sm"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="uppercase tracking-[0.1em] text-[#F5F0E6]/70">New Display Name</span>
                  <input
                    type="text"
                    value={credNewName}
                    onChange={(e) => setCredNewName(e.target.value)}
                    placeholder={user.displayName}
                    className="w-full bg-[#091B15] border border-[#F5F0E6]/20 px-3 py-2 text-sm"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="uppercase tracking-[0.1em] text-[#F5F0E6]/70">New Email (optional)</span>
                  <input
                    type="email"
                    value={credNewEmail}
                    onChange={(e) => setCredNewEmail(e.target.value)}
                    placeholder={user.email}
                    className="w-full bg-[#091B15] border border-[#F5F0E6]/20 px-3 py-2 text-sm"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="uppercase tracking-[0.1em] text-[#F5F0E6]/70">New Password (optional)</span>
                  <input
                    type="password"
                    value={credNewPw}
                    onChange={(e) => setCredNewPw(e.target.value)}
                    placeholder="10+ chars, Aa1"
                    className="w-full bg-[#091B15] border border-[#F5F0E6]/20 px-3 py-2 text-sm"
                  />
                </label>
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 bg-[#C5A46D] text-[#091B15] text-xs uppercase tracking-[0.12em] font-semibold cursor-pointer"
              >
                Update Credentials
              </button>
            </form>

            {/* System Admin only: Add & manage admins */}
            {user.role === 'system_admin' && (
              <div className="space-y-6">
                <form
                  onSubmit={handleAddAdmin}
                  className="border border-[#F5F0E6]/14 bg-[#102B20]/35 p-6 space-y-4 max-w-2xl"
                >
                  <div className="flex items-center gap-2 text-[#C5A46D]">
                    <Users className="w-4 h-4" />
                    <h3 className="font-serif text-2xl text-[#F5F0E6]">Assign New Administrator</h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <label className="block space-y-1">
                      <span className="uppercase tracking-[0.1em] text-[#F5F0E6]/70">Email Address *</span>
                      <input
                        type="email"
                        required
                        value={newAdminEmail}
                        onChange={(e) => setNewAdminEmail(e.target.value)}
                        className="w-full bg-[#091B15] border border-[#F5F0E6]/20 px-3 py-2 text-sm"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="uppercase tracking-[0.1em] text-[#F5F0E6]/70">Name</span>
                      <input
                        type="text"
                        value={newAdminName}
                        onChange={(e) => setNewAdminName(e.target.value)}
                        className="w-full bg-[#091B15] border border-[#F5F0E6]/20 px-3 py-2 text-sm"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="uppercase tracking-[0.1em] text-[#F5F0E6]/70">Assigned Password *</span>
                      <input
                        type="password"
                        required
                        value={newAdminPw}
                        onChange={(e) => setNewAdminPw(e.target.value)}
                        placeholder="10+ chars, Aa1"
                        className="w-full bg-[#091B15] border border-[#F5F0E6]/20 px-3 py-2 text-sm"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="uppercase tracking-[0.1em] text-[#F5F0E6]/70">Role</span>
                      <select
                        value={newAdminRole}
                        onChange={(e) => setNewAdminRole(e.target.value as 'admin' | 'editor')}
                        className="w-full bg-[#091B15] border border-[#F5F0E6]/20 px-3 py-2 text-sm"
                      >
                        <option value="admin">Admin</option>
                        <option value="editor">Editor</option>
                      </select>
                    </label>
                  </div>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-[#C5A46D] text-[#091B15] text-xs uppercase tracking-[0.12em] font-semibold cursor-pointer"
                  >
                    Create Admin Access
                  </button>
                </form>

                <div className="border border-[#F5F0E6]/12 divide-y divide-[#F5F0E6]/10 max-w-2xl">
                  {adminsList.map((a) => (
                    <div key={a.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                      <div>
                        <p className="font-medium text-sm text-[#F5F0E6]">
                          {a.displayName || a.email}
                          {a.isDevHead && (
                            <span className="ml-2 text-[10px] uppercase tracking-[0.12em] text-[#C5A46D]">
                              · Dev Head
                            </span>
                          )}
                        </p>
                        <p className="text-[#F5F0E6]/55">
                          {a.email} · {a.role}
                        </p>
                      </div>
                      {a.id !== user.id && (
                        <button
                          type="button"
                          onClick={() => void handleRemoveAdmin(a.id)}
                          className="p-2 text-[#F5F0E6]/50 hover:text-[#e3b7a0] cursor-pointer"
                          title="Remove administrator"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
