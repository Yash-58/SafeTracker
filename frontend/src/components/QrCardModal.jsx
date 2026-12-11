import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Printer, X, ShieldCheck } from 'lucide-react';

export default function QrCardModal({ profile, rawToken, onClose }) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const scanUrl = rawToken ? `${window.location.origin}/scan/${rawToken}` : '';

  useEffect(() => {
    if (!scanUrl) return;
    QRCode.toDataURL(scanUrl, {
      width: 300,
      margin: 2,
      color: { dark: '#0a1f13', light: '#ffffff' },
    })
      .then(setQrDataUrl)
      .catch((err) => console.error('QR generation failed:', err));
  }, [scanUrl]);

  if (!profile) return null;

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `HYTAG-${profile.fullName.replace(/\s+/g, '_')}-v${profile.qrVersion}.png`;
    link.click();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden border border-emerald-200">
        <div className="no-print flex items-center justify-between px-5 py-4 bg-[#0a1f13] text-white">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#22c55e]" />
            <h3 className="font-semibold text-base">HYTAG Verified QR Card</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="border-2 border-[#16a34a] rounded-2xl p-5 bg-gradient-to-b from-emerald-50/70 to-white text-center">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#16a34a] mb-3">
              <span>HYTAG • {profile.category || 'Family'}</span>
              <span>v{profile.qrVersion}</span>
            </div>
            <h4 className="text-xl font-bold text-slate-900">{profile.fullName}</h4>
            <p className="text-sm text-slate-600 mb-4">{profile.relationOrTag}</p>

            {rawToken && qrDataUrl ? (
              <div className="inline-block bg-white p-3 rounded-xl border border-emerald-200 shadow-xs mb-3">
                <img src={qrDataUrl} alt={profile.fullName} className="w-48 h-48 mx-auto" />
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-800 mb-3">
                For privacy, raw QR tokens are never stored on the server. Click <strong>Regenerate</strong> to issue a new QR.
              </div>
            )}

            <p className="text-xs font-medium text-slate-700">
              Scan • Connect • Stay Safe
            </p>
          </div>

          <div className="no-print mt-5 flex flex-wrap gap-2 justify-end">
            {rawToken && (
              <>
                <button
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#16a34a] text-white text-sm font-medium hover:bg-[#15803d]"
                >
                  <Download className="w-4 h-4" />
                  Download
                </button>
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-emerald-200 text-[#15803d] text-sm font-medium hover:bg-emerald-50"
                >
                  <Printer className="w-4 h-4" />
                  Print Label
                </button>
              </>
            )}
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-full bg-slate-100 text-slate-700 text-sm font-medium hover:bg-slate-200"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
