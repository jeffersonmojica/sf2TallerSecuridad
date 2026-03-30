// services/integrityService.js
// Módulo de Verificación de Integridad - SHA-256

const crypto = require('crypto');

/**
 * Genera un hash SHA-256 del contenido del mensaje.
 * Este hash se adjunta al mensaje para verificar su integridad.
 */
const generateHash = (content) => {
  if (!content || typeof content !== 'string') {
    throw new Error('El contenido debe ser una cadena de texto no vacía');
  }

  return crypto
    .createHash('sha256')
    .update(content, 'utf8')
    .digest('hex');
};

/**
 * Verifica la integridad de un mensaje comparando su hash.
 * 
 * Proceso:
 * 1. Recalcular el hash del contenido recibido
 * 2. Comparar con el hash enviado
 * 3. Usar comparación segura (timingSafeEqual) para evitar timing attacks
 */
const verifyIntegrity = (content, receivedHash) => {
  if (!content || !receivedHash) {
    return {
      isValid: false,
      reason: 'Contenido o hash faltante',
      computedHash: null
    };
  }

  const computedHash = generateHash(content);

  // Comparación segura para evitar timing attacks
  let isValid;
  try {
    const receivedBuffer = Buffer.from(receivedHash, 'hex');
    const computedBuffer = Buffer.from(computedHash, 'hex');

    if (receivedBuffer.length !== computedBuffer.length) {
      isValid = false;
    } else {
      isValid = crypto.timingSafeEqual(computedBuffer, receivedBuffer);
    }
  } catch {
    isValid = false;
  }

  return {
    isValid,
    computedHash,
    receivedHash,
    reason: isValid
      ? '✅ Integridad verificada: el mensaje no fue alterado'
      : '❌ Integridad comprometida: el mensaje fue alterado'
  };
};

/**
 * Prepara un mensaje para envío (Sistema A → Sistema B):
 * Genera el hash y retorna el payload completo.
 */
const prepareMessage = (content, sender = 'Sistema A') => {
  const hash = generateHash(content);
  const timestamp = new Date().toISOString();

  return {
    content,
    hash,
    sender,
    timestamp,
    algorithm: 'SHA-256'
  };
};

module.exports = {
  generateHash,
  verifyIntegrity,
  prepareMessage
};
