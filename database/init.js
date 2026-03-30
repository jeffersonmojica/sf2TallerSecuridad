// database/init.js
// Script de inicialización de MongoDB
// Ejecutar con: node database/init.js

require('dotenv').config({ path: __dirname + '/../backend/.env' });

const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('❌ MONGODB_URI no encontrada en backend/.env');
  process.exit(1);
}

console.log('✅ URI cargada:', MONGODB_URI.substring(0, 40) + '...');

const initDB = async () => {
  try {
    console.log('🔌 Conectando a MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Conectado a MongoDB');

    const db = mongoose.connection.db;

    // Crear colección users con validación
    try {
      await db.createCollection('users', {
        validator: {
          $jsonSchema: {
            bsonType: 'object',
            required: ['email', 'password_hash'],
            properties: {
              email: {
                bsonType: 'string',
                description: 'Email del usuario - obligatorio'
              },
              password_hash: {
                bsonType: 'string',
                description: 'Hash bcrypt de la contraseña - obligatorio'
              },
              twoFA_secret: {
                bsonType: ['string', 'null'],
                description: 'Secreto TOTP para 2FA'
              },
              login_attempts: {
                bsonType: 'int',
                minimum: 0,
                maximum: 10
              }
            }
          }
        }
      });
      console.log('✅ Colección "users" creada');
    } catch (e) {
      if (e.code === 48) {
        console.log('ℹ️  Colección "users" ya existe');
      } else {
        throw e;
      }
    }

    // Crear colección messages
    try {
      await db.createCollection('messages');
      console.log('✅ Colección "messages" creada');
    } catch (e) {
      if (e.code === 48) {
        console.log('ℹ️  Colección "messages" ya existe');
      } else {
        throw e;
      }
    }

    // Crear índices
    const users = db.collection('users');
    await users.createIndex({ email: 1 }, { unique: true });
    await users.createIndex({ lock_until: 1 }, { expireAfterSeconds: 0, sparse: true });
    console.log('✅ Índices de "users" creados');

    const messages = db.collection('messages');
    await messages.createIndex({ created_at: -1 });
    console.log('✅ Índices de "messages" creados');

    console.log('\n🎉 Base de datos inicializada correctamente\n');

  } catch (error) {
    console.error('❌ Error inicializando BD:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Desconectado de MongoDB');
  }
};

initDB();