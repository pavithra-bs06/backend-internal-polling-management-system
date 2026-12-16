const jwt = require('jsonwebtoken');
const User = require('../models/User');
const RevokedToken = require('../models/RevokedToken');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// Authentication: verifies the JWT and attaches the user to req
const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required');
  }

  const token = header.split(' ')[1];
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    throw new ApiError(401, 'Invalid or expired token');
  }

  // Token was logged out
  if (await RevokedToken.exists({ jti: decoded.jti })) {
    throw new ApiError(401, 'Token has been revoked. Please log in again');
  }

  // Re-read the user so role/active changes take effect immediately
  const user = await User.findById(decoded.id);
  if (!user || !user.active) {
    throw new ApiError(401, 'User no longer exists or is deactivated');
  }

  req.user = user;
  req.token = decoded;
  next();
});

// Authorization: allows only the listed roles, e.g. authorize('ADMIN')
const authorize =
  (...roles) =>
  (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission to perform this action'));
    }
    next();
  };

module.exports = { protect, authorize };
