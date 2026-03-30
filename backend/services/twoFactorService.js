// services/twoFactorService.js
// Módulo de Segundo Factor (2FA) - TOTP con speakeasy

const speakeasy = require('speakeasy');
const qrcode = require('qrcode');

/**
 * Genera un secreto único para el usuario.
 * Este secreto se usa para generar códigos TOTP.
 */
const generateSecret = (email) => {
  const secret = speakeasy.generateSecret({
    name: `SecureAuth:${email}`,
    issuer: 'SecureAuth System',
    length: 20
  });

  return {
    base32: secret.base32,
    otpauth_url: secret.otpauth_url
  };
};

/**
 * Genera un código QR en base64 a partir del otpauth_url.
 * El usuario escanea este QR con Google Authenticator o Authy.
 */
const generateQRCode = async (otpauth_url) => {
  try {
    const qrDataURL = await qrcode.toDataURL(otpauth_url, {
      width: 200,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });
    return qrDataURL;
  } catch (error) {
    throw new Error('Error al generar el código QR');
  }
};

/**
 * Verifica si el token TOTP ingresado por el usuario es válido.
 * Ventana de tolerancia: ±1 paso de tiempo (30 segundos cada uno)
 * para compensar pequeñas diferencias de reloj.
 */
const verifyToken = (secret, token) => {
  if (!secret || !token) return false;

  return speakeasy.totp.verify({
    secret: secret,
    encoding: 'base32',
    token: token.toString().replace(/\s/g, ''),
    window: 1 // Tolerancia de ±30 segundos
  });
};

/**
 * Genera un token TOTP actual (útil para testing)
 */
const generateCurrentToken = (secret) => {
  return speakeasy.totp({
    secret: secret,
    encoding: 'base32'
  });
};

module.exports = {
  generateSecret,
  generateQRCode,
  verifyToken,
  generateCurrentToken
};
