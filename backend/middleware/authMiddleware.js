// middleware/authMiddleware.js
// Módulo de Seguridad - Verificación de JWT en rutas protegidas

const { verifyToken } = require('../services/tokenService');

/**
 * Middleware de autenticación.
 * Verifica que el JWT sea válido y que el usuario esté
 * completamente autenticado (pasó ambos factores).
 */
const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Token de acceso requerido'
      });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);

    if (!decoded) {
      return res.status(401).json({
        success: false,
        message: 'Token inválido o expirado'
      });
    }

    // Verificar que sea un token completo (no pre-2FA)
    if (decoded.stage === 'pre-2fa') {
      return res.status(401).json({
        success: false,
        message: 'Autenticación incompleta. Se requiere verificación 2FA'
      });
    }

    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Error de autenticación'
    });
  }
};

/**
 * Middleware para rutas de pre-autenticación (entre paso 1 y 2FA).
 */
const authenticatePreAuth = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Token pre-auth requerido'
      });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);

    if (!decoded || decoded.stage !== 'pre-2fa') {
      return res.status(401).json({
        success: false,
        message: 'Token pre-auth inválido o expirado'
      });
    }

    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Error en pre-autenticación'
    });
  }
};

module.exports = { authenticate, authenticatePreAuth };
