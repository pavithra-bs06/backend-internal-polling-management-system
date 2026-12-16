const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const {
  createPoll,
  listPolls,
  getPoll,
  closePoll,
  deletePoll,
  getResults
} = require('../controllers/pollController');
const { castVote, myVoteStatus } = require('../controllers/voteController');

const router = express.Router();

// Every poll API requires a valid JWT
router.use(protect);

router.get('/', listPolls); // USER (open polls) and ADMIN (all polls)
router.post('/', authorize('ADMIN'), createPoll);

router.get('/:id', getPoll);
router.patch('/:id/close', authorize('ADMIN'), closePoll);
router.delete('/:id', authorize('ADMIN'), deletePoll);

router.get('/:id/results', authorize('ADMIN'), getResults);
router.post('/:id/vote', authorize('USER'), castVote);
router.get('/:id/my-vote', authorize('USER'), myVoteStatus);

module.exports = router;