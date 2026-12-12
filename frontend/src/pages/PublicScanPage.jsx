import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  PhoneCall,
  MapPin,
  HeartPulse,
  CheckCircle2,
  AlertTriangle,
  Navigation,
  MessageCircle,
  UserCheck,
  Heart,
} from 'lucide-react';
import api from '../api/client';
import HytagLogo from '../components/HytagLogo';
import StatusBadge from '../components/StatusBadge';

function formatWhatsAppNumber(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  // If 10-digit Indian number, prepend 91
  return digits.length === 10 ? `91${digits}` : digits;
}

export default function PublicScanPage() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [landmark, setLandmark] = useState('');
  const [finderNote, setFinderNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [gpsStatus, setGpsStatus] = useState('');
  const [sharedCoords, setSharedCoords] = useState(null);
  const [submittedInfo, setSubmittedInfo] = useState(null);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .get(`/scan/${token}`)
      .then((res) => {
        setData(res.data);
        // If geolocation permission is already granted, automatically share the finder's location to the parent
        if (navigator.permissions && navigator.geolocation && !String(token).startsWith('demo-')) {
          navigator.permissions
            .query({ name: 'geolocation' })
            .then((perm) => {
              if (perm.state === 'granted') {
                navigator.geolocation.getCurrentPosition(
                  (pos) => {
                    const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
                    setSharedCoords(coords);
                    sendReport({
                      coordinates: coords,
                      accuracyMeters: Math.round(pos.coords.accuracy || 0),
                      landmarkFallback: '',
                      finderNote: 'Auto-shared upon QR scan',
                    });
                  },
                  () => {},
                  { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
                );
              }
            })
            .catch(() => {});
        }
      })
      .catch((err) =>
        setError(err.response?.data?.error || 'This HYTAG QR code is invalid or has been revoked.')
      )
      .finally(() => setLoading(false));
  }, [token]);

  const sendReport = async (payload) => {
    setSubmitting(true);
    setSubmitError('');
    try {
      if (String(token).startsWith('demo-')) {
        setSubmittedInfo({
          message: 'Demo location alert recorded! On a live QR, the parent/guardian is notified instantly.',
        });
        return;
      }
      const res = await api.post('/reports', { rawToken: token, ...payload });
      setSubmittedInfo(res.data);
    } catch (err) {
      setSubmitError(err.response?.data?.error || 'Could not send location report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleShareGpsLocation = () => {
    setSubmitError('');
    if (!navigator.geolocation) {
      setGpsStatus('GPS is not supported on this browser. Please select a landmark below.');
      return;
    }
    setGpsStatus('Requesting one-time location permission...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setSharedCoords(coords);
        setGpsStatus('Location captured! Sending alert to parent/guardian...');
        sendReport({
          coordinates: coords,
          accuracyMeters: Math.round(pos.coords.accuracy || 0),
          landmarkFallback: landmark || '',
          finderNote,
        });
      },
      () => {
        setGpsStatus('Location permission denied or unavailable. Please choose a nearby landmark below.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleLandmarkSubmit = (e) => {
    e.preventDefault();
    if (!landmark) {
      setSubmitError('Please select a nearby landmark before sending.');
      return;
    }
    sendReport({ landmarkFallback: landmark, finderNote });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#EEFCEE] flex flex-col items-center justify-center p-4 gap-3">
        <div className="w-10 h-10 border-4 border-[#19A819] border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-semibold text-[#138A13]">Opening HYTAG Finder Page...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#EEFCEE] flex items-center justify-center p-4">
        <div className="bg-white border border-red-200 rounded-2xl shadow-md p-6 max-w-md w-full text-center space-y-4">
          <AlertTriangle className="w-12 h-12 text-red-600 mx-auto" />
          <h1 className="text-xl font-bold text-[#091809]">QR Code Unavailable</h1>
          <p className="text-sm text-slate-600">{error}</p>
          <a
            href="tel:112"
            className="w-full py-3 rounded-full bg-red-600 text-white font-bold text-sm inline-flex items-center justify-center gap-2"
          >
            <PhoneCall className="w-4 h-4" /> Call Emergency Helpline (112)
          </a>
          <Link to="/" className="block text-xs text-[#19A819] font-semibold hover:underline">
            Go to HYTAG Home
          </Link>
        </div>
      </div>
    );
  }

  const { person, event, emergencyHelpline } = data;
  const childOrItemName = person.fullName || person.firstName;
  const parentName = person.parentName || 'Parent / Guardian';
  const parentPhone = person.parentPhone || '';
  const waNumber = formatWhatsAppNumber(parentPhone);
  const landmarks = event?.landmarks || [
    'Main Gate',
    'Help Desk',
    'Police Booth',
    'Food Court',
    'Exit Gate',
  ];

  const mapsLink = sharedCoords
    ? `https://maps.google.com/?q=${sharedCoords.lat},${sharedCoords.lng}`
    : '';
  const waText = encodeURIComponent(
    `Hello ${parentName}, I scanned the HYTAG QR for ${childOrItemName}.${
      landmark ? ` Near: ${landmark}.` : ''
    }${mapsLink ? ` Location: ${mapsLink}` : ''} Please contact me.`
  );
  const whatsappUrl = waNumber
    ? `https://wa.me/${waNumber}?text=${waText}`
    : `https://wa.me/?text=${waText}`;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#D9FAD9]/70 via-[#F3FDF3] to-white pb-12">
      {/* Top Bar */}
      <header className="bg-[#061408] text-white px-4 py-3.5 shadow-sm">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <HytagLogo darkText={false} size="sm" />
          <a
            href={`tel:${emergencyHelpline || '112'}`}
            className="inline-flex items-center gap-1.5 bg-red-600 hover:bg-red-700 px-3.5 py-1.5 rounded-full text-xs font-bold shadow-xs"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            Emergency {emergencyHelpline || '112'}
          </a>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 pt-5 space-y-4">
        {/* Child / Person Identity Card */}
        <div className="bg-gradient-to-b from-[#EAFCEA] to-white border border-[#BEEFBE] rounded-3xl shadow-md p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              {person.photoUrl ? (
                <img
                  src={person.photoUrl}
                  alt={childOrItemName}
                  className="w-16 h-16 rounded-full object-cover border-2 border-[#28C728] shadow-xs"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-white border-2 border-[#28C728] flex items-center justify-center text-2xl font-extrabold text-[#19A819]">
                  {childOrItemName.charAt(0)}
                </div>
              )}
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#19A819]">
                  {person.category || 'Family'} • {person.relationOrTag}
                </p>
                <h1 className="text-2xl font-extrabold text-[#091809] leading-tight">
                  {childOrItemName}
                </h1>
                {person.age !== null && (
                  <p className="text-xs font-medium text-slate-600">Age: {person.age} years</p>
                )}
              </div>
            </div>

            <div className="flex flex-col items-end gap-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#BEEFBE] text-[11px] font-bold text-[#138A13]">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#19A819]" />
                Verified QR
              </span>
              <StatusBadge status={person.status} />
            </div>
          </div>

          <div className="bg-white/90 border border-[#D5F5D5] rounded-2xl px-4 py-2.5 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <UserCheck className="w-4 h-4 text-[#19A819]" />
              Parent / Guardian:
            </span>
            <strong className="text-[#091809]">{parentName}</strong>
          </div>

          {person.bloodGroupOrMedicalNotes && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-3.5 flex items-start gap-2.5">
              <HeartPulse className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div className="text-xs text-red-900">
                <strong className="block font-bold">Medical / Allergy Note</strong>
                <span>{person.bloodGroupOrMedicalNotes}</span>
              </div>
            </div>
          )}

          <div className="bg-white/80 border border-[#D5F5D5] rounded-2xl p-3.5 text-xs text-slate-700">
            <strong className="block text-[#091809] mb-0.5">Safe Handover Instructions:</strong>
            <p>{person.handoverInstructions}</p>
          </div>
        </div>

        {/* Direct Contact Actions: Call Parent & WhatsApp Messaging */}
        <div className="bg-white border border-[#D5F5D5] rounded-3xl shadow-md p-5 space-y-3">
          <h2 className="font-bold text-base text-[#091809]">
            Contact Parent / Guardian
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {parentPhone ? (
              <a
                href={`tel:${parentPhone}`}
                className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#19A819] to-[#138A13] hover:opacity-95 text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition"
              >
                <PhoneCall className="w-4 h-4" />
                Call Parent
              </a>
            ) : (
              <a
                href="tel:112"
                className="w-full py-3.5 px-4 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition"
              >
                <PhoneCall className="w-4 h-4" />
                Call Helpline (112)
              </a>
            )}

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 px-4 rounded-2xl bg-[#25D366] hover:bg-[#1EBE5D] text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp Parent
            </a>
          </div>

          {parentPhone && (
            <p className="text-[11px] text-center text-slate-500">
              Parent Contact: <strong className="text-[#091809]">{parentPhone}</strong>
            </p>
          )}
        </div>

        {/* Location Sharing Card */}
        {submittedInfo ? (
          <div className="bg-[#EAFCEA] border border-[#28C728] rounded-3xl p-6 text-center space-y-3 shadow-sm">
            <CheckCircle2 className="w-12 h-12 text-[#19A819] mx-auto" />
            <h3 className="text-lg font-bold text-[#091809]">Location Shared Successfully</h3>
            <p className="text-sm text-[#138A13]">{submittedInfo.message}</p>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#25D366] text-white text-xs font-bold hover:bg-[#1EBE5D]"
            >
              <MessageCircle className="w-4 h-4" />
              Also Send Location on WhatsApp
            </a>
          </div>
        ) : (
          <div className="bg-white border border-[#D5F5D5] rounded-3xl shadow-md p-5 space-y-4">
            <h2 className="font-bold text-[#091809] text-base">Share Your Location</h2>
            {submitError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {submitError}
              </div>
            )}

            <button
              type="button"
              disabled={submitting}
              onClick={handleShareGpsLocation}
              className="w-full py-3.5 px-4 rounded-full bg-gradient-to-r from-[#19A819] to-[#138A13] text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60"
            >
              <Navigation className="w-5 h-5" />
              {submitting ? 'Sharing Location...' : 'Share Live GPS Location'}
            </button>

            {gpsStatus && (
              <p className="text-xs text-[#138A13] bg-[#EAFCEA] border border-[#BEEFBE] rounded-xl p-2.5">
                {gpsStatus}
              </p>
            )}

            <form onSubmit={handleLandmarkSubmit} className="space-y-3 pt-2 border-t border-slate-100">
              <label className="block text-xs font-semibold text-slate-600">
                Or select nearest landmark (if GPS is off):
              </label>
              <select
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="">-- Select nearby landmark --</option>
                {landmarks.map((lm) => (
                  <option key={lm} value={lm}>
                    {lm}
                  </option>
                ))}
              </select>

              <textarea
                rows={2}
                value={finderNote}
                onChange={(e) => setFinderNote(e.target.value)}
                placeholder="Optional message for parent (e.g. Waiting near Main Gate)..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-full border border-[#19A819] text-[#138A13] font-semibold text-sm hover:bg-[#EAFCEA] inline-flex items-center justify-center gap-2"
              >
                <MapPin className="w-4 h-4" />
                Send Landmark Report
              </button>
            </form>
          </div>
        )}

        <p className="text-xs text-center text-slate-500 flex items-center justify-center gap-1 pt-2">
          Your help can make a difference <Heart className="w-3.5 h-3.5 text-red-500 fill-current" />
        </p>
      </main>
    </div>
  );
}
