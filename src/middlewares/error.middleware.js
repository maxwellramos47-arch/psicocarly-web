const { ZodError } = require('zod');

const errorHandler = (err, req, res, next) => {
  if (err.name === 'ZodError' || err.issues || err.errors) {
    const issues = err.issues || err.errors || [];
    const formattedErrors = issues.map(e => e.message);

    return res.status(400).json({
      message: formattedErrors.join('. ') || 'Error de validación de datos',
      errors: formattedErrors
    });
  }

  if (err.code === 'P2002') {
    return res.status(409).json({
      message: 'Ya existe un registro con este correo electrónico.'
    });
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({
      message: 'Sesión inválida o expirada. Por favor ingresa nuevamente.'
    });
  }

  console.error('Error no controlado:', err);

  res.status(err.status || 500).json({
    message: err.message || 'Ocurrió un error interno en el servidor.'
  });
};

module.exports = { errorHandler };