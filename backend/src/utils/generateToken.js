const jwt = require('jsonwebtoken');
const crypto = require('crypto');

// Every token gets a unique id (jti) so a single token can be revoked at logout
const generateToken = (user) =>
  jwt.sign({ id: user._id.toString(), role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
    jwtid: crypto.randomUUID(),
  });

module.exports = generateToken;
