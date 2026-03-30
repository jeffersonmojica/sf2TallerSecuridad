// controllers/authController.js
// Módulo de Autenticación - Registro, Login y 2FA

const User = require('../models/User');
const { validatePassword, hashPassword, comparePassword } = require('../services/passwordService');
const { generateSecret, generateQRCode, verifyToken: verify2FA } = require('../services/twoFactorService');
const { generateToken, generatePreAuthToken } = require('../services/tokenService');
const validator = require('validator');

/**
 * REGISTRO DE USUARIO
 * POST /api/auth/register
 */
const register = async (req, res) => {
  try {
    const { email, password, confirmPassword } = req.body;

    // 1. Validar campos requeridos
    if (!email || !password || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Todos los campos son obligatorios'
      });
    }

    // 2. Validar formato de email
    if (!validator.isEmail(email)) {
      return res.status(400).json({
        success: false,
        message: 'Formato de email inválido'
      });
    }

    // 3. Validar que las contraseñas coincidan
    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Las contraseñas no coinciden'
      });
    }

    // 4. Validar requisitos de seguridad de la contraseña
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      return res.status(400).json({
        success: false,
        message: 'La contraseña no cumple los requisitos de seguridad',
        errors: passwordValidation.errors
      });
    }

    // 5. Verificar si el usuario ya existe
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      // Mensaje genérico para no revelar información
      return res.status(400).json({
        success: false,
        message: 'No se pudo completar el registro. Intente con otro email.'
      });
    }

    // 6. Generar hash seguro de la contraseña (bcrypt)
    const password_hash = await hashPassword(password);

    // 7. Generar secreto 2FA único para el usuario
    const twoFAData = generateSecret(email);

    // 8. Crear el usuario en MongoDB
    const newUser = new User({
      email: email.toLowerCase(),
      password_hash,
      twoFA_temp_secret: twoFAData.base32, // Temporal hasta confirmación
      twoFA_enabled: false
    });

    await newUser.save();

    // 9. Generar QR code para que el usuario configure su app
    const qrCode = await generateQRCode(twoFAData.otpauth_url);

    return res.status(201).json({
      success: true,
      message: 'Usuario registrado. Configure su autenticador 2FA.',
      data: {
        userId: newUser._id,
        email: newUser.email,
        qrCode, // Base64 del QR para mostrar al usuario
        manualKey: twoFAData.base32, // Por si no puede escanear el QR
        instruction: 'Escanee el código QR con Google Authenticator o Authy, luego ingrese el código de 6 dígitos para activar 2FA.'
      }
    });

  } catch (error) {
    console.error('Error en registro:', error);
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

/**
 * CONFIRMAR CONFIGURACIÓN DE 2FA (tras el registro)
 * POST /api/auth/confirm-2fa
 */
const confirm2FA = async (req, res) => {
  try {
    const { userId, token } = req.body;

    if (!userId || !token) {
      return res.status(400).json({
        success: false,
        message: 'userId y token son requeridos'
      });
    }

    const user = await User.findById(userId).select('+twoFA_temp_secret');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado'
      });
    }

    if (!user.twoFA_temp_secret) {
      return res.status(400).json({
        success: false,
        message: 'No hay configuración 2FA pendiente'
      });
    }

    // Verificar el token con el secreto temporal
    const isValid = verify2FA(user.twoFA_temp_secret, token);

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Código inválido. Verifique su aplicación autenticadora.'
      });
    }

    // Activar 2FA: mover el secreto temporal al permanente
    await User.findByIdAndUpdate(userId, {
      twoFA_secret: user.twoFA_temp_secret,
      twoFA_enabled: true,
      twoFA_temp_secret: null
    });

    return res.status(200).json({
      success: true,
      message: '2FA activado exitosamente. Ya puede iniciar sesión.'
    });

  } catch (error) {
    console.error('Error confirmando 2FA:', error);
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

/**
 * PASO 1 DEL LOGIN - Validar email y contraseña
 * POST /api/auth/login
 */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Validar campos
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        // Mensaje genérico - no indica cuál campo falta
        message: 'Credenciales inválidas'
      });
    }

    // 2. Buscar usuario (incluir password_hash que está oculto por defecto)
    const user = await User.findOne({ email: email.toLowerCase() })
      .select('+password_hash +twoFA_secret +twoFA_enabled');

    // 3. Verificar si la cuenta está bloqueada ANTES de validar contraseña
    if (user && user.isLocked()) {
      const lockTimeLeft = Math.ceil((user.lock_until - Date.now()) / 1000 / 60);
      return res.status(423).json({
        success: false,
        message: `Cuenta bloqueada por múltiples intentos fallidos. Intente en ${lockTimeLeft} minutos.`
      });
    }

    // 4. Validar usuario y contraseña con mensaje GENÉRICO
    // (no indicar si el usuario existe o no)
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Credenciales inválidas'
      });
    }

    const passwordMatch = await comparePassword(password, user.password_hash);

    if (!passwordMatch) {
      // Incrementar contador de intentos fallidos
      await user.incrementLoginAttempts();

      const attemptsLeft = 5 - (user.login_attempts + 1);
      return res.status(401).json({
        success: false,
        message: attemptsLeft > 0
          ? `Credenciales inválidas. ${attemptsLeft} intento(s) restantes.`
          : 'Cuenta bloqueada por múltiples intentos. Espere 15 minutos.'
      });
    }

    // 5. Verificar que 2FA esté configurado
    if (!user.twoFA_enabled) {
      return res.status(403).json({
        success: false,
        message: 'Debe configurar 2FA antes de iniciar sesión',
        requireSetup: true
      });
    }

    // 6. Credenciales correctas → emitir token pre-2FA
    // Este token solo dura 5 minutos y requiere el segundo factor
    const preAuthToken = generatePreAuthToken(user._id, user.email);

    return res.status(200).json({
      success: true,
      message: 'Credenciales válidas. Ingrese su código 2FA.',
      data: {
        preAuthToken,
        requiresTwoFactor: true,
        email: user.email
      }
    });

  } catch (error) {
    console.error('Error en login:', error);
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

/**
 * PASO 2 DEL LOGIN - Verificar código 2FA
 * POST /api/auth/verify-2fa
 */
const verify2FALogin = async (req, res) => {
  try {
    const { token } = req.body;
    const userId = req.user.id;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Código 2FA requerido'
      });
    }

    // Obtener secreto 2FA del usuario
    const user = await User.findById(userId).select('+twoFA_secret');

    if (!user || !user.twoFA_secret) {
      return res.status(401).json({
        success: false,
        message: 'Error de autenticación'
      });
    }

    // Verificar el código TOTP
    const isValid = verify2FA(user.twoFA_secret, token);

    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: 'Código 2FA inválido o expirado. Intente nuevamente.'
      });
    }

    // 2FA correcto → resetear intentos y emitir token completo
    await user.resetLoginAttempts();

    const authToken = generateToken(user._id, user.email);

    return res.status(200).json({
      success: true,
      message: 'Autenticación completada exitosamente',
      data: {
        token: authToken,
        user: {
          id: user._id,
          email: user.email
        },
        expiresIn: '30 minutos'
      }
    });

  } catch (error) {
    console.error('Error verificando 2FA:', error);
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

/**
 * VERIFICAR TOKEN VÁLIDO (para comprobar sesión activa)
 * GET /api/auth/me
 */
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: user._id,
        email: user.email,
        twoFA_enabled: user.twoFA_enabled,
        created_at: user.created_at,
        last_login: user.last_login
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Error interno' });
  }
};

module.exports = { register, confirm2FA, login, verify2FALogin, getMe };
