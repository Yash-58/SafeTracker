const express = require('express');
const { reportMissing, listCases } = require('../controllers/caseController');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();
router.use(requireAuth);
router.post('/missing', reportMissing);
router.get('/', listCases);
module.exports = router;
