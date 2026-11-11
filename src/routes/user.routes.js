const { Router } = require('express');
const { getProfile, updateProfile } = require('../controllers/user.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');

const router = Router();

router.use(authenticateToken);

router.get('/profile', getProfile);
router.put('/profile', updateProfile);

module.exports = router;