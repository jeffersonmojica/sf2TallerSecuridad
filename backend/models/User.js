// models/User.js
// Módulo de Persistencia - Colección: users

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'Email es obligatorio'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Email inválido']
  },

  // Nunca se almacena la contraseña en texto plano
  password_hash: {
    type: String,
    required: [true, 'Password hash es obligatorio'],
    select: false // No se retorna por defecto en queries
  },

  // Secreto único para TOTP (2FA)
  twoFA_secret: {
    type: String,
    default: null,
    select: false
  },

  // Estado de activación del 2FA
  twoFA_enabled: {
    type: Boolean,
    default: false
  },

  // Temporal: almacena el secreto mientras el usuario lo configura
  twoFA_temp_secret: {
    type: String,
    default: null,
    select: false
  },

  // Control de intentos fallidos de login
  login_attempts: {
    type: Number,
    default: 0
  },

  // Fecha hasta la que la cuenta está bloqueada
  lock_until: {
    type: Date,
    default: null
  },

  // Metadata
  created_at: {
    type: Date,
    default: Date.now
  },

  last_login: {
    type: Date,
    default: null
  }
});

// Método para verificar si la cuenta está bloqueada
userSchema.methods.isLocked = function () {
  if (!this.lock_until) return false;
  return this.lock_until > Date.now();
};

// Método para incrementar intentos fallidos
userSchema.methods.incrementLoginAttempts = async function () {
  const MAX_ATTEMPTS = 5;
  const LOCK_TIME = 15 * 60 * 1000; // 15 minutos

  // Si el bloqueo ya expiró, reiniciar
  if (this.lock_until && this.lock_until < Date.now()) {
    return this.updateOne({
      $set: { login_attempts: 1 },
      $unset: { lock_until: 1 }
    });
  }

  const updates = { $inc: { login_attempts: 1 } };

  // Bloquear si se alcanza el máximo
  if (this.login_attempts + 1 >= MAX_ATTEMPTS && !this.isLocked()) {
    updates.$set = { lock_until: Date.now() + LOCK_TIME };
  }

  return this.updateOne(updates);
};

// Método para resetear intentos tras login exitoso
userSchema.methods.resetLoginAttempts = async function () {
  return this.updateOne({
    $set: { login_attempts: 0, last_login: Date.now() },
    $unset: { lock_until: 1 }
  });
};

module.exports = mongoose.model('User', userSchema);
