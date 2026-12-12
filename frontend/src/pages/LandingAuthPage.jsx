import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  ArrowRight,
  Play,
  ShieldCheck,
  Zap,
  Smartphone,
  Globe,
  Users,
  Car,
  Briefcase,
  PawPrint,
  X,
  Camera,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import HytagLogo from '../components/HytagLogo';
import QrScannerModal from '../components/QrScannerModal';
import DemoVideoModal from '../components/DemoVideoModal';

export default function LandingAuthPage() {
  const { user, loginSuccess } = useAuth();
  const navigate = useNavigate();

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('GUARDIAN');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [showDemoVideo, setShowDemoVideo] = useState(false);

  const openLogin = () => {
    if (user) {
      navigate('/dashboard');
      return;
    }
    setMode('login');
    setError('');
    setAuthModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await api.post('/auth/login', { identifier, password });
        loginSuccess(res.data.token, res.data.user);
        setAuthModalOpen(false);
        navigate('/dashboard');
      } else {
        await api.post('/auth/register', {
          name,
          email: email || undefined,
          phone: phone || undefined,
          password,
          role,
        });
        // Do NOT auto-login after registration; switch to login view
        setIdentifier(email || phone || '');
        setPassword('');
        setMode('login');
        setSuccessMsg('Registration successful! Please login with your credentials.');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Authentication failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError('');
    setSubmitting(true);
    const demoEmail = 'yash.chauhan@hytag.in';
    const demoPass = 'HytagSafe123!';
    try {
      const res = await api.post('/auth/login', { identifier: demoEmail, password: demoPass });
      loginSuccess(res.data.token, res.data.user);
      setAuthModalOpen(false);
      navigate('/dashboard');
    } catch {
      try {
        const regRes = await api.post('/auth/register', {
          name: 'Yash',
          email: demoEmail,
          phone: '+91 98765 43210',
          password: demoPass,
          role: 'GUARDIAN',
        });
        loginSuccess(regRes.data.token, regRes.data.user);
        setAuthModalOpen(false);
        navigate('/dashboard');
      } catch (err2) {
        setError(err2.response?.data?.error || 'Could not start demo session. Is the backend running?');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#F3FDF3] via-[#FAFFFA] to-[#D9FAD9]/70 text-[#091809] overflow-x-hidden">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-[#D5F5D5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <HytagLogo />

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#1F2E1F]">
            <a
              href="#home"
              className="px-5 py-1.5 rounded-full bg-gradient-to-r from-[#19A819] to-[#28C728] text-white font-semibold shadow-xs"
            >
              Home
            </a>
            <a href="#features" className="hover:text-[#19A819] transition">Features</a>
            <a href="#modules" className="hover:text-[#19A819] transition">About</a>
            <a href="#modules" className="hover:text-[#19A819] transition">Pricing</a>
            <button onClick={() => setShowScanner(true)} className="hover:text-[#19A819] transition">
              Help
            </button>
          </nav>

          <div className="flex items-center gap-3">
            <button
              onClick={openLogin}
              className="relative p-2 rounded-full hover:bg-[#EAFCEA] text-[#1F2E1F] transition"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                1
              </span>
            </button>

            <button
              onClick={openLogin}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-gradient-to-r from-[#19A819] to-[#138A13] hover:from-[#138A13] hover:to-[#0F6E0F] text-white text-sm font-semibold shadow-sm transition"
            >
              {user ? 'Dashboard' : 'Login'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="home" className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-8 w-full grid lg:grid-cols-12 gap-8 items-center">
        {/* Left Copy */}
        <div className="lg:col-span-6 space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E3FAE3] border border-[#BEEFBE] text-[#138A13] text-xs font-semibold">
            <ShieldCheck className="w-4 h-4 text-[#19A819]" />
            Scan. Connect. Stay Safe.
          </div>

          <div className="space-y-1">
            <h1 className="text-5xl sm:text-6xl font-black tracking-tight leading-none">
              <span className="text-[#091809]">HY</span>
              <span className="text-[#1EC41E]">TAG</span>
            </h1>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#091809] leading-tight">
              Smart QR-Based
              <br />
              Safety Platform
            </h2>
          </div>

          <p className="text-slate-600 text-base sm:text-lg max-w-md">
            Keep your loved ones and valuable belongings safe with a simple QR code.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={openLogin}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#19A819] to-[#138A13] hover:opacity-95 text-white font-semibold text-sm shadow-md transition"
            >
              Get Started
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => setShowDemoVideo(true)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white border border-slate-300 hover:border-[#19A819] text-[#091809] font-semibold text-sm shadow-xs transition"
            >
              <span className="w-5 h-5 rounded-full bg-[#091809] text-white flex items-center justify-center">
                <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
              </span>
              Watch Demo
            </button>
          </div>
        </div>

        {/* Right Lanyard QR Visual */}
        <div className="lg:col-span-6 relative flex items-center justify-center py-6">
          <div className="absolute w-72 h-72 sm:w-88 sm:h-88 rounded-full bg-gradient-to-tr from-[#28C728]/35 via-[#8EF08E]/25 to-transparent blur-2xl" />
          <div className="absolute w-64 h-64 sm:w-80 sm:h-80 rounded-full border-2 border-[#4ADE4A]/60 rotate-12" />
          <div className="absolute w-72 h-44 sm:w-96 sm:h-52 rounded-full border-2 border-[#28C728]/50 -rotate-12" />

          {/* Floating Category Badges */}
          <div className="absolute top-2 left-6 sm:left-14 bg-white rounded-2xl shadow-lg border border-[#D5F5D5] px-3.5 py-2.5 flex flex-col items-center gap-1 z-20">
            <Users className="w-6 h-6 text-[#19A819]" />
            <span className="text-xs font-bold text-[#091809]">Family</span>
          </div>

          <div className="absolute bottom-8 left-2 sm:left-8 bg-white rounded-2xl shadow-lg border border-[#D5F5D5] px-3.5 py-2.5 flex flex-col items-center gap-1 z-20">
            <Car className="w-6 h-6 text-[#19A819]" />
            <span className="text-xs font-bold text-[#091809]">Vehicles</span>
          </div>

          <div className="absolute top-6 right-4 sm:right-12 bg-white rounded-2xl shadow-lg border border-[#D5F5D5] px-3.5 py-2.5 flex flex-col items-center gap-1 z-20">
            <Briefcase className="w-6 h-6 text-[#19A819]" />
            <span className="text-xs font-bold text-[#091809]">Luggage</span>
          </div>

          <div className="absolute bottom-6 right-4 sm:right-10 bg-white rounded-2xl shadow-lg border border-[#D5F5D5] px-3.5 py-2.5 flex flex-col items-center gap-1 z-20">
            <PawPrint className="w-6 h-6 text-[#19A819]" />
            <span className="text-xs font-bold text-[#091809]">Animals</span>
          </div>

          {/* Lanyard & QR Tag Card */}
          <div className="relative z-10 flex flex-col items-center">
            <div className="w-8 h-12 bg-gradient-to-b from-[#138A13] to-[#28C728] rounded-t-md shadow-inner -mb-2" />
            <div className="w-6 h-4 bg-slate-300 rounded-md border border-slate-400 -mb-2 z-10" />
            <div className="bg-white rounded-3xl shadow-2xl border border-[#D5F5D5] p-5 w-52 sm:w-56 text-center rotate-3 hover:rotate-0 transition-transform duration-300">
              <div className="relative bg-white p-2 rounded-xl border border-slate-100">
                <svg viewBox="0 0 100 100" className="w-36 h-36 mx-auto text-[#091809]">
                  <rect x="6" y="6" width="26" height="26" rx="4" fill="none" stroke="currentColor" strokeWidth="5" />
                  <rect x="13" y="13" width="12" height="12" rx="2" fill="currentColor" />
                  <rect x="68" y="6" width="26" height="26" rx="4" fill="none" stroke="currentColor" strokeWidth="5" />
                  <rect x="75" y="13" width="12" height="12" rx="2" fill="currentColor" />
                  <rect x="6" y="68" width="26" height="26" rx="4" fill="none" stroke="currentColor" strokeWidth="5" />
                  <rect x="13" y="75" width="12" height="12" rx="2" fill="currentColor" />
                  <path
                    d="M40 8h8v8h-8zM52 12h8v12h-8zM40 24h10v8H40zM8 42h12v8H8zM24 44h10v10H24zM68 40h12v8H68zM84 42h10v12H84zM68 54h10v10H68zM42 68h8v10h-8zM54 72h12v8H54zM72 72h10v10H72zM84 82h10v10H84zM54 84h12v10H54z"
                    fill="currentColor"
                  />
                  <circle cx="50" cy="50" r="13" fill="#061408" stroke="#28C728" strokeWidth="2.5" />
                  <text x="50" y="54" textAnchor="middle" fill="#28C728" fontSize="10" fontWeight="900">
                    HY
                  </text>
                </svg>
              </div>
              <p className="mt-2 font-black text-base tracking-tight">
                <span className="text-[#091809]">HY</span>
                <span className="text-[#1EC41E]">TAG</span>
              </p>
              <p className="text-[11px] font-semibold text-slate-600">Scan • Connect • Stay Safe</p>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column Feature Strip */}
      <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 w-full my-2">
        <div className="bg-white/95 rounded-2xl shadow-md border border-[#D5F5D5] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E3FAE3]">
          <div className="p-5 flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#EAFCEA] text-[#19A819] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#091809]">Secure & Private</h3>
              <p className="text-xs text-slate-500">Your data, your control</p>
            </div>
          </div>

          <div className="p-5 flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#EAFCEA] text-[#19A819] flex items-center justify-center shrink-0">
              <Zap className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#091809]">Instant Alerts</h3>
              <p className="text-xs text-slate-500">Get notified in real-time</p>
            </div>
          </div>

          <div className="p-5 flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#EAFCEA] text-[#19A819] flex items-center justify-center shrink-0">
              <Smartphone className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#091809]">No App Required</h3>
              <p className="text-xs text-slate-500">Works via any QR scanner</p>
            </div>
          </div>

          <div className="p-5 flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#EAFCEA] text-[#19A819] flex items-center justify-center shrink-0">
              <Globe className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#091809]">Works Everywhere</h3>
              <p className="text-xs text-slate-500">At home, travel or in public</p>
            </div>
          </div>
        </div>
      </section>

      {/* Our Modules Section with Real Images */}
      <section id="modules" className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full flex-1">
        <div className="text-center mb-6">
          <div className="flex items-center justify-center gap-4">
            <span className="h-px w-16 sm:w-28 bg-[#8EE08E]" />
            <h2 className="text-2xl font-extrabold text-[#091809]">Our Modules</h2>
            <span className="h-px w-16 sm:w-28 bg-[#8EE08E]" />
          </div>
          <p className="text-sm text-slate-600 mt-1">One QR. Multiple Safety Solutions.</p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              title: 'Family Safety',
              desc: 'Keep your family close',
              img: '/images/family-safety.jpg',
            },
            {
              title: 'Vehicle Safety',
              desc: 'Protect your vehicle',
              img: '/images/vehicle-safety.jpg',
            },
            {
              title: 'Luggage Safety',
              desc: 'Recover your bags',
              img: '/images/luggage-safety.jpg',
            },
            {
              title: 'Animal Safety',
              desc: 'Find & protect your pets',
              img: '/images/animal-safety.jpg',
            },
          ].map((mod) => (
            <div
              key={mod.title}
              onClick={openLogin}
              className="cursor-pointer bg-white rounded-2xl border border-[#D5F5D5] p-3 shadow-sm hover:shadow-md hover:border-[#28C728] transition flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={mod.img}
                  alt={mod.title}
                  className="w-16 h-16 rounded-xl object-cover shrink-0 border border-[#E3FAE3]"
                />
                <div className="min-w-0">
                  <h3 className="font-bold text-sm text-[#091809] truncate">{mod.title}</h3>
                  <p className="text-xs text-slate-500 truncate">{mod.desc}</p>
                </div>
              </div>
              <span className="w-7 h-7 rounded-full bg-[#19A819] text-white flex items-center justify-center shrink-0">
                <ArrowRight className="w-4 h-4" />
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Dark Green Footer */}
      <footer className="bg-gradient-to-r from-[#061A08] via-[#0E3812] to-[#137A13] text-white py-4 px-4 mt-auto">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 text-sm font-medium">
          <ShieldCheck className="w-5 h-5 text-[#4ADE4A]" />
          <span>HYTAG — A Safer Tomorrow, Together</span>
        </div>
      </footer>

      {/* Login / Register Modal */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-[#D5F5D5]">
            <div className="flex items-center justify-between px-6 py-4 bg-[#061408] text-white">
              <HytagLogo darkText={false} size="sm" />
              <button
                onClick={() => setAuthModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex rounded-xl bg-[#EAFCEA] p-1">
                <button
                  type="button"
                  onClick={() => { setMode('login'); setError(''); setSuccessMsg(''); }}
                  className={`flex-1 py-2 text-sm font-semibold rounded-lg transition ${
                    mode === 'login' ? 'bg-[#19A819] text-white shadow-xs' : 'text-slate-700'
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('register'); setError(''); setSuccessMsg(''); }}
                  className={`flex-1 py-2 text-sm font-semibold rounded-lg transition ${
                    mode === 'register' ? 'bg-[#19A819] text-white shadow-xs' : 'text-slate-700'
                  }`}
                >
                  Register
                </button>
              </div>

              {successMsg && (
                <div className="p-3 rounded-xl bg-[#EAFCEA] border border-[#28C728] text-xs text-[#138A13] font-semibold">
                  {successMsg}
                </div>
              )}

              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3">
                {mode === 'register' && (
                  <>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full Name (e.g. Yash Chauhan)"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#19A819]"
                    />
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                    >
                      <option value="GUARDIAN">Family / Pet / Item Owner</option>
                      <option value="EVENT_ADMIN">Kumbh / Event Admin</option>
                      <option value="STAFF">Help-Desk Staff</option>
                    </select>
                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Email"
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
                      />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Phone (+91...)"
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
                      />
                    </div>
                  </>
                )}

                {mode === 'login' && (
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Email or Phone Number"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#19A819]"
                  />
                )}

                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#19A819]"
                />

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-full bg-gradient-to-r from-[#19A819] to-[#138A13] text-white font-semibold text-sm hover:opacity-95 disabled:opacity-60"
                >
                  {submitting ? 'Signing in...' : mode === 'login' ? 'Login to Dashboard' : 'Create Account & Open Dashboard'}
                </button>
              </form>

              <div className="pt-3 border-t border-slate-100 space-y-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleDemoLogin}
                  className="w-full py-2.5 rounded-full border border-[#19A819] bg-[#EAFCEA] text-[#138A13] text-xs font-bold hover:bg-[#D5F5D5] transition"
                >
                  Quick Demo Login (Yash) → Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => { setAuthModalOpen(false); setShowScanner(true); }}
                  className="w-full py-2 rounded-full text-slate-600 text-xs font-medium hover:bg-slate-100 inline-flex items-center justify-center gap-1.5"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Scan a QR Code Without Login
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showScanner && <QrScannerModal onClose={() => setShowScanner(false)} />}
      {showDemoVideo && (
        <DemoVideoModal
          onClose={() => setShowDemoVideo(false)}
          onGetStarted={openLogin}
        />
      )}
    </div>
  );
}
