const jwt = require('jsonwebtoken');

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const bearerToken = authHeader && authHeader.startsWith('Bearer ') 
    ? authHeader.split(' ')[1] 
    : null;
    
  const token = req.cookies?.token || bearerToken;

  if (!token) {
    if (req.originalUrl && req.originalUrl.startsWith('/api')) {
      return res.status(401).json({ 
        message: 'Acceso no autorizado. Token no proporcionado o sesión inválida.' 
      });
    }
    return res.redirect('/auth.html');
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret_dev_key');
    req.user = decoded;
    next();
  } catch (error) {
    if (req.originalUrl && req.originalUrl.startsWith('/api')) {
      return res.status(401).json({ message: 'Token expirado o no válido.' });
    }
    res.clearCookie('token');
    return res.redirect('/auth.html');
  }
};

const requireRole = (role) => {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return res.status(403).json({ message: 'Permisos insuficientes para realizar esta acción.' });
    }
    next();
  };
};

module.exports = {
  authenticateToken,
  requireRole
};