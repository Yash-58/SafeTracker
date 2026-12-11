const express = require('express');
const { submitReport, getReportsByPerson, updateReportStatus } = require('../controllers/reportController');
const { requireAuth } = require('../middleware/auth');
const { reportRateLimiter } = require('../middleware/rateLimiters');
const router = express.Router();
router.post('/', reportRateLimiter, submitReport);
router.get('/person/:personId', requireAuth, getReportsByPerson);
router.patch('/:reportId/status', requireAuth, updateReportStatus);
module.exports = router;
