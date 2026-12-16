require('dotenv').config();

const app = require('./src/app');
const connectDB = require('./src/config/db');
const User = require('./src/models/User');
const Poll = require('./src/models/Poll');
const Vote = require('./src/models/Vote');
const RevokedToken = require('./src/models/RevokedToken');

const PORT = process.env.PORT || 5000;

const start = async () => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not set. Check your .env file.');
  }

  await connectDB();

  // Make sure all indexes exist (unique email, unique vote per poll+user, TTL on revoked tokens)
  await Promise.all([User.init(), Poll.init(), Vote.init(), RevokedToken.init()]);

  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
};

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
