const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const { myVotes } = require('../controllers/voteController');

const router = express.Router();

router.get('/me', protect, authorize('USER'), myVotes);

module.exports = router;
