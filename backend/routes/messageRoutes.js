// routes/messageRoutes.js
const express = require('express');
const router = express.Router();

const {
  sendMessage,
  receiveMessage,
  getMessages,
  computeHash
} = require('../controllers/messageController');

const { authenticate } = require('../middleware/authMiddleware');

// Todas las rutas de mensajes requieren autenticación completa
router.use(authenticate);

// POST /api/messages/send - Sistema A envía mensaje con hash
router.post('/send', sendMessage);

// POST /api/messages/receive - Sistema B verifica integridad
router.post('/receive', receiveMessage);

// GET /api/messages - Historial de mensajes
router.get('/', getMessages);

// POST /api/messages/hash - Calcular hash de un contenido (utilidad)
router.post('/hash', computeHash);

module.exports = router;
