// controllers/messageController.js
// Módulo de Comunicación entre Sistemas + Verificación de Integridad

const Message = require('../models/Message');
const { prepareMessage, verifyIntegrity, generateHash } = require('../services/integrityService');

/**
 * SISTEMA A: Enviar mensaje a Sistema B
 * POST /api/messages/send
 * 
 * Proceso:
 * 1. Recibir contenido del mensaje
 * 2. Generar hash SHA-256
 * 3. Guardar en BD con estado 'pending'
 * 4. Retornar mensaje + hash (simula envío a Sistema B)
 */
const sendMessage = async (req, res) => {
  try {
    const { content } = req.body;

    if (!content || content.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'El contenido del mensaje es obligatorio'
      });
    }

    // Preparar mensaje con hash SHA-256
    const preparedMsg = prepareMessage(content.trim(), 'Sistema A');

    // Guardar en base de datos
    const message = new Message({
      content: preparedMsg.content,
      hash: preparedMsg.hash,
      sender: preparedMsg.sender,
      receiver: 'Sistema B',
      integrity_status: 'pending'
    });

    await message.save();

    return res.status(200).json({
      success: true,
      message: 'Mensaje preparado y enviado a Sistema B',
      data: {
        messageId: message._id,
        content: preparedMsg.content,
        hash: preparedMsg.hash,
        algorithm: 'SHA-256',
        sender: preparedMsg.sender,
        receiver: 'Sistema B',
        timestamp: preparedMsg.timestamp,
        status: 'pending_verification'
      }
    });

  } catch (error) {
    console.error('Error enviando mensaje:', error);
    return res.status(500).json({
      success: false,
      message: 'Error al procesar el mensaje'
    });
  }
};

/**
 * SISTEMA B: Recibir y verificar integridad del mensaje
 * POST /api/messages/receive
 * 
 * Escenarios:
 * - Mensaje íntegro → aceptado ✅
 * - Mensaje alterado → rechazado ❌
 */
const receiveMessage = async (req, res) => {
  try {
    const { messageId, content, hash } = req.body;

    if (!content || !hash) {
      return res.status(400).json({
        success: false,
        message: 'Contenido y hash son requeridos'
      });
    }

    // Verificar integridad recalculando el hash
    const integrityResult = verifyIntegrity(content, hash);

    const status = integrityResult.isValid ? 'verified' : 'tampered';

    // Actualizar estado en BD si se proporcionó messageId
    if (messageId) {
      await Message.findByIdAndUpdate(messageId, {
        integrity_status: status
      });
    }

    if (integrityResult.isValid) {
      return res.status(200).json({
        success: true,
        accepted: true,
        message: 'Mensaje recibido e integridad verificada',
        data: {
          content,
          receivedHash: hash,
          computedHash: integrityResult.computedHash,
          hashMatch: true,
          status: 'ACEPTADO',
          detail: integrityResult.reason
        }
      });
    } else {
      return res.status(200).json({
        success: true,
        accepted: false,
        message: 'Mensaje RECHAZADO: integridad comprometida',
        data: {
          content,
          receivedHash: hash,
          computedHash: integrityResult.computedHash,
          hashMatch: false,
          status: 'RECHAZADO',
          detail: integrityResult.reason
        }
      });
    }

  } catch (error) {
    console.error('Error verificando mensaje:', error);
    return res.status(500).json({
      success: false,
      message: 'Error al verificar integridad del mensaje'
    });
  }
};

/**
 * Obtener historial de mensajes
 * GET /api/messages
 */
const getMessages = async (req, res) => {
  try {
    const messages = await Message.find()
      .sort({ created_at: -1 })
      .limit(20);

    return res.status(200).json({
      success: true,
      data: messages
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error obteniendo mensajes'
    });
  }
};

/**
 * Generar hash para un contenido (utilidad de prueba)
 * POST /api/messages/hash
 */
const computeHash = async (req, res) => {
  try {
    const { content } = req.body;
    if (!content) {
      return res.status(400).json({ success: false, message: 'Contenido requerido' });
    }

    const hash = generateHash(content);
    return res.status(200).json({
      success: true,
      data: { content, hash, algorithm: 'SHA-256' }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Error calculando hash' });
  }
};

module.exports = { sendMessage, receiveMessage, getMessages, computeHash };
