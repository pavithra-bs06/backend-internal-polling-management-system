const mongoose = require('mongoose');
const Poll = require('../models/Poll');
const Vote = require('../models/Vote');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const assertValidId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid poll id');
};

const formatPoll = (poll, extra = {}) => ({
  id: poll._id,
  title: poll.title,
  description: poll.description,
  options: poll.options.map((o) => ({ optionId: o._id, text: o.text })),
  status: poll.status,
  isOpen: poll.isOpen(),
  startsAt: poll.startsAt,
  endsAt: poll.endsAt,
  createdBy: poll.createdBy,
  createdAt: poll.createdAt,
  ...extra,
});

// POST /api/polls  (ADMIN)
const createPoll = asyncHandler(async (req, res) => {
  const { title, description, options, startsAt, endsAt } = req.body;

  if (!title || !title.trim()) throw new ApiError(400, 'Title is required');
  if (!Array.isArray(options)) throw new ApiError(400, 'Options must be an array of text values');

  const cleaned = options.map((o) => (typeof o === 'string' ? o.trim() : '')).filter(Boolean);
  if (cleaned.length < 2) throw new ApiError(400, 'A poll needs at least 2 options');
  if (new Set(cleaned.map((o) => o.toLowerCase())).size !== cleaned.length) {
    throw new ApiError(400, 'Options must be unique');
  }

  const start = startsAt ? new Date(startsAt) : null;
  const end = endsAt ? new Date(endsAt) : null;
  if ((start && isNaN(start)) || (end && isNaN(end))) throw new ApiError(400, 'Invalid date value');
  if (end && end <= new Date()) throw new ApiError(400, 'endsAt must be in the future');
  if (start && end && end <= start) throw new ApiError(400, 'endsAt must be after startsAt');

  const poll = await Poll.create({
    title,
    description,
    options: cleaned.map((text) => ({ text })),
    startsAt: start,
    endsAt: end,
    createdBy: { userId: req.user._id, name: req.user.name },
  });

  res.status(201).json({ success: true, poll: formatPoll(poll) });
});

// GET /api/polls
// USER: only open polls, each with a hasVoted flag.  ADMIN: every poll that is not deleted.
const listPolls = asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === 'ADMIN';
  const filter = isAdmin ? { deleted: false } : Poll.openFilter();

  const polls = await Poll.find(filter).sort({ createdAt: -1 });

  let votedIds = new Set();
  if (!isAdmin) {
    const votes = await Vote.find({ userId: req.user._id, pollId: { $in: polls.map((p) => p._id) } });
    votedIds = new Set(votes.map((v) => v.pollId.toString()));
  }

  res.json({
    success: true,
    count: polls.length,
    polls: polls.map((p) => formatPoll(p, isAdmin ? {} : { hasVoted: votedIds.has(p._id.toString()) })),
  });
});

// GET /api/polls/:id
const getPoll = asyncHandler(async (req, res) => {
  assertValidId(req.params.id);
  const poll = await Poll.findOne({ _id: req.params.id, deleted: false });
  if (!poll) throw new ApiError(404, 'Poll not found');

  const isAdmin = req.user.role === 'ADMIN';
  if (!isAdmin && !poll.isOpen()) throw new ApiError(404, 'Poll not found');

  let extra = {};
  if (!isAdmin) {
    extra = { hasVoted: !!(await Vote.exists({ pollId: poll._id, userId: req.user._id })) };
  }
  res.json({ success: true, poll: formatPoll(poll, extra) });
});

// PATCH /api/polls/:id/close  (ADMIN)
const closePoll = asyncHandler(async (req, res) => {
  assertValidId(req.params.id);
  const poll = await Poll.findOne({ _id: req.params.id, deleted: false });
  if (!poll) throw new ApiError(404, 'Poll not found');
  if (poll.status === 'CLOSED') throw new ApiError(400, 'Poll is already closed');

  poll.status = 'CLOSED';
  await poll.save();
  res.json({ success: true, message: 'Poll closed', poll: formatPoll(poll) });
});

// DELETE /api/polls/:id  (ADMIN) - soft delete, votes are kept
const deletePoll = asyncHandler(async (req, res) => {
  assertValidId(req.params.id);
  const poll = await Poll.findOne({ _id: req.params.id, deleted: false });
  if (!poll) throw new ApiError(404, 'Poll not found');

  poll.deleted = true;
  poll.deletedAt = new Date();
  await poll.save();
  res.json({ success: true, message: 'Poll deleted' });
});

// GET /api/polls/:id/results  (ADMIN) - calculated from the votes collection on every request
const getResults = asyncHandler(async (req, res) => {
  assertValidId(req.params.id);
  const poll = await Poll.findOne({ _id: req.params.id, deleted: false });
  if (!poll) throw new ApiError(404, 'Poll not found');

  const counts = await Vote.aggregate([
    { $match: { pollId: poll._id } },
    { $group: { _id: '$optionId', votes: { $sum: 1 } } },
  ]);
  const countByOption = new Map(counts.map((c) => [c._id.toString(), c.votes]));

  const totalVotes = counts.reduce((sum, c) => sum + c.votes, 0);
  // Built from poll.options so options with 0 votes still appear
  const results = poll.options.map((o) => {
    const votes = countByOption.get(o._id.toString()) || 0;
    return {
      optionId: o._id,
      text: o.text,
      votes,
      percentage: totalVotes ? Math.round((votes / totalVotes) * 10000) / 100 : 0,
    };
  });

  res.json({
    success: true,
    poll: { id: poll._id, title: poll.title, status: poll.status, isOpen: poll.isOpen() },
    totalVotes,
    results,
  });
});

module.exports = { createPoll, listPolls, getPoll, closePoll, deletePoll, getResults };