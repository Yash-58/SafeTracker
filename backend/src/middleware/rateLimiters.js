const rateLimit = require('express-rate-limit');

const scanRateLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 45,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many QR scan requests. Please wait a few minutes.' },
});

const reportRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many location reports submitted. Please wait.' },
});

const recentReportTimestamps = new Map();
const COOLDOWN_MS = 60 * 1000;

function checkReportCooldown(ip, tokenHash) {
  const key = `${ip || 'unknown'}:${tokenHash}`;
  const now = Date.now();
  const last = recentReportTimestamps.get(key);
  if (last && now - last < COOLDOWN_MS) {
    return { allowed: false, retryAfterSeconds: Math.ceil((COOLDOWN_MS - (now - last)) / 1000) };
  }
  recentReportTimestamps.set(key, now);
  return { allowed: true, retryAfterSeconds: 0 };
}

module.exports = { scanRateLimiter, reportRateLimiter, checkReportCooldown };
