const mongoose = require('mongoose');
const Poll = require('../models/Poll');
const Vote = require('../models/Vote');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// POST /api/polls/:id/vote  (USER)  body: { optionId }
const castVote = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { optionId } = req.body;

  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid poll id');
  if (!optionId || !mongoose.isValidObjectId(optionId)) throw new ApiError(400, 'A valid optionId is required');

  const poll = await Poll.findOne({ _id: id, deleted: false });
  if (!poll) throw new ApiError(404, 'Poll not found');
  if (!poll.isOpen()) throw new ApiError(400, 'This poll is not open for voting');
  if (!poll.options.id(optionId)) throw new ApiError(400, 'Option does not belong to this poll');

  // Friendly early check ...
  if (await Vote.exists({ pollId: poll._id, userId: req.user._id })) {
    throw new ApiError(409, 'You have already voted in this poll');
  }

  // ... and the real guarantee: the unique index (pollId + userId) rejects duplicates,
  // even if two requests arrive at the same moment.
  try {
    await Vote.create({ pollId: poll._id, userId: req.user._id, optionId });
  } catch (err) {
    if (err.code === 11000) throw new ApiError(409, 'You have already voted in this poll');
    throw err;
  }

  res.status(201).json({ success: true, message: 'Vote recorded' });
});

// GET /api/polls/:id/my-vote  (USER) - voting status for one poll
const myVoteStatus = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid poll id');

  const poll = await Poll.findOne({ _id: req.params.id, deleted: false });
  if (!poll) throw new ApiError(404, 'Poll not found');

  const vote = await Vote.findOne({ pollId: poll._id, userId: req.user._id });
  const option = vote ? poll.options.id(vote.optionId) : null;

  res.json({
    success: true,
    hasVoted: !!vote,
    optionId: vote ? vote.optionId : null,
    optionText: option ? option.text : null,
    votedAt: vote ? vote.votedAt : null,
  });
});

// GET /api/votes/me  (USER) - every poll the user has voted in
const myVotes = asyncHandler(async (req, res) => {
  const votes = await Vote.find({ userId: req.user._id }).sort({ votedAt: -1 }).populate('pollId', 'title status options');

  const history = votes
    .filter((v) => v.pollId) // poll may have been removed
    .map((v) => {
      const option = v.pollId.options.id(v.optionId);
      return {
        pollId: v.pollId._id,
        pollTitle: v.pollId.title,
        pollStatus: v.pollId.status,
        optionId: v.optionId,
        optionText: option ? option.text : null,
        votedAt: v.votedAt,
      };
    });

  res.json({ success: true, count: history.length, votes: history });
});

module.exports = { castVote, myVoteStatus, myVotes };
