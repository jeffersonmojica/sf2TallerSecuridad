// middleware/securityMiddleware.js
// Módulo de Seguridad - Rate limiting, headers y protección

const rateLimit = require('express-rate-limit');

/**
 * Rate limiter general para la API.
 * Máximo 100 requests por 15 minutos por IP.
 */
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: {
    success: false,
    message: 'Demasiadas peticiones. Por favor intente más tarde.'
  },
  standardHeaders: true,
  legacyHeaders: false
});

/**
 * Rate limiter estricto para endpoints de autenticación.
 * Máximo 10 intentos por 15 minutos por IP.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: {
    success: false,
    message: 'Demasiados intentos de login. Espere 15 minutos.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true // Solo cuenta requests fallidos
});

/**
 * Rate limiter para registro de usuarios.
 * Máximo 5 registros por hora por IP.
 */
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: {
    success: false,
    message: 'Demasiados registros desde esta IP. Intente en 1 hora.'
  }
});

/**
 * Middleware de seguridad de headers.
 * Añade cabeceras de seguridad a todas las respuestas.
 */
const securityHeaders = (req, res, next) => {
  // Prevenir clickjacking
  res.setHeader('X-Frame-Options', 'DENY');
  // Prevenir MIME sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff');
  // Referrer policy
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  // CSP básica
  res.setHeader('Content-Security-Policy', "default-src 'self'");
  next();
};

/**
 * Middleware de logging de seguridad (simplificado).
 */
const securityLogger = (req, res, next) => {
  const timestamp = new Date().toISOString();
  const { method, path, ip } = req;
  console.log(`[${timestamp}] ${method} ${path} - IP: ${ip}`);
  next();
};

module.exports = {
  generalLimiter,
  authLimiter,
  registerLimiter,
  securityHeaders,
  securityLogger
};
