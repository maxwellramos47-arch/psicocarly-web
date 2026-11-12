const app = require('./app');

const PORT = process.env.PORT || 3000;
const HOST_URL = process.env.RENDER_EXTERNAL_URL || process.env.FRONTEND_URL || `http://localhost:${PORT}`;

app.listen(PORT, () => {
  console.log(`Servidor PsicoCarla activo en: ${HOST_URL}`);
  console.log(`Entorno: ${process.env.NODE_ENV || 'development'}`);
});