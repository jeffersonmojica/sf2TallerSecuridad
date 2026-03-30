// server.js
// Punto de entrada principal del backend

require('dotenv').config({ path: __dirname + '/.env' });
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const connectDB = require('./config/database');
const authRoutes = require('./routes/authRoutes');
const messageRoutes = require('./routes/messageRoutes');
const { generalLimiter, securityHeaders, securityLogger } = require('./middleware/securityMiddleware');

const app = express();
const PORT = process.env.PORT || 5000;

// ─── CONEXIÓN A BASE DE DATOS ────────────────────────────────────────────────
connectDB();

// ─── MIDDLEWARE GLOBAL ───────────────────────────────────────────────────────

app.use(helmet({ contentSecurityPolicy: false }));
app.use(securityHeaders);

app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? process.env.FRONTEND_URL
    : ['http://localhost:3000', 'http://localhost:5173'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(securityLogger);
app.use('/api/', generalLimiter);

// ─── RUTAS ───────────────────────────────────────────────────────────────────

app.use('/api/auth', authRoutes);
app.use('/api/messages', messageRoutes);

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    modules: ['auth', '2fa', 'integrity', 'communication', 'security']
  });
});

app.use('*', (req, res) => {
  res.status(404).json({ success: false, message: 'Ruta no encontrada' });
});

app.use((err, req, res, next) => {
  console.error('Error no manejado:', err);
  res.status(500).json({ success: false, message: 'Error interno del servidor' });
});

// ─── INICIAR SERVIDOR ────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 Servidor corriendo en http://localhost:${PORT}`);
  console.log(`📊 Entorno: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🗄️  MongoDB URI: ${process.env.MONGODB_URI ? '✅ Cargada' : '❌ NO encontrada'}`);
  console.log(`\n📦 Módulos activos:`);
  console.log('   ✅ Módulo de Autenticación');
  console.log('   ✅ Módulo de Gestión de Usuarios');
  console.log('   ✅ Módulo de Segundo Factor (2FA/TOTP)');
  console.log('   ✅ Módulo de Comunicación entre Sistemas');
  console.log('   ✅ Módulo de Verificación de Integridad (SHA-256)');
  console.log('   ✅ Módulo de Seguridad (rate limiting, JWT, bcrypt)');
  console.log('   ✅ Módulo de Persistencia (MongoDB)\n');
});

module.exports = app;