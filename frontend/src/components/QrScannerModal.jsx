import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { useNavigate } from 'react-router-dom';
import { Camera, X } from 'lucide-react';

export default function QrScannerModal({ onClose }) {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const scannerRef = useRef(null);

  useEffect(() => {
    const html5Qr = new Html5Qrcode('hytag-qr-reader');
    scannerRef.current = html5Qr;

    html5Qr
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          let token = decodedText.trim();
          const match = token.match(/\/scan\/([a-fA-F0-9]+)$/);
          if (match) token = match[1];
          html5Qr.stop().catch(() => {}).finally(() => {
            onClose();
            navigate(`/scan/${token}`);
          });
        },
        () => {}
      )
      .catch(() => setError('Camera permission denied or unavailable on this device.'));

    return () => {
      if (scannerRef.current) scannerRef.current.stop().catch(() => {});
    };
  }, [navigate, onClose]);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full overflow-hidden border border-emerald-100">
        <div className="flex items-center justify-between px-4 py-3 bg-[#0a1f13] text-white">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-[#22c55e]" />
            <span className="font-semibold text-sm">Scan HYTAG QR</span>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4">
          <div id="hytag-qr-reader" className="w-full rounded-xl overflow-hidden bg-slate-100" />
          {error && (
            <p className="mt-3 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg p-2.5">
              {error}
            </p>
          )}
          <p className="mt-3 text-xs text-slate-500 text-center">
            Point your camera at any HYTAG QR card, vehicle tag, luggage tag, or pet collar.
          </p>
        </div>
      </div>
    </div>
  );
}
