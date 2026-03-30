// src/services/api.js
// Servicio de comunicación con el backend

import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Interceptor: añadir token JWT automáticamente
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken') || localStorage.getItem('preAuthToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor: manejar respuestas y errores globales
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expirado o inválido
      localStorage.removeItem('authToken');
      localStorage.removeItem('preAuthToken');
      localStorage.removeItem('user');
    }
    return Promise.reject(error);
  }
);

// ─── AUTH SERVICE ────────────────────────────────────────────────────────────

export const authService = {
  register: (data) => api.post('/auth/register', data),
  confirm2FA: (data) => api.post('/auth/confirm-2fa', data),
  login: (data) => api.post('/auth/login', data),
  verify2FA: (token, preAuthToken) =>
    api.post('/auth/verify-2fa', { token }, {
      headers: { Authorization: `Bearer ${preAuthToken}` }
    }),
  getMe: (authToken) =>
    api.get('/auth/me', {
      headers: { Authorization: `Bearer ${authToken}` }
    })
};

// ─── MESSAGE SERVICE ─────────────────────────────────────────────────────────

export const messageService = {
  sendMessage: (content, authToken) =>
    api.post('/messages/send', { content }, {
      headers: { Authorization: `Bearer ${authToken}` }
    }),
  receiveMessage: (data, authToken) =>
    api.post('/messages/receive', data, {
      headers: { Authorization: `Bearer ${authToken}` }
    }),
  getMessages: (authToken) =>
    api.get('/messages', {
      headers: { Authorization: `Bearer ${authToken}` }
    }),
  computeHash: (content, authToken) =>
    api.post('/messages/hash', { content }, {
      headers: { Authorization: `Bearer ${authToken}` }
    })
};

export default api;
