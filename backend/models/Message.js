// models/Message.js
// Módulo de Persistencia - Colección: messages

const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  content: {
    type: String,
    required: [true, 'Contenido es obligatorio']
  },

  // Hash SHA-256 del contenido original
  hash: {
    type: String,
    required: true
  },

  sender: {
    type: String,
    default: 'Sistema A'
  },

  receiver: {
    type: String,
    default: 'Sistema B'
  },

  // Estado de verificación de integridad
  integrity_status: {
    type: String,
    enum: ['pending', 'verified', 'tampered', 'rejected'],
    default: 'pending'
  },

  created_at: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Message', messageSchema);
