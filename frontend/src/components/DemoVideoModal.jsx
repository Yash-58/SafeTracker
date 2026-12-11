import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

const TOTAL_DURATION = 28; // seconds

const SCENES = [
  {
    start: 0,
    end: 7,
    title: '1. Create Your HYTAG Profile & QR',
    subtitle: 'Register Family, Children, Vehicles, Luggage, or Pets in seconds.',
    badge: 'STEP 1 • GENERATE QR',
    bullets: [
      'Generates a cryptographically random QR token',
      'Only SHA-256 hash is stored — total privacy',
      'Print ID card, lanyard, or pet collar tag',
    ],
  },
  {
    start: 7,
    end: 14,
    title: '2. Zero-Login QR Scan on Chrome',
    subtitle: 'Anyone who finds your loved one or item simply scans with any camera.',
    badge: 'STEP 2 • SCAN ON CHROME',
    bullets: [
      'No app install or login required for the finder',
      'Opens instantly in Chrome on any smartphone',
      'Shows Child / Item Name & Verified QR badge',
    ],
  },
  {
    start: 14,
    end: 21,
    title: '3. Call, WhatsApp & Share Location',
    subtitle: 'Finder connects safely with one tap — GPS or Landmark fallback.',
    badge: 'STEP 3 • INSTANT CONTACT',
    bullets: [
      'One-tap Call Parent or WhatsApp Parent',
      'Consent-based live GPS or Landmark (Main Gate, Help Desk)',
      '112 Emergency Helpline always one tap away',
    ],
  },
  {
    start: 21,
    end: 28,
    title: '4. Real-Time Alert & Safe Reunion',
    subtitle: 'Guardians & Event Help Desks see live alerts on the HYTAG Map.',
    badge: 'STEP 4 • REUNITE SAFELY',
    bullets: [
      'Instant Socket.IO alert on your HYTAG Dashboard',
      'Live OpenStreetMap pin with accuracy radius',
      'Location drops auto-expire after 4 hours',
    ],
  },
];

export default function DemoVideoModal({ onClose, onGetStarted }) {
  const canvasRef = useRef(null);
  const [playing, setPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const lastSpokenSceneRef = useRef(-1);

  const currentSceneIndex = Math.min(
    SCENES.length - 1,
    Math.floor((currentTime / TOTAL_DURATION) * SCENES.length)
  );
  const currentScene = SCENES[currentSceneIndex];

  // Optional Web Speech API narration
  useEffect(() => {
    if (!voiceEnabled || !playing) {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      return;
    }
    if (lastSpokenSceneRef.current !== currentSceneIndex && window.speechSynthesis) {
      lastSpokenSceneRef.current = currentSceneIndex;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(
        `${currentScene.title}. ${currentScene.subtitle}`
      );
      utter.rate = 1.02;
      window.speechSynthesis.speak(utter);
    }
  }, [currentSceneIndex, voiceEnabled, playing, currentScene]);

  useEffect(() => {
    return () => {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    };
  }, []);

  // Playback timer
  useEffect(() => {
    if (!playing) return;
    let rafId;
    let lastTs = performance.now();

    const tick = (now) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= TOTAL_DURATION) {
          setPlaying(false);
          return TOTAL_DURATION;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing]);

  // Draw animated video frames onto HTML5 Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#061408');
    bg.addColorStop(0.6, '#0b2610');
    bg.addColorStop(1, '#114418');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle animated pulse rings
    const pulse = (Math.sin(currentTime * 3) + 1) * 0.5;
    ctx.strokeStyle = `rgba(40, 199, 40, ${0.12 + pulse * 0.15})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w - 150, h / 2, 75 + pulse * 18, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(w - 150, h / 2, 110 + pulse * 12, 0, Math.PI * 2);
    ctx.stroke();

    // Top-left HYTAG badge
    ctx.fillStyle = 'rgba(25, 168, 25, 0.22)';
    ctx.strokeStyle = '#28C728';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(36, 28, 220, 32, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#4ADE4A';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(currentScene.badge, 52, 49);

    // Scene Title
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText(currentScene.title, 36, 102);

    // Subtitle
    ctx.fillStyle = '#C8ECC8';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(currentScene.subtitle, 36, 134);

    // Bullet points with staggered fade-in
    const sceneElapsed = currentTime - currentScene.start;
    currentScene.bullets.forEach((b, i) => {
      const alpha = Math.min(1, Math.max(0.15, (sceneElapsed - i * 0.6) * 1.4));
      const y = 185 + i * 44;

      ctx.fillStyle = `rgba(40, 199, 40, ${alpha})`;
      ctx.beginPath();
      ctx.arc(48, y - 5, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText('✓', 44, y - 1);

      ctx.fillStyle = `rgba(240, 253, 244, ${alpha})`;
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText(b, 68, y);
    });

    // Right-side animated phone/QR card illustration
    const cardX = w - 230;
    const cardY = 66;
    const cardW = 160;
    const cardH = 220;

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 20);
    ctx.fill();

    // Header inside phone mockup
    ctx.fillStyle = '#19A819';
    ctx.beginPath();
    ctx.roundRect(cardX + 14, cardY + 14, cardW - 28, 30, 10);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('HYTAG', cardX + 56, cardY + 33);

    if (currentSceneIndex === 0 || currentSceneIndex === 1) {
      // QR squares graphic
      ctx.fillStyle = '#091809';
      const qx = cardX + 40;
      const qy = cardY + 60;
      ctx.fillRect(qx, qy, 24, 24);
      ctx.fillRect(qx + 56, qy, 24, 24);
      ctx.fillRect(qx, qy + 56, 24, 24);
      ctx.fillStyle = '#19A819';
      ctx.fillRect(qx + 30, qy + 30, 20, 20);
      ctx.fillStyle = '#091809';
      ctx.fillRect(qx + 56, qy + 56, 24, 24);

      // Scanning laser line for Scene 2
      if (currentSceneIndex === 1) {
        const scanY = qy + ((Math.sin(currentTime * 4) + 1) * 0.5) * 80;
        ctx.strokeStyle = '#28C728';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(qx - 6, scanY);
        ctx.lineTo(qx + 86, scanY);
        ctx.stroke();
      }
    } else if (currentSceneIndex === 2) {
      // Finder Action Buttons
      ctx.fillStyle = '#EAFCEA';
      ctx.beginPath();
      ctx.roundRect(cardX + 14, cardY + 56, cardW - 28, 36, 10);
      ctx.fill();
      ctx.fillStyle = '#138A13';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText('📞 Call Parent', cardX + 34, cardY + 78);

      ctx.fillStyle = '#25D366';
      ctx.beginPath();
      ctx.roundRect(cardX + 14, cardY + 100, cardW - 28, 36, 10);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('💬 WhatsApp', cardX + 36, cardY + 122);

      ctx.fillStyle = '#19A819';
      ctx.beginPath();
      ctx.roundRect(cardX + 14, cardY + 144, cardW - 28, 36, 10);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('📍 Share Location', cardX + 24, cardY + 166);
    } else {
      // Map Pin Reunion
      ctx.fillStyle = '#EAFCEA';
      ctx.beginPath();
      ctx.roundRect(cardX + 14, cardY + 56, cardW - 28, 120, 12);
      ctx.fill();

      ctx.fillStyle = '#19A819';
      ctx.beginPath();
      ctx.arc(cardX + cardW / 2, cardY + 110, 14 + pulse * 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillText('✓', cardX + cardW / 2 - 5, cardY + 115);

      ctx.fillStyle = '#138A13';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText('Reunited Safely!', cardX + 36, cardY + 158);
    }

    ctx.fillStyle = '#475569';
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillText('Scan • Connect • Stay Safe', cardX + 20, cardY + 204);
  }, [currentTime, currentScene, currentSceneIndex]);

  const handleReplay = () => {
    lastSpokenSceneRef.current = -1;
    setCurrentTime(0);
    setPlaying(true);
  };

  const formatSec = (s) => `0:${String(Math.floor(s)).padStart(2, '0')}`;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full overflow-hidden border border-[#BEEFBE]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#061408] text-white">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#28C728]" />
            <span className="font-bold text-sm">How HYTAG Works — Product Walkthrough Video</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10"
            aria-label="Close video"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Video Viewport */}
        <div className="bg-[#061408] relative">
          <canvas
            ref={canvasRef}
            width={760}
            height={360}
            className="w-full h-auto block cursor-pointer"
            onClick={() => setPlaying((p) => !p)}
          />

          {/* Controls Bar */}
          <div className="bg-[#091F0C] px-4 py-3 flex flex-wrap items-center gap-3 text-white border-t border-white/10">
            <button
              onClick={() => {
                if (currentTime >= TOTAL_DURATION) handleReplay();
                else setPlaying((p) => !p);
              }}
              className="w-9 h-9 rounded-full bg-[#19A819] hover:bg-[#28C728] flex items-center justify-center shrink-0"
              aria-label={playing ? 'Pause' : 'Play'}
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>

            <button
              onClick={handleReplay}
              className="p-2 rounded-lg hover:bg-white/10 text-emerald-200"
              title="Replay"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <span className="text-xs font-mono text-emerald-200">
              {formatSec(currentTime)} / {formatSec(TOTAL_DURATION)}
            </span>

            <input
              type="range"
              min={0}
              max={TOTAL_DURATION}
              step={0.1}
              value={currentTime}
              onChange={(e) => {
                lastSpokenSceneRef.current = -1;
                setCurrentTime(Number(e.target.value));
              }}
              className="flex-1 accent-[#28C728] cursor-pointer"
            />

            <button
              onClick={() => setVoiceEnabled((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                voiceEnabled
                  ? 'bg-[#19A819] border-[#28C728] text-white'
                  : 'bg-white/10 border-white/20 text-emerald-100'
              }`}
            >
              {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              {voiceEnabled ? 'Voice On' : 'Voice Off'}
            </button>
          </div>
        </div>

        {/* Chapter Pills & CTA */}
        <div className="p-4 bg-[#F3FDF3] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {SCENES.map((sc, idx) => (
              <button
                key={sc.badge}
                onClick={() => {
                  lastSpokenSceneRef.current = -1;
                  setCurrentTime(sc.start + 0.05);
                  setPlaying(true);
                }}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold transition ${
                  currentSceneIndex === idx
                    ? 'bg-[#19A819] text-white'
                    : 'bg-white border border-[#D5F5D5] text-[#138A13] hover:bg-[#EAFCEA]'
                }`}
              >
                Step {idx + 1}
              </button>
            ))}
          </div>

          <button
            onClick={() => {
              onClose();
              onGetStarted();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#19A819] to-[#138A13] text-white text-xs font-bold shadow-xs hover:opacity-95"
          >
            Try HYTAG Now
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
