const express = require('express');
const router = express.Router();
const { summarizeNoteController } = require('../controllers/ai.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');

router.post('/summarize-note', authenticateToken, summarizeNoteController);

module.exports = router;