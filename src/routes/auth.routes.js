const { Router } = require('express');
const { register, login, getProfile, logout } = require('../controllers/auth.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');

const router = Router();

const noCache = (req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  next();
};

router.post('/register', register);
router.post('/login', login);
router.get('/me', noCache, authenticateToken, getProfile);
router.post('/logout', logout);

module.exports = router;