const bcrypt = require('bcryptjs');
const User = require('../models/User');
const RevokedToken = require('../models/RevokedToken');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const generateToken = require('../utils/generateToken');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

// POST /api/auth/register  (public) - always creates a USER; admins are created with the seed script
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !name.trim()) throw new ApiError(400, 'Name is required');
  if (!email || !EMAIL_REGEX.test(email)) throw new ApiError(400, 'A valid email is required');
  if (!password || password.length < 6) throw new ApiError(400, 'Password must be at least 6 characters');

  const normalizedEmail = email.toLowerCase().trim();
  if (await User.exists({ email: normalizedEmail })) {
    throw new ApiError(409, 'Email is already registered');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email: normalizedEmail, passwordHash, role: 'USER' });

  res.status(201).json({ success: true, message: 'Registered successfully', user: publicUser(user) });
});

// POST /api/auth/login  (public)
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new ApiError(400, 'Email and password are required');

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');
  // Same message for unknown email and wrong password, so attackers cannot tell which one failed
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new ApiError(401, 'Invalid email or password');
  }
  if (!user.active) throw new ApiError(403, 'Account is deactivated');

  user.lastLoginAt = new Date();
  await user.save();

  res.json({ success: true, token: generateToken(user), user: publicUser(user) });
});

// GET /api/auth/me  (logged in)
const me = asyncHandler(async (req, res) => {
  res.json({ success: true, user: publicUser(req.user) });
});

// POST /api/auth/logout  (logged in) - revokes the current token
const logout = asyncHandler(async (req, res) => {
  await RevokedToken.updateOne(
    { jti: req.token.jti },
    {
      $setOnInsert: {
        jti: req.token.jti,
        userId: req.user._id,
        revokedAt: new Date(),
        expiresAt: new Date(req.token.exp * 1000),
      },
    },
    { upsert: true }
  );
  res.json({ success: true, message: 'Logged out successfully' });
});

module.exports = { register, login, me, logout };
