// src/App.js
import React, { useState } from 'react';
import { AuthProvider, useAuth } from './utils/AuthContext';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import './styles/global.css';

const AppRouter = () => {
  const { isAuthenticated, loading } = useAuth();
  const [view, setView] = useState('login'); // 'login' | 'register'

  if (loading) {
    return (
      <div className="app-bg" style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh'
      }}>
        <div style={{ textAlign: 'center' }}>
          <span className="spinner" style={{ width: '32px', height: '32px' }} />
          <div style={{ marginTop: '16px', color: 'var(--text-secondary)' }}>Cargando...</div>
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return (
      <div className="app-bg">
        <div className="page-content">
          <DashboardPage />
        </div>
      </div>
    );
  }

  return (
    <div className="app-bg">
      <div className="page-content">
        {view === 'login'
          ? <LoginPage onGoRegister={() => setView('register')} />
          : <RegisterPage onGoLogin={() => setView('login')} />
        }
      </div>
    </div>
  );
};

const App = () => (
  <AuthProvider>
    <AppRouter />
  </AuthProvider>
);

export default App;
