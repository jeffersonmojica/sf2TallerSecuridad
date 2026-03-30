// services/tokenService.js
// Módulo de Autenticación - Gestión de JWT

const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_change_in_production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '30m';

/**
 * Genera un JWT para el usuario autenticado.
 * El token expira en 30 minutos (expiración por inactividad).
 */
const generateToken = (userId, email) => {
  return jwt.sign(
    {
      id: userId,
      email: email,
      iat: Math.floor(Date.now() / 1000)
    },
    JWT_SECRET,
    {
      expiresIn: JWT_EXPIRES_IN,
      issuer: 'SecureAuth',
      audience: 'SecureAuth-Client'
    }
  );
};

/**
 * Genera un token temporal para el paso intermedio de 2FA.
 * Este token es de corta duración (5 minutos) y solo indica
 * que las credenciales fueron correctas, pendiente de 2FA.
 */
const generatePreAuthToken = (userId, email) => {
  return jwt.sign(
    {
      id: userId,
      email: email,
      stage: 'pre-2fa' // Marcado como no completamente autenticado
    },
    JWT_SECRET,
    {
      expiresIn: '5m', // Solo 5 minutos para completar el 2FA
      issuer: 'SecureAuth',
      audience: 'SecureAuth-Client'
    }
  );
};

/**
 * Verifica y decodifica un JWT.
 */
const verifyToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET, {
      issuer: 'SecureAuth',
      audience: 'SecureAuth-Client'
    });
  } catch (error) {
    return null;
  }
};

module.exports = {
  generateToken,
  generatePreAuthToken,
  verifyToken
};
