const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getJwtSecret } = require('../middleware/auth');

function signToken(user) {
  return jwt.sign({ sub: String(user._id), role: user.role, name: user.name }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

function sanitizeUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email || null,
    phone: user.phone || null,
    role: user.role,
    createdAt: user.createdAt,
  };
}

async function register(req, res) {
  try {
    const { name, email, phone, password, role } = req.body;
    if (!name || !password || (!email && !phone)) {
      return res.status(400).json({ error: 'Name, password, and either email or phone are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }
    const existingFilters = [];
    if (email) existingFilters.push({ email: String(email).trim().toLowerCase() });
    if (phone) existingFilters.push({ phone: String(phone).trim() });
    const existing = await User.findOne({ $or: existingFilters });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email or phone already exists.' });
    }
    const passwordHash = await bcrypt.hash(String(password), 10);
    const safeRole = ['GUARDIAN', 'EVENT_ADMIN', 'STAFF'].includes(role) ? role : 'GUARDIAN';
    const user = await User.create({
      name: String(name).trim(),
      ...(email ? { email: String(email).trim().toLowerCase() } : {}),
      ...(phone ? { phone: String(phone).trim() } : {}),
      passwordHash,
      role: safeRole,
    });
    return res.status(201).json({ token: signToken(user), user: sanitizeUser(user) });
  } catch (err) {
    console.error('[Auth:register]', err);
    return res.status(500).json({ error: 'Registration failed.' });
  }
}

async function login(req, res) {
  try {
    const { identifier, email, phone, password } = req.body;
    const lookup = String(identifier || email || phone || '').trim();
    if (!lookup || !password) {
      return res.status(400).json({ error: 'Email/phone and password are required.' });
    }
    const user = await User.findOne({
      $or: [{ email: lookup.toLowerCase() }, { phone: lookup }],
    });
    if (!user) return res.status(401).json({ error: 'Invalid credentials.' });
    const valid = await bcrypt.compare(String(password), user.passwordHash);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials.' });
    return res.json({ token: signToken(user), user: sanitizeUser(user) });
  } catch (err) {
    console.error('[Auth:login]', err);
    return res.status(500).json({ error: 'Login failed.' });
  }
}

async function me(req, res) {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) return res.status(404).json({ error: 'User not found.' });
    return res.json({ user: sanitizeUser(user) });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load profile.' });
  }
}

async function updateMe(req, res) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const { name, email, phone } = req.body;
    if (name !== undefined && String(name).trim()) {
      user.name = String(name).trim();
    }
    if (email !== undefined) {
      user.email = email ? String(email).trim().toLowerCase() : undefined;
    }
    if (phone !== undefined) {
      user.phone = phone ? String(phone).trim() : undefined;
    }

    await user.save();
    return res.json({ user: sanitizeUser(user) });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'That email or phone is already in use.' });
    }
    return res.status(500).json({ error: 'Failed to update profile.' });
  }
}

module.exports = { register, login, me, updateMe };
