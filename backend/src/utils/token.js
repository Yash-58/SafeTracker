const crypto = require('crypto');

function generateQrTokenPair() {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const qrTokenHash = hashQrToken(rawToken);
  return { rawToken, qrTokenHash };
}

function hashQrToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

module.exports = {
  generateQrTokenPair,
  hashQrToken,
};
