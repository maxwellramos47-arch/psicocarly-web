const express = require('express');
const path = require('path');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const authRoutes = require('./routes/auth.routes');
const appointmentRoutes = require('./routes/appointment.routes');
const contactRoutes = require('./routes/contact.routes');
const userRoutes = require('./routes/user.routes');
const documentRoutes = require('./routes/document.routes');
const aiRoutes = require('./routes/ai.routes');
const { authenticateToken } = require('./middlewares/auth.middleware');
const { errorHandler } = require('./middlewares/error.middleware');

const app = express();

app.use(
  helmet({
    contentSecurityPolicy: false
  })
);
app.use(cors());
app.use(cookieParser());
app.use(express.json({ limit: '10kb' }));

app.get('/citas', authenticateToken, (req, res) => {
  res.sendFile(path.join(__dirname, '../public/citas.html'));
});

app.get('/contacto', authenticateToken, (req, res) => {
  res.sendFile(path.join(__dirname, '../public/contacto.html'));
});

app.get('/citas.html', (req, res) => res.redirect('/citas'));
app.get('/contacto.html', (req, res) => res.redirect('/contacto'));

app.use(express.static(path.join(__dirname, '../public')));

app.use('/api/auth', authRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/users', userRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/ai', aiRoutes);

app.use(errorHandler);

module.exports = app;