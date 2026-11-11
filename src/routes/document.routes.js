const { Router } = require('express');
const { getPatientDocument, signDocument } = require('../controllers/document.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');

const router = Router();

router.use(authenticateToken);

router.get('/', getPatientDocument);
router.post('/:documentId/sign', signDocument);

module.exports = router;