require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');

const { connectDB } = require('./config/db');
const { getJwtSecret } = require('./middleware/auth');
const { setSocketServer } = require('./services/notificationService');

const authRoutes = require('./routes/authRoutes');
const profileRoutes = require('./routes/profileRoutes');
const scanRoutes = require('./routes/scanRoutes');
const reportRoutes = require('./routes/reportRoutes');
const caseRoutes = require('./routes/caseRoutes');
const eventRoutes = require('./routes/eventRoutes');

const app = express();
const server = http.createServer(app);
const allowedOrigins = (
  process.env.CLIENT_URL || 'https://safe-tracker-ten.vercel.app,http://localhost:5173'
)
  .split(',')
  .map((url) => url.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const corsOriginCheck = (origin, callback) => {
  if (!origin) return callback(null, true);
  const normalized = origin.replace(/\/+$/, '');
  if (allowedOrigins.includes(normalized)) return callback(null, true);
  return callback(new Error(`CORS blocked for origin: ${origin}`));
};

const io = new Server(server, {
  cors: { origin: corsOriginCheck, methods: ['GET', 'POST', 'PATCH'], credentials: true },
});
setSocketServer(io);

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('Unauthorized'));
  try {
    const payload = jwt.verify(token, getJwtSecret());
    socket.user = { id: payload.sub, role: payload.role };
    return next();
  } catch {
    return next(new Error('Unauthorized'));
  }
});

io.on('connection', (socket) => {
  socket.join(`guardian:${socket.user.id}`);
  socket.on('join:event', (eventId) => {
    if (eventId) socket.join(`event:${String(eventId)}`);
  });
});

app.use(helmet());
app.use(cors({ origin: corsOriginCheck, credentials: true }));
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'HYTAG API' }));
app.use('/api/auth', authRoutes);
app.use('/api/profiles', profileRoutes);
app.use('/api/scan', scanRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/cases', caseRoutes);
app.use('/api/events', eventRoutes);

const PORT = Number(process.env.PORT) || 5000;
connectDB()
  .then(() => server.listen(PORT, () => console.log(`[HYTAG] Server running on port ${PORT}`)))
  .catch((err) => {
    console.error('[HYTAG] MongoDB connection failed:', err.message);
    process.exit(1);
  });
