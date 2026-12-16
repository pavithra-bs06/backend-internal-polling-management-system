const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const {
  createPoll,
  listPolls,
  getPoll,
  closePoll,
  deletePoll,
} = require('../controllers/pollController');

const router = express.Router();

// Every poll API requires a valid JWT
router.use(protect);

router.get('/', listPolls); // USER (open polls) and ADMIN (all polls)
router.post('/', authorize('ADMIN'), createPoll);

router.get('/:id', getPoll);
router.patch('/:id/close', authorize('ADMIN'), closePoll);
router.delete('/:id', authorize('ADMIN'), deletePoll);

module.exports = router;