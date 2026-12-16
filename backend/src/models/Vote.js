const mongoose = require('mongoose');

const voteSchema = new mongoose.Schema({
  pollId: { type: mongoose.Schema.Types.ObjectId, ref: 'Poll', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  optionId: { type: mongoose.Schema.Types.ObjectId, required: true },
  votedAt: { type: Date, default: Date.now },
});

// CRITICAL BUSINESS RULE: one vote per user per poll.
// The database itself rejects a second vote (error code 11000), even for simultaneous requests.
voteSchema.index({ pollId: 1, userId: 1 }, { unique: true });
// Speeds up result counting
voteSchema.index({ pollId: 1, optionId: 1 });

module.exports = mongoose.model('Vote', voteSchema);
