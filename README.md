# TallerSeguridad_SF-2
>>>>>>> 68d8d4bd1378cfc8353d95ff8166b4978035bc16
# 🛡 SecureAuth — Sistema de Autenticación Segura con 2FA

**Ingeniería de Software II — Proyecto: Seguridad como Atributo de Calidad**

Sistema completo de autenticación segura y comunicación entre sistemas, con autenticación de dos factores (2FA) basada en TOTP y verificación de integridad de mensajes mediante SHA-256.

---

##  Tabla de Contenidos

1. [Tecnologías](#tecnologías)
2. [Arquitectura del Sistema](#arquitectura-del-sistema)
3. [Módulos Implementados](#módulos-implementados)
4. [Estructura del Proyecto](#estructura-del-proyecto)
5. [Instalación y Configuración](#instalación-y-configuración)
6. [Flujo de Autenticación](#flujo-de-autenticación)
7. [Verificación de Integridad](#verificación-de-integridad)
8. [API REST — Endpoints](#api-rest--endpoints)
9. [Escenarios de Seguridad](#escenarios-de-seguridad)
10. [Decisiones Arquitectónicas y Trade-offs](#decisiones-arquitectónicas-y-trade-offs)

---

## Tecnologías

| Capa       | Tecnología                         |
|------------|------------------------------------|
| Frontend   | React 18, CSS personalizado        |
| Backend    | Node.js, Express                   |
| Base de datos | MongoDB (Mongoose ODM)          |
| Hashing    | bcrypt (contraseñas), SHA-256 (mensajes) |
| 2FA        | TOTP con `speakeasy` + QR con `qrcode` |
| Sesiones   | JWT (jsonwebtoken)                 |
| Seguridad  | helmet, express-rate-limit, CORS   |

---

## Arquitectura del Sistema

```
┌─────────────────────────────────────────────────────────────┐
│                        FRONTEND (React)                      │
│  LoginPage │ RegisterPage │ DashboardPage                    │
│  └── AuthContext (estado global) └── api.js (axios)          │
└──────────────────────┬──────────────────────────────────────┘
                       │ HTTP / JWT Bearer Token
┌──────────────────────▼──────────────────────────────────────┐
│                       BACKEND (Express)                      │
│                                                             │
│  ┌─────────────┐  ┌──────────┐  ┌─────────────────────┐    │
│  │   Routes    │  │Middleware│  │     Controllers      │    │
│  │ /auth       │  │ JWT Auth │  │  authController.js   │    │
│  │ /messages   │  │ Rate Lim.│  │  messageController.js│    │
│  └──────┬──────┘  └──────────┘  └──────────┬──────────┘    │
│         │                                   │               │
│  ┌──────▼───────────────────────────────────▼──────────┐   │
│  │                    SERVICES                          │   │
│  │ passwordService │ twoFactorService │ tokenService    │   │
│  │ integrityService                                     │   │
│  └──────────────────────────┬───────────────────────────┘   │
└─────────────────────────────│───────────────────────────────┘
                              │ Mongoose ODM
┌─────────────────────────────▼───────────────────────────────┐
│                     MONGODB                                  │
│  Colección: users    │    Colección: messages                │
└─────────────────────────────────────────────────────────────┘
```

---

## Módulos Implementados

### 1. Módulo de Autenticación (`authController.js`, `tokenService.js`)
- Registro con validación de email y contraseña
- Login en dos pasos: credenciales → 2FA
- JWT con expiración de 30 minutos
- Mensajes genéricos para no revelar información

### 2. Módulo de Gestión de Usuarios (`User.js`)
- Modelo MongoDB con todos los campos requeridos
- Control de intentos fallidos y bloqueo temporal
- `select: false` para campos sensibles

### 3. Módulo de Segundo Factor — 2FA (`twoFactorService.js`)
- TOTP (Time-based One-Time Password) con `speakeasy`
- Generación de QR code para Google Authenticator / Authy
- Ventana de tolerancia de ±30 segundos
- Flujo de confirmación antes de activar 2FA

### 4. Módulo de Comunicación entre Sistemas (`messageController.js`)
- Sistema A: prepara mensaje + genera hash SHA-256
- Sistema B: recibe mensaje, recalcula hash, verifica integridad
- Historial de mensajes con estado de verificación

### 5. Módulo de Verificación de Integridad (`integrityService.js`)
- Algoritmo: SHA-256 (crypto nativo de Node.js)
- Comparación con `crypto.timingSafeEqual` (previene timing attacks)
- Estados: `verified` | `tampered` | `rejected`

### 6. Módulo de Seguridad (`securityMiddleware.js`, `authMiddleware.js`)
- Rate limiting: 10 intentos auth / 15 min, 5 registros / hora
- Headers HTTP seguros con `helmet`
- JWT con token pre-auth para el paso intermedio de 2FA
- Bloqueo de cuenta tras 5 intentos fallidos

### 7. Módulo de Persistencia (`database.js`, modelos Mongoose)
- Conexión robusta con manejo de errores
- Índice único en email
- TTL index en `lock_until`

---

## Estructura del Proyecto

```
/project
├── backend/
│   ├── config/
│   │   └── database.js          # Conexión MongoDB
│   ├── controllers/
│   │   ├── authController.js    # Register, Login, 2FA
│   │   └── messageController.js # Send, Receive, Verify
│   ├── middleware/
│   │   ├── authMiddleware.js    # Verificación JWT
│   │   └── securityMiddleware.js # Rate limiting, headers
│   ├── models/
│   │   ├── User.js              # Esquema de usuarios
│   │   └── Message.js           # Esquema de mensajes
│   ├── routes/
│   │   ├── authRoutes.js        # Rutas de autenticación
│   │   └── messageRoutes.js     # Rutas de mensajes
│   ├── services/
│   │   ├── passwordService.js   # Validación y hashing bcrypt
│   │   ├── twoFactorService.js  # TOTP, QR code
│   │   ├── tokenService.js      # JWT
│   │   └── integrityService.js  # SHA-256
│   ├── .env.example
│   ├── package.json
│   └── server.js                # Punto de entrada
│
├── frontend/
│   ├── public/
│   │   └── index.html
│   └── src/
│       ├── pages/
│       │   ├── LoginPage.js     # Paso 1: creds | Paso 2: 2FA
│       │   ├── RegisterPage.js  # Registro + QR + confirmar 2FA
│       │   └── DashboardPage.js # Envío, recepción, historial
│       ├── services/
│       │   └── api.js           # Axios + interceptors
│       ├── styles/
│       │   └── global.css       # Tema oscuro glassmorphism
│       ├── utils/
│       │   └── AuthContext.js   # Estado global de autenticación
│       ├── App.js               # Router principal
│       ├── index.js
│       └── package.json
│
├── database/
│   └── init.js                  # Script inicialización MongoDB
│
└── README.md
```

---

## Instalación y Configuración

### Prerequisitos
- Node.js >= 18
- MongoDB (local o Atlas)
- Google Authenticator o Authy (en tu celular)

### 1. Clonar el repositorio
```bash
git clone <url-repo>
cd project
```

### 2. Configurar el Backend
```bash
cd backend
npm install

# Copiar y editar variables de entorno
cp .env.example .env
# Editar .env con tu URI de MongoDB y JWT_SECRET
```

### 3. Inicializar la Base de Datos
```bash
cd ../database
node init.js
```

### 4. Iniciar el Backend
```bash
cd ../backend
npm run dev
# Servidor en http://localhost:5000
```

### 5. Configurar el Frontend
```bash
cd ../frontend
npm install
npm start
# App en http://localhost:3000
```

---

## Flujo de Autenticación

### Registro
```
Usuario → POST /api/auth/register
         ↓
     Validar email + contraseña (requisitos seguridad)
         ↓
     hash = bcrypt(password, 12 rounds)
         ↓
     secret = speakeasy.generateSecret()
         ↓
     Guardar user{email, hash, twoFA_temp_secret}
         ↓
     Retornar QR code (base64)
         ↓
Usuario escanea QR con Google Authenticator
         ↓
     POST /api/auth/confirm-2fa {userId, token}
         ↓
     Verificar TOTP → activar 2FA permanentemente
```

### Login (2 pasos)
```
PASO 1: POST /api/auth/login {email, password}
         ↓
     ¿Cuenta bloqueada? → 423 "Bloqueada X minutos"
         ↓
     bcrypt.compare(password, hash)
         ↓
     ❌ Incorrecto → incrementar intentos → "Credenciales inválidas"
     ✅ Correcto → emitir preAuthToken (5 min, stage:'pre-2fa')
         ↓
PASO 2: POST /api/auth/verify-2fa {token: "123456"}
        Header: Authorization: Bearer <preAuthToken>
         ↓
     speakeasy.totp.verify(secret, token, window:1)
         ↓
     ❌ Incorrecto → "Código 2FA inválido"
     ✅ Correcto → emitir authToken (30 min) → ACCESO CONCEDIDO
```

---

## Verificación de Integridad

```
SISTEMA A (Emisor):
  contenido = "Hola Sistema B"
  hash = SHA256(contenido)
       = "a3f1c8..."
  enviar → {contenido, hash}

SISTEMA B (Receptor):
  hash_recibido = "a3f1c8..."
  hash_calculado = SHA256(contenido_recibido)

  timingSafeEqual(hash_calculado, hash_recibido)?
    ✅ SÍ → Mensaje ACEPTADO (íntegro)
    ❌ NO → Mensaje RECHAZADO (alterado)
```

---

## API REST — Endpoints

### Autenticación
| Método | Endpoint | Descripción | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register` | Registro de usuario | — |
| POST | `/api/auth/confirm-2fa` | Confirmar setup 2FA | — |
| POST | `/api/auth/login` | Login paso 1 (creds) | — |
| POST | `/api/auth/verify-2fa` | Login paso 2 (2FA) | Pre-Auth JWT |
| GET  | `/api/auth/me` | Info usuario | JWT |

### Mensajes
| Método | Endpoint | Descripción | Auth |
|--------|----------|-------------|------|
| POST | `/api/messages/send` | Sistema A envía mensaje | JWT |
| POST | `/api/messages/receive` | Sistema B verifica | JWT |
| GET  | `/api/messages` | Historial | JWT |
| POST | `/api/messages/hash` | Calcular hash (utilidad) | JWT |

---

## Escenarios de Seguridad

### ✅ Escenario 1: Login exitoso
- Credenciales correctas + código 2FA válido
- Resultado: `200 OK` + JWT token, acceso concedido

### ❌ Escenario 2: Credenciales incorrectas
- Email o contraseña erróneos
- Resultado: `401` + "Credenciales inválidas" (mensaje genérico, sin revelar cuál falló)

### ❌ Escenario 3: 2FA incorrecto
- Credenciales correctas pero código TOTP inválido/expirado
- Resultado: `401` + "Código 2FA inválido o expirado"

### 🔒 Escenario 4: Bloqueo por intentos
- 5 intentos fallidos consecutivos
- Resultado: cuenta bloqueada 15 minutos, `423 Locked`

### ✅ Escenario 5: Mensaje íntegro
- Hash SHA-256 del contenido coincide con el hash recibido
- Resultado: Mensaje ACEPTADO, `integrity_status: "verified"`

### ❌ Escenario 6: Mensaje alterado
- Hash recalculado ≠ hash recibido (mensaje interceptado y modificado)
- Resultado: Mensaje RECHAZADO, `integrity_status: "tampered"`

---

## Decisiones Arquitectónicas y Trade-offs

### bcrypt vs Argon2
**Decisión**: bcrypt con 12 rounds  
**Razón**: Mayor compatibilidad con Node.js, excelente soporte en `bcryptjs`.  
**Trade-off**: Argon2 es más moderno y resistente a ataques de GPU, pero bcrypt sigue siendo seguro y ampliamente auditado.

### TOTP vs SMS/Email 2FA
**Decisión**: TOTP (Google Authenticator compatible)  
**Razón**: No depende de terceros (Twilio, SendGrid), funciona offline, estándar IETF RFC 6238.  
**Trade-off**: El usuario debe tener una app autenticadora; si pierde el dispositivo, necesita mecanismo de recuperación.

### JWT vs Sesiones en servidor
**Decisión**: JWT stateless  
**Razón**: Escalable horizontalmente, no requiere almacenamiento de sesiones.  
**Trade-off**: No se puede invalidar un token antes de expirar; mitigado con expiración corta (30 min) y token pre-auth de 5 min.

### SHA-256 para integridad (no HMAC)
**Decisión**: SHA-256 puro para demostración didáctica  
**Razón**: Ilustra claramente el concepto de hash e integridad.  
**Trade-off**: En producción se usaría HMAC-SHA256 para autenticar también el origen del mensaje (no solo verificar integridad).

### Token pre-2FA separado
**Decisión**: Token de corta duración (5 min) con `stage: 'pre-2fa'`  
**Razón**: Permite el flujo de dos pasos sin exponer al usuario a ventanas de ataque largas.  
**Trade-off**: Agrega complejidad al flujo de autenticación.

---

*Proyecto para Ingeniería de Software II — Seguridad como Atributo de Calidad*
