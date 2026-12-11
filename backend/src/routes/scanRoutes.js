const express = require('express');
const { scanByToken } = require('../controllers/scanController');
const { scanRateLimiter } = require('../middleware/rateLimiters');
const router = express.Router();
router.get('/:rawToken', scanRateLimiter, scanByToken);
module.exports = router;
