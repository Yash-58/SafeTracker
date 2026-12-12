import React, { useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import QRCode from 'qrcode';
import {
  LayoutDashboard,
  Package,
  Users,
  Car,
  Briefcase,
  PawPrint,
  History,
  Settings,
  HelpCircle,
  Bell,
  ShieldCheck,
  CheckCircle2,
  Star,
  ArrowRight,
  Download,
  Printer,
  Share2,
  Phone,
  MessageSquare,
  MapPin,
  Plus,
  LogOut,
  Heart,
  Menu,
  X,
  RefreshCw,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import HytagLogo from '../components/HytagLogo';
import StatusBadge from '../components/StatusBadge';
import LiveMap from '../components/LiveMap';
import QrCardModal from '../components/QrCardModal';

const SIDEBAR_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'items', label: 'My Items', icon: Package },
  { id: 'family', label: 'My Family', icon: Users },
  { id: 'vehicles', label: 'My Vehicles', icon: Car },
  { id: 'luggage', label: 'My Luggage', icon: Briefcase },
  { id: 'animals', label: 'My Animals', icon: PawPrint },
  { id: 'history', label: 'Scan History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'help', label: 'Help & Support', icon: HelpCircle },
];

const CATEGORIES = [
  { id: 'Family', label: 'Family', icon: Users, img: '/images/family-safety.jpg' },
  { id: 'Vehicle', label: 'Vehicle', icon: Car, img: '/images/vehicle-safety.jpg' },
  { id: 'Luggage', label: 'Luggage', icon: Briefcase, img: '/images/luggage-safety.jpg' },
  { id: 'Animals', label: 'Animals', icon: PawPrint, img: '/images/animal-safety.jpg' },
];

export default function GuardianDashboard() {
  const { user, token, loginSuccess, logout } = useAuth();
  const [activeNav, setActiveNav] = useState('dashboard');
  const [mobileMenu, setMobileMenu] = useState(false);

  const [profiles, setProfiles] = useState([]);
  const [reports, setReports] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('Family');
  const [selectedProfileId, setSelectedProfileId] = useState('');
  const [selectedReportId, setSelectedReportId] = useState('');
  const [tokenCache, setTokenCache] = useState({});
  const [activeQrUrl, setActiveQrUrl] = useState('');
  const [modalProfile, setModalProfile] = useState(null);
  const [toast, setToast] = useState('');

  // Clickable User Profile modal & edit state
  const [userProfileOpen, setUserProfileOpen] = useState(false);
  const [editName, setEditName] = useState(user?.name || '');
  const [editEmail, setEditEmail] = useState(user?.email || '');
  const [editPhone, setEditPhone] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');

  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newTag, setNewTag] = useState('');
  const [newMedical, setNewMedical] = useState('');
  const [creating, setCreating] = useState(false);

  const socket = useMemo(() => {
    if (!token) return null;
    const defaultSocketUrl =
      window.location.hostname === 'localhost'
        ? 'http://localhost:5000'
        : 'https://safetracker-vzvp.onrender.com';
    const socketUrl = import.meta.env.VITE_SOCKET_URL || defaultSocketUrl;
    return io(socketUrl, { auth: { token }, transports: ['websocket', 'polling'] });
  }, [token]);

  const loadData = async () => {
    try {
      const [pRes, cRes] = await Promise.all([api.get('/profiles'), api.get('/cases')]);
      const list = pRes.data.profiles || [];
      setProfiles(list);
      setReports(cRes.data.reports || []);
      if (!selectedProfileId && list.length > 0) {
        setSelectedProfileId(list[0]._id);
      }
    } catch (err) {
      console.error('Dashboard load error:', err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const onAlert = (payload) => {
      setToast(payload.message || 'New QR scan alert received!');
      loadData();
    };
    socket.on('alert:location_report', onAlert);
    socket.on('case:missing_opened', onAlert);
    return () => socket.disconnect();
  }, [socket]);

  useEffect(() => {
    const raw = selectedProfileId ? tokenCache[selectedProfileId] : null;
    if (!raw) {
      setActiveQrUrl('');
      return;
    }
    const qrTarget = `${window.location.origin}/scan/${raw}`;
    QRCode.toDataURL(qrTarget, {
      width: 240,
      margin: 1,
      color: { dark: '#091809', light: '#ffffff' },
    })
      .then(setActiveQrUrl)
      .catch(() => {});
  }, [selectedProfileId, tokenCache]);

  const activeProfile =
    profiles.find((p) => p._id === selectedProfileId) ||
    profiles.find((p) => (p.category || 'Family') === selectedCategory) ||
    null;

  const categoryPhoto =
    CATEGORIES.find((c) => c.id === selectedCategory)?.img || '/images/family-safety.jpg';

  const displayItem = activeProfile
    ? {
        name: activeProfile.fullName,
        tag: activeProfile.relationOrTag,
        type: activeProfile.category || selectedCategory,
        detail: activeProfile.bloodGroupOrMedicalNotes || activeProfile.relationOrTag,
        img: activeProfile.photoUrl || categoryPhoto,
        createdAt: new Date(activeProfile.createdAt).toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
      }
    : null;

  const handleGenerateQr = async () => {
    if (!activeProfile) {
      setShowAddForm(true);
      setToast(`Enter details below to create a ${selectedCategory} profile and generate its QR code.`);
      return;
    }
    try {
      const res = await api.post(`/profiles/${activeProfile._id}/regenerate-qr`);
      setTokenCache((prev) => ({ ...prev, [activeProfile._id]: res.data.rawToken }));
      setToast(`Fresh QR generated for ${activeProfile.fullName} (v${res.data.profile.qrVersion}).`);
      loadData();
    } catch (err) {
      setToast(err.response?.data?.error || 'Could not generate QR.');
    }
  };

  const handleReportStatus = async (reportId, status) => {
    try {
      await api.patch(`/reports/${reportId}/status`, { status });
      setToast(`Location alert marked as ${status}.`);
      loadData();
    } catch (err) {
      setToast(err.response?.data?.error || 'Could not update alert status.');
    }
  };

  const handleOpenAlertTracker = (report) => {
    if (report?._id) setSelectedReportId(report._id);
    setActiveNav('history');
  };

  const handleCreateCustomItem = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const res = await api.post('/profiles', {
        category: selectedCategory,
        fullName: newName.trim(),
        relationOrTag: newTag.trim() || selectedCategory,
        bloodGroupOrMedicalNotes: newMedical.trim(),
        shareMedicalNotes: Boolean(newMedical.trim()),
        photoUrl: categoryPhoto,
      });
      const created = res.data.profile;
      setTokenCache((prev) => ({ ...prev, [created._id]: res.data.rawToken }));
      setSelectedProfileId(created._id);
      setNewName('');
      setNewTag('');
      setNewMedical('');
      setShowAddForm(false);
      setToast(`Added ${created.fullName} and generated QR!`);
      loadData();
    } catch (err) {
      setToast(err.response?.data?.error || 'Failed to add item.');
    } finally {
      setCreating(false);
    }
  };

  const handleDownloadQr = () => {
    if (!activeQrUrl) return;
    const link = document.createElement('a');
    link.href = activeQrUrl;
    link.download = `HYTAG-${displayItem.name.replace(/\s+/g, '_')}.png`;
    link.click();
  };

  const handleShareQr = async () => {
    const raw = selectedProfileId ? tokenCache[selectedProfileId] : null;
    const url = raw ? `${window.location.origin}/scan/${raw}` : window.location.href;
    if (navigator.share) {
      navigator.share({ title: `HYTAG QR — ${displayItem.name}`, url }).catch(() => {});
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(url);
      setToast('QR scan link copied to clipboard!');
    }
  };

  const firstName = (user?.name || 'Yash').split(' ')[0];
  const initial = firstName.charAt(0).toUpperCase();

  const categoryFilterMap = {
    family: 'Family',
    vehicles: 'Vehicle',
    luggage: 'Luggage',
    animals: 'Animals',
  };

  const filteredProfiles = categoryFilterMap[activeNav]
    ? profiles.filter((p) => (p.category || 'Family') === categoryFilterMap[activeNav])
    : profiles;

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#EEFCEE] text-[#091809]">
      {/* Left Dark Forest Green Sidebar */}
      <aside className="no-print md:w-60 bg-gradient-to-b from-[#061408] via-[#091F0C] to-[#040E05] text-white flex flex-col justify-between shrink-0">
        <div>
          <div className="px-5 py-4 flex items-center justify-between border-b border-white/10">
            <HytagLogo darkText={false} size="sm" />
            <button
              onClick={() => setMobileMenu((v) => !v)}
              className="md:hidden p-1.5 rounded-lg hover:bg-white/10"
            >
              {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          <nav className={`p-3 space-y-1 ${mobileMenu ? 'block' : 'hidden md:block'}`}>
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveNav(item.id);
                    if (categoryFilterMap[item.id]) {
                      setSelectedCategory(categoryFilterMap[item.id]);
                    }
                    setMobileMenu(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? 'bg-gradient-to-r from-[#28C728] to-[#169C16] text-white font-semibold shadow-md shadow-green-950/60'
                      : 'text-[#C8ECC8] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Safe Today Card with Temple Artwork */}
        <div className="hidden md:block p-4 space-y-3">
          <div className="relative rounded-2xl overflow-hidden border border-[#28C728]/30 p-4 text-center space-y-2 bg-[#071A09]">
            <img
              src="/images/sidebar-temple.jpg"
              alt="Haridwar Kumbh"
              className="absolute inset-0 w-full h-full object-cover opacity-40"
            />
            <div className="relative z-10 space-y-2 py-2">
              <div className="w-9 h-9 rounded-full bg-[#19A819]/30 border border-[#4ADE4A]/60 flex items-center justify-center mx-auto">
                <ShieldCheck className="w-5 h-5 text-[#4ADE4A]" />
              </div>
              <p className="text-xs font-semibold text-white leading-snug">
                Safe Today...
                <br />
                Secure Tomorrow
              </p>
            </div>
          </div>

          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#BEEFBE] hover:bg-white/10 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Welcome Header */}
        <header className="no-print px-5 sm:px-7 py-3.5 flex items-center justify-between gap-4 bg-white/85 backdrop-blur-xs border-b border-[#D5F5D5]">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[#091809] flex items-center gap-1.5">
              <span>👋</span> Welcome back, {firstName}!
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Keep your loved ones and belongings safe.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveNav('history')}
              className="relative p-2 rounded-full bg-white border border-[#D5F5D5] hover:bg-[#EAFCEA] text-slate-700"
              title="Scan Alerts"
            >
              <Bell className="w-5 h-5" />
              {reports.filter((r) => r.status === 'ACTIVE').length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {reports.filter((r) => r.status === 'ACTIVE').length}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                setEditName(user?.name || '');
                setEditEmail(user?.email || '');
                setEditPhone(user?.phone || '');
                setProfileMsg('');
                setUserProfileOpen(true);
              }}
              className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-white border border-[#D5F5D5] hover:border-[#19A819] hover:bg-[#EAFCEA]/60 transition shadow-xs"
              title="Open User Profile"
            >
              <span className="w-8 h-8 rounded-full bg-gradient-to-br from-[#19A819] to-[#138A13] text-white font-bold text-sm flex items-center justify-center">
                {initial}
              </span>
              <span className="hidden sm:inline text-xs font-bold text-[#091809]">
                {firstName}
              </span>
            </button>
          </div>
        </header>

        {/* Body */}
        <main className="flex-1 p-4 sm:p-5 space-y-5 max-w-[1400px] w-full mx-auto">
          {/* Clickable Active Location Alert Banner */}
          {reports.filter((r) => r.status === 'ACTIVE').length > 0 && (
            <div
              onClick={() => handleOpenAlertTracker(reports.find((r) => r.status === 'ACTIVE'))}
              className="no-print cursor-pointer bg-red-50 hover:bg-red-100/80 border-2 border-red-400 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-sm transition"
            >
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-red-600 text-white flex items-center justify-center animate-pulse shrink-0">
                  <MapPin className="w-5 h-5" />
                </span>
                <div>
                  <p className="text-sm font-extrabold text-red-900">
                    Location Alert: {reports.find((r) => r.status === 'ACTIVE')?.personId?.fullName || 'Protected Person'} QR Scanned!
                  </p>
                  <p className="text-xs text-red-700">
                    Click here to track the exact location on the map and get directions to reach them.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-red-600 text-white text-xs font-bold">
                Track Location <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          )}

          {toast && (
            <div className="no-print bg-[#E3FAE3] border border-[#28C728] rounded-xl px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-[#138A13]">
              <span>{toast}</span>
              <button onClick={() => setToast('')} className="font-bold text-sm">×</button>
            </div>
          )}

          {/* DASHBOARD MAIN VIEW (Exact Image 2 Layout) */}
          {activeNav === 'dashboard' && (
            <>
              {/* Hero Banner + 2x2 Stats */}
              <div className="grid lg:grid-cols-12 gap-4">
                {/* Left Hero Banner with Family & Kumbh Background Image */}
                <div className="lg:col-span-8 rounded-2xl border border-[#D5F5D5] shadow-xs relative overflow-hidden min-h-[210px] flex items-center justify-between p-5 sm:p-6 bg-white">
                  <img
                    src="/images/hero-kumbh-family.jpg"
                    alt="Safe Haridwar Kumbh Family"
                    className="absolute inset-0 w-full h-full object-cover object-right"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-white via-white/95 to-white/10" />

                  <div className="space-y-2.5 z-10 max-w-sm">
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-[#091809] leading-tight">
                      Scan. Connect.
                      <br />
                      <span className="text-[#1EC41E]">Stay Safe.</span>
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-700 font-medium">
                      Smart QR-Based Safety & Recovery Platform for People, Vehicles, Luggage and Animals.
                    </p>
                    <div className="flex flex-wrap gap-2.5 pt-1">
                      <button
                        onClick={handleGenerateQr}
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-gradient-to-r from-[#19A819] to-[#138A13] text-white text-xs sm:text-sm font-semibold shadow-sm hover:opacity-95"
                      >
                        Generate Your QR
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setActiveNav('help')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/90 border border-slate-300 text-[#091809] text-xs sm:text-sm font-semibold hover:border-[#19A819]"
                      >
                        Learn More
                      </button>
                    </div>
                  </div>

                  {/* Right Kumbh Shield + Mini QR */}
                  <div className="hidden sm:flex items-center gap-3 z-10">
                    <div className="bg-white/90 backdrop-blur-xs border-2 border-[#4ADE4A] rounded-2xl px-3.5 py-2.5 text-center shadow-md">
                      <p className="text-[11px] font-bold text-[#138A13] leading-tight">
                        A Safer
                        <br />
                        Haridwar Kumbh
                        <br />
                        Together
                      </p>
                    </div>
                    {activeQrUrl && (
                      <div className="bg-white p-1.5 rounded-xl border-2 border-[#28C728] shadow-md">
                        <img src={activeQrUrl} alt="HYTAG QR" className="w-20 h-20" />
                      </div>
                    )}
                  </div>
                </div>

                {/* Right 2x2 Stat Cards */}
                <div className="lg:col-span-4 grid grid-cols-2 gap-3">
                  <div className="bg-white rounded-2xl border border-[#D5F5D5] p-4 shadow-xs text-center flex flex-col items-center justify-center">
                    <div className="w-8 h-8 rounded-full bg-[#EAFCEA] text-[#19A819] flex items-center justify-center mb-1">
                      <Users className="w-4 h-4" />
                    </div>
                    <p className="text-2xl font-extrabold text-[#091809]">{profiles.length}</p>
                    <p className="text-xs text-slate-500">Total QR Codes</p>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#D5F5D5] p-4 shadow-xs text-center flex flex-col items-center justify-center">
                    <div className="w-8 h-8 rounded-full bg-[#EAFCEA] text-[#19A819] flex items-center justify-center mb-1">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <p className="text-2xl font-extrabold text-[#091809]">{reports.length}</p>
                    <p className="text-xs text-slate-500">Total Scans</p>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#D5F5D5] p-4 shadow-xs text-center flex flex-col items-center justify-center">
                    <div className="w-8 h-8 rounded-full bg-[#EAFCEA] text-[#19A819] flex items-center justify-center mb-1">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <p className="text-2xl font-extrabold text-[#091809]">
                      {profiles.filter((p) => p.status === 'SAFE').length}
                    </p>
                    <p className="text-xs text-slate-500">Safe Items</p>
                  </div>

                  <div
                    onClick={() => setActiveNav('history')}
                    className="cursor-pointer bg-white rounded-2xl border border-[#D5F5D5] hover:border-[#19A819] p-4 shadow-xs text-center flex flex-col items-center justify-center transition"
                  >
                    <div className="w-8 h-8 rounded-full bg-[#EAFCEA] text-[#19A819] flex items-center justify-center mb-1">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <p className="text-2xl font-extrabold text-[#091809]">
                      {reports.filter((r) => r.status === 'ACTIVE').length}
                    </p>
                    <p className="text-xs text-slate-500">Active Alerts</p>
                  </div>
                </div>
              </div>

              {/* Our Safety Modules Row (5 Photo Cards) */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-base text-[#091809] border-l-4 border-[#19A819] pl-2.5">
                    Our Safety Modules
                  </h3>
                  <button
                    onClick={() => setActiveNav('items')}
                    className="text-xs font-semibold text-[#19A819] hover:underline inline-flex items-center gap-1"
                  >
                    View All <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  {[
                    { title: 'Family Safety', sub: 'Protect & locate your loved ones', icon: Users, img: '/images/family-safety.jpg', nav: 'family', cat: 'Family' },
                    { title: 'Vehicle Safety', sub: 'Identify & protect your vehicle', icon: Car, img: '/images/vehicle-safety.jpg', nav: 'vehicles', cat: 'Vehicle' },
                    { title: 'Luggage Safety', sub: 'Recover your lost bags', icon: Briefcase, img: '/images/luggage-safety.jpg', nav: 'luggage', cat: 'Luggage' },
                    { title: 'Animal Safety', sub: 'Find & protect your pets', icon: PawPrint, img: '/images/animal-safety.jpg', nav: 'animals', cat: 'Animals' },
                    { title: 'Kumbh Safety', sub: 'Stay secure in large crowds', icon: ShieldCheck, img: '/images/kumbh-safety.jpg', nav: 'history', cat: 'Family' },
                  ].map((m) => {
                    const Icon = m.icon;
                    return (
                      <div
                        key={m.title}
                        onClick={() => {
                          setSelectedCategory(m.cat);
                          setActiveNav(m.nav);
                        }}
                        className="cursor-pointer bg-white rounded-2xl border border-[#D5F5D5] overflow-hidden shadow-xs hover:border-[#28C728] hover:shadow-md transition flex flex-col justify-between"
                      >
                        <div className="relative h-24 w-full bg-[#EAFCEA]">
                          <img src={m.img} alt={m.title} className="w-full h-full object-cover" />
                          <span className="absolute -bottom-3 left-3 w-7 h-7 rounded-full bg-[#19A819] text-white border-2 border-white flex items-center justify-center shadow-xs">
                            <Icon className="w-3.5 h-3.5" />
                          </span>
                        </div>
                        <div className="p-3 pt-4 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <h4 className="font-bold text-xs text-[#091809] truncate">{m.title}</h4>
                            <p className="text-[11px] text-slate-500 truncate">{m.sub}</p>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Bottom 4-Panel Operational Grid */}
              <div className="grid lg:grid-cols-12 gap-4">
                {/* Panel 1: Generate QR Code */}
                <div className="lg:col-span-3 bg-white rounded-2xl border border-[#D5F5D5] p-4 shadow-xs flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-sm text-[#091809]">Generate QR Code</h4>
                        <p className="text-[11px] text-slate-500">Choose what you want to protect</p>
                      </div>
                      <button
                        onClick={() => setShowAddForm((v) => !v)}
                        className="p-1.5 rounded-lg bg-[#EAFCEA] text-[#19A819] hover:bg-[#D5F5D5]"
                        title="Add new item"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-2">
                      {CATEGORIES.map((cat) => {
                        const Icon = cat.icon;
                        const active = selectedCategory === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setSelectedCategory(cat.id)}
                            className={`relative rounded-xl p-2 flex flex-col items-center gap-1 border transition ${
                              active
                                ? 'border-[#19A819] bg-[#EAFCEA] text-[#138A13]'
                                : 'border-slate-200 bg-white text-slate-600 hover:border-[#8EE08E]'
                            }`}
                          >
                            {active && (
                              <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#19A819] text-white text-[10px] flex items-center justify-center font-bold">
                                ✓
                              </span>
                            )}
                            <Icon className="w-4 h-4" />
                            <span className="text-[10px] font-semibold">{cat.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {showAddForm ? (
                      <form onSubmit={handleCreateCustomItem} className="space-y-2 bg-[#F3FDF3] p-3 rounded-xl border border-[#D5F5D5]">
                        <input
                          type="text"
                          required
                          value={newName}
                          onChange={(e) => setNewName(e.target.value)}
                          placeholder={`Name (${selectedCategory})`}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                        />
                        <input
                          type="text"
                          value={newTag}
                          onChange={(e) => setNewTag(e.target.value)}
                          placeholder="Tag / Breed / Plate No."
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                        />
                        <input
                          type="text"
                          value={newMedical}
                          onChange={(e) => setNewMedical(e.target.value)}
                          placeholder="Medical / Note (optional)"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                        />
                        <button
                          type="submit"
                          disabled={creating}
                          className="w-full py-1.5 rounded-lg bg-[#19A819] text-white text-xs font-semibold"
                        >
                          {creating ? 'Saving...' : 'Save & Generate QR'}
                        </button>
                      </form>
                    ) : displayItem ? (
                      <div className="rounded-xl bg-[#EAFCEA]/80 border border-[#D5F5D5] p-3 flex items-center justify-between gap-2">
                        <div>
                          <p className="text-[11px] font-semibold text-[#19A819]">Your {selectedCategory}</p>
                          <p className="font-bold text-sm text-[#091809]">{displayItem.name}</p>
                          <p className="text-[11px] text-slate-500">{displayItem.tag}</p>
                        </div>
                        <img
                          src={displayItem.img}
                          alt={displayItem.name}
                          className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-xs shrink-0"
                        />
                      </div>
                    ) : (
                      <div className="rounded-xl bg-[#F3FDF3] border border-dashed border-[#8EE08E] p-3 text-center space-y-1.5">
                        <p className="text-xs font-semibold text-[#091809]">No {selectedCategory} added yet</p>
                        <p className="text-[11px] text-slate-500">Click + above or Generate QR Code to add your own item.</p>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={handleGenerateQr}
                    className="w-full py-2.5 rounded-full bg-gradient-to-r from-[#19A819] to-[#138A13] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm hover:opacity-95"
                  >
                    {activeProfile ? 'Regenerate QR Code' : `Add ${selectedCategory} & Generate QR`}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Panel 2: Your QR Code */}
                <div className="lg:col-span-3 bg-white rounded-2xl border border-[#D5F5D5] p-4 shadow-xs flex flex-col justify-between items-center text-center space-y-3">
                  <div className="w-full flex items-center justify-between">
                    <h4 className="font-bold text-sm text-[#091809]">Your QR Code</h4>
                    {activeQrUrl && (
                      <button
                        onClick={handleDownloadQr}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-slate-200 text-[11px] font-semibold text-slate-700 hover:border-[#19A819]"
                      >
                        <Download className="w-3 h-3" />
                        Download
                      </button>
                    )}
                  </div>

                  <div className="relative p-3 rounded-2xl border-2 border-[#28C728]/50 bg-white min-h-[160px] flex items-center justify-center">
                    {activeQrUrl ? (
                      <img src={activeQrUrl} alt="Your QR Code" className="w-36 h-36 mx-auto" />
                    ) : (
                      <p className="text-xs text-slate-500 px-3">
                        {activeProfile
                          ? 'Click "Regenerate QR Code" to render a fresh printable QR.'
                          : 'Add an item on the left to generate your unique HYTAG QR code.'}
                      </p>
                    )}
                  </div>

                  <p className="text-[11px] text-slate-500">
                    Attach this QR to your {selectedCategory.toLowerCase()}&apos;s tag
                  </p>

                  <div className="w-full grid grid-cols-2 gap-2">
                    <button
                      onClick={() => window.print()}
                      disabled={!activeQrUrl}
                      className="inline-flex items-center justify-center gap-1 py-2 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-[#EAFCEA] disabled:opacity-50"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Print Label
                    </button>
                    <button
                      onClick={handleShareQr}
                      disabled={!activeQrUrl}
                      className="inline-flex items-center justify-center gap-1 py-2 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-[#EAFCEA] disabled:opacity-50"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      Share QR
                    </button>
                  </div>
                </div>

                {/* Panel 3: Public Finder Preview Card */}
                <div className="lg:col-span-3 bg-gradient-to-b from-[#D9FAD9] to-white rounded-2xl border border-[#D5F5D5] p-4 shadow-xs flex flex-col justify-between space-y-3">
                  <div className="flex items-center justify-between">
                    <img
                      src={displayItem?.img || categoryPhoto}
                      alt={displayItem?.name || selectedCategory}
                      className="w-14 h-14 rounded-full object-cover border-2 border-[#28C728] shadow-xs"
                    />
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#BEEFBE] text-[11px] font-bold text-[#138A13]">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#19A819]" />
                      Verified QR
                    </span>
                  </div>

                  <div className="text-center space-y-0.5">
                    <h4 className="font-bold text-base text-[#091809]">
                      {displayItem ? `This is ${displayItem.name}` : 'Finder Page Preview'}
                    </h4>
                    <p className="text-[11px] text-slate-600">
                      {displayItem ? 'Registered on HYTAG' : 'Add an item to preview its live finder card'}
                    </p>
                    <p className="text-xs font-bold text-[#091809] pt-1">How would you like to help?</p>
                  </div>

                  <div className="space-y-2">
                    {selectedProfileId && tokenCache[selectedProfileId] ? (
                      <a
                        href={`/scan/${tokenCache[selectedProfileId]}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full bg-white border border-[#D5F5D5] rounded-xl px-3 py-2 flex items-center justify-between text-left hover:border-[#19A819] transition"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-full bg-[#19A819] text-white flex items-center justify-center">
                            <Phone className="w-3.5 h-3.5" />
                          </span>
                          <div>
                            <p className="text-xs font-bold text-[#091809]">Open Finder Page in Chrome</p>
                            <p className="text-[10px] text-slate-500">Call, WhatsApp &amp; Share Location</p>
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      </a>
                    ) : (
                      <button
                        onClick={handleGenerateQr}
                        className="w-full bg-white border border-[#D5F5D5] rounded-xl px-3 py-2 flex items-center justify-between text-left hover:border-[#19A819] transition"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-full bg-[#19A819] text-white flex items-center justify-center">
                            <Phone className="w-3.5 h-3.5" />
                          </span>
                          <div>
                            <p className="text-xs font-bold text-[#091809]">Call Parent / Guardian</p>
                            <p className="text-[10px] text-slate-500">Generate QR to test live link</p>
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                    )}

                    <button
                      onClick={() => setActiveNav('history')}
                      className="w-full bg-white border border-[#D5F5D5] rounded-xl px-3 py-2 flex items-center justify-between text-left hover:border-[#19A819] transition"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-full bg-[#EAFCEA] text-[#19A819] flex items-center justify-center">
                          <MapPin className="w-3.5 h-3.5" />
                        </span>
                        <div>
                          <p className="text-xs font-bold text-[#091809]">Track Location Alerts</p>
                          <p className="text-[10px] text-slate-500">View pins &amp; get directions</p>
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                  </div>

                  <p className="text-[11px] text-center text-slate-600 flex items-center justify-center gap-1">
                    Your help can make a difference <Heart className="w-3 h-3 text-red-500 fill-current" />
                  </p>
                </div>

                {/* Panel 4: Item Details + Scan History */}
                <div className="lg:col-span-3 space-y-3">
                  <div className="bg-white rounded-2xl border border-[#D5F5D5] p-4 shadow-xs space-y-3">
                    <h4 className="font-bold text-sm text-[#091809]">Item Details</h4>
                    {displayItem ? (
                      <>
                        <div className="flex items-center gap-3">
                          <img
                            src={displayItem.img}
                            alt={displayItem.name}
                            className="w-12 h-12 rounded-xl object-cover border border-[#D5F5D5]"
                          />
                          <div>
                            <p className="font-bold text-sm text-[#091809]">{displayItem.name}</p>
                            <p className="text-[11px] text-[#19A819] font-semibold">• {activeProfile?.status || 'Active'}</p>
                            <p className="text-[10px] text-slate-400">Added on: {displayItem.createdAt}</p>
                          </div>
                        </div>

                        <div className="text-xs space-y-1 text-slate-600 border-t border-slate-100 pt-2">
                          <div className="flex justify-between">
                            <span>Type</span>
                            <span className="font-semibold text-[#091809]">: {displayItem.type}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Tag / Detail</span>
                            <span className="font-semibold text-[#091809] truncate max-w-[130px]">: {displayItem.detail}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Owner</span>
                            <span className="font-semibold text-[#091809]">: {user?.name}</span>
                          </div>
                          {user?.phone && (
                            <div className="flex justify-between">
                              <span>Contact</span>
                              <span className="font-semibold text-[#091809]">: {user.phone}</span>
                            </div>
                          )}
                        </div>

                        <button
                          onClick={handleShareQr}
                          disabled={!activeQrUrl}
                          className="w-full py-1.5 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-[#EAFCEA] inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          Share QR
                        </button>
                      </>
                    ) : (
                      <p className="text-xs text-slate-500 py-4 text-center">
                        No items registered for your account yet.
                      </p>
                    )}
                  </div>

                  <div className="bg-white rounded-2xl border border-[#D5F5D5] p-4 shadow-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-xs text-[#091809]">Scan History</h4>
                      <button
                        onClick={() => setActiveNav('history')}
                        className="text-[11px] font-semibold text-[#19A819] hover:underline"
                      >
                        See All →
                      </button>
                    </div>
                    {reports[0] ? (
                      <div
                        onClick={() => handleOpenAlertTracker(reports[0])}
                        className="cursor-pointer rounded-xl bg-[#EAFCEA]/80 hover:bg-[#D5F5D5]/70 border border-[#D5F5D5] p-2.5 flex items-center justify-between gap-2 transition"
                      >
                        <div>
                          <p className="text-[11px] font-bold text-[#091809]">
                            {reports[0].personId?.fullName || 'Alert'}: {reports[0].landmarkFallback || 'GPS Shared'}
                          </p>
                          <p className="text-[10px] text-slate-500">
                            {new Date(reports[0].createdAt).toLocaleString()}
                          </p>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-[#19A819] text-white text-[10px] font-semibold shrink-0">
                          Track →
                        </span>
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-500 py-2 text-center">
                        No scan alerts yet.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* CATEGORY / MY ITEMS VIEW */}
          {['items', 'family', 'vehicles', 'luggage', 'animals'].includes(activeNav) && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-[#091809] capitalize">
                    {activeNav === 'items' ? 'All Protected Items' : `My ${activeNav}`}
                  </h2>
                  <p className="text-xs text-slate-600">Manage QR tags, regenerate lost cards, and toggle safety status.</p>
                </div>
                <button
                  onClick={() => setShowAddForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#19A819] text-white text-xs font-semibold"
                >
                  <Plus className="w-4 h-4" />
                  Add New
                </button>
              </div>

              {showAddForm && (
                <form onSubmit={handleCreateCustomItem} className="bg-white rounded-2xl border border-[#D5F5D5] p-5 grid sm:grid-cols-4 gap-3">
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Full Name / Item Title"
                    className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                  <input
                    type="text"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    placeholder="Tag / Breed / Plate No."
                    className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={creating}
                    className="px-4 py-2 rounded-xl bg-[#19A819] text-white text-sm font-semibold"
                  >
                    {creating ? 'Creating...' : 'Create & Issue QR'}
                  </button>
                </form>
              )}

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredProfiles.map((p) => (
                  <div
                    key={p._id}
                    onClick={() => { setSelectedProfileId(p._id); setModalProfile(p); }}
                    className="cursor-pointer bg-white rounded-2xl border border-[#D5F5D5] hover:border-[#28C728] hover:shadow-md transition p-5 shadow-xs space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-[11px] font-bold text-[#19A819] uppercase">{p.category || 'Family'}</span>
                        <h3 className="font-bold text-base text-[#091809]">{p.fullName}</h3>
                        <p className="text-xs text-slate-500">{p.relationOrTag} • v{p.qrVersion}</p>
                      </div>
                      <StatusBadge status={p.status} />
                    </div>
                    <div className="flex gap-2 pt-2 border-t border-slate-100" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => { setSelectedProfileId(p._id); setModalProfile(p); }}
                        className="px-3 py-1.5 rounded-full bg-[#EAFCEA] text-[#138A13] text-xs font-semibold"
                      >
                        View QR
                      </button>
                      <button
                        onClick={async () => {
                          const res = await api.post(`/profiles/${p._id}/regenerate-qr`);
                          setTokenCache((prev) => ({ ...prev, [p._id]: res.data.rawToken }));
                          loadData();
                          setModalProfile(res.data.profile);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-slate-200 text-xs font-semibold"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Regenerate
                      </button>
                    </div>
                  </div>
                ))}
                {filteredProfiles.length === 0 && (
                  <p className="text-sm text-slate-500 col-span-full py-6 text-center bg-white rounded-2xl border border-[#D5F5D5]">
                    No items in this category yet. Click &ldquo;Add New&rdquo; above to create one.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* SCAN HISTORY & LIVE LOCATION TRACKER VIEW */}
          {activeNav === 'history' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-[#091809]">Location Alerts & Live Tracker</h2>
                  <p className="text-xs text-slate-600">
                    Click any location alert below to zoom the map to that exact spot and open turn-by-turn directions.
                  </p>
                </div>
                <button
                  onClick={loadData}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#D5F5D5] text-xs font-semibold text-[#138A13]"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Refresh
                </button>
              </div>

              <LiveMap
                reports={reports}
                selectedReportId={selectedReportId || reports[0]?._id}
                heightClass="h-80"
              />

              <div className="bg-white rounded-2xl border border-[#D5F5D5] p-5 space-y-3">
                <h3 className="font-bold text-sm text-[#091809]">Clickable Location Alerts</h3>
                {reports.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    No location alerts yet. When someone scans a QR and shares their location, it will appear here immediately.
                  </p>
                ) : (
                  reports.map((rep) => {
                    const isFocused = String(selectedReportId || reports[0]?._id) === String(rep._id);
                    const hasCoords =
                      rep.coordinates &&
                      typeof rep.coordinates.lat === 'number' &&
                      typeof rep.coordinates.lng === 'number';
                    const directionsUrl = hasCoords
                      ? `https://www.google.com/maps/dir/?api=1&destination=${rep.coordinates.lat},${rep.coordinates.lng}`
                      : null;

                    return (
                      <div
                        key={rep._id}
                        onClick={() => setSelectedReportId(rep._id)}
                        className={`cursor-pointer rounded-2xl p-4 border transition flex flex-wrap items-center justify-between gap-3 text-xs ${
                          isFocused
                            ? 'border-[#19A819] bg-[#EAFCEA]/60 shadow-xs'
                            : 'border-[#D5F5D5] bg-white hover:border-[#8EE08E]'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <p className="font-bold text-sm text-[#091809]">
                              {rep.personId?.fullName || 'Protected Person'}
                            </p>
                            <StatusBadge status={rep.status} />
                          </div>
                          <p className="text-slate-600">
                            {hasCoords
                              ? `GPS: ${rep.coordinates.lat.toFixed(5)}, ${rep.coordinates.lng.toFixed(5)}${
                                  rep.accuracyMeters ? ` (±${rep.accuracyMeters}m)` : ''
                                }`
                              : 'Landmark Report'}
                            {rep.landmarkFallback ? ` • Landmark: ${rep.landmarkFallback}` : ''}
                            {' • '}
                            {new Date(rep.createdAt).toLocaleString()}
                          </p>
                          {rep.finderNote && (
                            <p className="text-slate-700 font-medium">Note: {rep.finderNote}</p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2" onClick={(e) => e.stopPropagation()}>
                          {directionsUrl && (
                            <a
                              href={directionsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#19A819] to-[#138A13] text-white font-bold hover:opacity-95 shadow-xs"
                            >
                              <MapPin className="w-3.5 h-3.5" />
                              Reach This Point (Directions)
                            </a>
                          )}
                          {rep.status === 'ACTIVE' && (
                            <>
                              <button
                                onClick={() => handleReportStatus(rep._id, 'RESOLVED')}
                                className="px-3 py-1.5 rounded-full bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
                              >
                                Mark Reunited
                              </button>
                              <button
                                onClick={() => handleReportStatus(rep._id, 'FALSE_ALERT')}
                                className="px-3 py-1.5 rounded-full bg-slate-200 text-slate-700 font-semibold hover:bg-slate-300"
                              >
                                False Alert
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* SETTINGS / HELP */}
          {['settings', 'help'].includes(activeNav) && (
            <div className="bg-white rounded-2xl border border-[#D5F5D5] p-6 max-w-2xl space-y-4">
              <h2 className="text-xl font-bold text-[#091809]">
                {activeNav === 'settings' ? 'Account & Profile Settings' : 'HYTAG Help & Emergency Support'}
              </h2>
              <p className="text-sm text-slate-600">
                Signed in as <strong>{user?.name}</strong> ({user?.email || user?.phone}) • Role: <strong>{user?.role}</strong>.
                HYTAG stores only SHA-256 hashes of your QR tokens and automatically expires finder location drops after 4 hours.
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => {
                    setEditName(user?.name || '');
                    setEditEmail(user?.email || '');
                    setEditPhone(user?.phone || '');
                    setProfileMsg('');
                    setUserProfileOpen(true);
                  }}
                  className="px-4 py-2 rounded-full bg-[#19A819] text-white text-xs font-bold hover:opacity-95"
                >
                  Edit User Profile
                </button>
                <a
                  href="tel:112"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-600 text-white text-xs font-bold"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Emergency Helpline: 112
                </a>
              </div>
            </div>
          )}
        </main>

        {/* Bottom Dark Green Footer Bar */}
        <footer className="no-print bg-gradient-to-r from-[#061A08] via-[#0E3812] to-[#19A819] text-white px-6 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-extrabold tracking-tight">
              HY<span className="text-[#4ADE4A]">TAG</span>
            </span>
            <span className="text-[#D5F5D5]">| Scan. Connect. Stay Safe.</span>
          </div>
          <div className="hidden sm:flex items-center gap-5 text-[#E3FAE3]">
            <span>✓ Trusted Platform</span>
            <span>⚡ Instant Alerts</span>
            <span>🌐 Works Everywhere</span>
          </div>
          <div className="font-semibold">
            💚 One QR. Multiple Safety Solutions.
          </div>
        </footer>
      </div>

      {modalProfile && (
        <QrCardModal
          profile={modalProfile}
          rawToken={tokenCache[modalProfile._id]}
          onClose={() => setModalProfile(null)}
        />
      )}

      {/* Clickable User Profile Modal */}
      {userProfileOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-[#BEEFBE]">
            <div className="flex items-center justify-between px-6 py-4 bg-[#061408] text-white">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#28C728] to-[#19A819] flex items-center justify-center font-extrabold text-base">
                  {initial}
                </div>
                <div>
                  <h3 className="font-bold text-sm leading-tight">{user?.name}</h3>
                  <span className="text-[11px] text-[#4ADE4A] font-semibold">{user?.role}</span>
                </div>
              </div>
              <button
                onClick={() => setUserProfileOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingProfile(true);
                setProfileMsg('');
                try {
                  const res = await api.patch('/auth/me', {
                    name: editName,
                    email: editEmail,
                    phone: editPhone,
                  });
                  loginSuccess(token, res.data.user);
                  setProfileMsg('Profile updated successfully!');
                } catch (err) {
                  setProfileMsg(err.response?.data?.error || 'Could not update profile.');
                } finally {
                  setSavingProfile(false);
                }
              }}
              className="p-6 space-y-3.5"
            >
              {profileMsg && (
                <div className="p-2.5 rounded-xl bg-[#EAFCEA] border border-[#28C728] text-xs font-semibold text-[#138A13]">
                  {profileMsg}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#19A819]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Email</label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#19A819]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#19A819]"
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-red-200 text-red-600 text-xs font-bold hover:bg-red-50"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-5 py-2 rounded-full bg-gradient-to-r from-[#19A819] to-[#138A13] text-white text-xs font-bold hover:opacity-95 disabled:opacity-60"
                >
                  {savingProfile ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
