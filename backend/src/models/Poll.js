const mongoose = require('mongoose');

// Each option gets its own _id, used as the optionId when voting
const optionSchema = new mongoose.Schema({
  text: { type: String, required: true, trim: true },
});

const pollSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true },
    description: { type: String, trim: true, default: '' },
    options: {
      type: [optionSchema],
      validate: [(arr) => arr.length >= 2, 'A poll needs at least 2 options'],
    },
    status: { type: String, enum: ['ACTIVE', 'CLOSED'], default: 'ACTIVE' },
    startsAt: { type: Date, default: null },
    endsAt: { type: Date, default: null },
    createdBy: {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
      name: { type: String, required: true },
    },
    deleted: { type: Boolean, default: false },
    deletedAt: { type: Date },
  },
  { timestamps: true }
);

// A poll is open for voting when it is ACTIVE, not deleted and inside its time window
pollSchema.methods.isOpen = function (now = new Date()) {
  if (this.deleted || this.status !== 'ACTIVE') return false;
  if (this.startsAt && this.startsAt > now) return false;
  if (this.endsAt && this.endsAt <= now) return false;
  return true;
};

// Same rule as isOpen(), as a database filter (used when listing polls for users)
pollSchema.statics.openFilter = function (now = new Date()) {
  return {
    deleted: false,
    status: 'ACTIVE',
    $and: [
      { $or: [{ startsAt: null }, { startsAt: { $lte: now } }] },
      { $or: [{ endsAt: null }, { endsAt: { $gt: now } }] },
    ],
  };
};

module.exports = mongoose.model('Poll', pollSchema);
