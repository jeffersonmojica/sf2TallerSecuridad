// src/utils/AuthContext.js
import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [authToken, setAuthToken] = useState(null);
  const [preAuthToken, setPreAuthToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restaurar sesión al cargar
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    const savedUser = localStorage.getItem('user');
    if (token && savedUser) {
      setAuthToken(token);
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const savePreAuth = (token, email) => {
    setPreAuthToken(token);
    localStorage.setItem('preAuthToken', token);
    localStorage.setItem('preAuthEmail', email);
  };

  const completeLogin = (token, userData) => {
    setAuthToken(token);
    setUser(userData);
    setPreAuthToken(null);
    localStorage.setItem('authToken', token);
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.removeItem('preAuthToken');
    localStorage.removeItem('preAuthEmail');
  };

  const logout = () => {
    setAuthToken(null);
    setUser(null);
    setPreAuthToken(null);
    localStorage.clear();
  };

  return (
    <AuthContext.Provider value={{
      user, authToken, preAuthToken, loading,
      savePreAuth, completeLogin, logout,
      isAuthenticated: !!authToken
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
