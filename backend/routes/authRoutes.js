// routes/authRoutes.js
const express = require('express');
const router = express.Router();

const {
  register,
  confirm2FA,
  login,
  verify2FALogin,
  getMe
} = require('../controllers/authController');

const { authenticate, authenticatePreAuth } = require('../middleware/authMiddleware');
const { authLimiter, registerLimiter } = require('../middleware/securityMiddleware');

// POST /api/auth/register - Registro de usuario + setup 2FA
router.post('/register', registerLimiter, register);

// POST /api/auth/confirm-2fa - Confirmar configuración 2FA tras registro
router.post('/confirm-2fa', confirm2FA);

// POST /api/auth/login - Paso 1: validar email + contraseña
router.post('/login', authLimiter, login);

// POST /api/auth/verify-2fa - Paso 2: verificar código TOTP
// Requiere token pre-auth del paso 1
router.post('/verify-2fa', authenticatePreAuth, verify2FALogin);

// GET /api/auth/me - Obtener info del usuario autenticado
router.get('/me', authenticate, getMe);

module.exports = router;
