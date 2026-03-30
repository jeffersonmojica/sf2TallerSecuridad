// services/passwordService.js
// Módulo de Seguridad - Validación y hashing de contraseñas

const bcrypt = require('bcryptjs');

const COMMON_PASSWORDS = [
  '123456', 'password', 'qwerty', '12345678', '111111',
  'abc123', 'password1', '1234567', 'iloveyou', 'admin',
  'letmein', 'monkey', '1234567890', 'dragon', 'master',
  'sunshine', 'princess', 'welcome', 'shadow', 'superman'
];

const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS) || 12;

/**
 * Valida que la contraseña cumpla los requisitos de seguridad.
 * Requisitos:
 * - Mínimo 10 caracteres
 * - Al menos una letra mayúscula
 * - Al menos un número
 * - No estar en la lista de contraseñas comunes
 * - Permite espacios y frases largas (passphrases)
 */
const validatePassword = (password) => {
  const errors = [];

  if (!password || password.length < 10) {
    errors.push('La contraseña debe tener al menos 10 caracteres');
  }

  if (!/[A-Z]/.test(password)) {
    errors.push('Debe contener al menos una letra mayúscula');
  }

  if (!/[0-9]/.test(password)) {
    errors.push('Debe contener al menos un número');
  }

  const lowerPass = password ? password.toLowerCase().replace(/\s/g, '') : '';
  if (COMMON_PASSWORDS.includes(lowerPass)) {
    errors.push('La contraseña es demasiado común. Por favor elige una más segura');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Genera un hash seguro con bcrypt
 */
const hashPassword = async (plainPassword) => {
  return await bcrypt.hash(plainPassword, BCRYPT_ROUNDS);
};

/**
 * Compara una contraseña plana con su hash
 */
const comparePassword = async (plainPassword, hash) => {
  return await bcrypt.compare(plainPassword, hash);
};

/**
 * Calcula la fortaleza de la contraseña (0-4)
 */
const getPasswordStrength = (password) => {
  let score = 0;
  if (!password) return score;

  if (password.length >= 12) score++;
  if (password.length >= 16) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  return Math.min(score, 4);
};

module.exports = {
  validatePassword,
  hashPassword,
  comparePassword,
  getPasswordStrength
};
