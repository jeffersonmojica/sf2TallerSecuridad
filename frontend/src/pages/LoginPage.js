// src/pages/LoginPage.js
import React, { useState } from 'react';
import { authService } from '../services/api';
import { useAuth } from '../utils/AuthContext';

const LoginPage = ({ onGoRegister }) => {
  const { savePreAuth, completeLogin } = useAuth();

  // Paso 1: credenciales | Paso 2: 2FA
  const [step, setStep] = useState(1);
  const [email, setEmail]     = useState('');
  const [password, setPassword] = useState('');
  const [twoFACode, setTwoFACode] = useState('');
  const [preAuthToken, setPreAuthToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // ── PASO 1: Login con email + contraseña ──────────────────────────────────
  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authService.login({ email, password });
      const { preAuthToken: pat } = res.data.data;
      setPreAuthToken(pat);
      savePreAuth(pat, email);
      setStep(2);
    } catch (err) {
      const msg = err.response?.data?.message || 'Error al iniciar sesión';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  // ── PASO 2: Verificar código TOTP ─────────────────────────────────────────
  const handleVerify2FA = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authService.verify2FA(twoFACode, preAuthToken);
      const { token, user } = res.data.data;
      completeLogin(token, user);
    } catch (err) {
      const msg = err.response?.data?.message || 'Código 2FA inválido';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', padding: '24px'
    }}>
      <div className="glass-card fade-in pulse-glow" style={{
        width: '100%', maxWidth: '380px', padding: '40px 36px'
      }}>
        {/* Avatar */}
        <div className="avatar-circle">
          {step === 1 ? '🔐' : '📱'}
        </div>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <h1 style={{ fontSize: '22px', fontWeight: 700, marginBottom: '6px' }}>
            {step === 1 ? (
              <>Bienvenido a <span className="gradient-text">SecureAuth</span></>
            ) : (
              <>Verificación <span className="gradient-text">2FA</span></>
            )}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
            {step === 1
              ? 'Ingresa tus credenciales para continuar'
              : `Ingresa el código de 6 dígitos de tu app autenticadora`}
          </p>
        </div>

        {/* Indicador de pasos */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
          {[1, 2].map(s => (
            <div key={s} style={{
              flex: 1, height: '3px', borderRadius: '2px',
              background: s <= step
                ? 'var(--gradient-main)'
                : 'rgba(255,255,255,0.08)',
              transition: 'all 0.4s ease'
            }} />
          ))}
        </div>

        {/* Error alert */}
        {error && (
          <div className="alert alert-error">
            <span>⚠</span>
            <span>{error}</span>
          </div>
        )}

        {/* ── PASO 1: Formulario de credenciales ── */}
        {step === 1 && (
          <form onSubmit={handleLogin}>
            <div className="input-group">
              <input
                type="email"
                className="form-input"
                placeholder="Email ID"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
              <span className="input-icon" style={{ left: '14px' }}>✉</span>
            </div>

            <div className="input-group" style={{ marginBottom: '20px' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                placeholder="Contraseña"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                style={{ paddingRight: '44px' }}
              />
              <span className="input-icon" style={{ left: '14px' }}>🔒</span>
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute', right: '14px', background: 'none',
                  border: 'none', cursor: 'pointer', color: 'var(--text-muted)',
                  fontSize: '16px', padding: '0'
                }}
              >
                {showPassword ? '🙈' : '👁'}
              </button>
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <><span className="spinner" /> Verificando...</> : 'LOGIN'}
            </button>

            <div style={{
              display: 'flex', justifyContent: 'space-between',
              marginTop: '16px', fontSize: '12px'
            }}>
              <button
                type="button"
                style={{ background: 'none', border: 'none', cursor: 'pointer',
                  color: 'var(--text-secondary)', fontSize: '12px' }}
              >
                Forgot Password?
              </button>
            </div>

            <div className="divider">o</div>

            <button
              type="button"
              className="btn btn-ghost"
              onClick={onGoRegister}
              style={{ textTransform: 'uppercase', letterSpacing: '0.08em' }}
            >
              REGISTER
            </button>
          </form>
        )}

        {/* ── PASO 2: Código TOTP ── */}
        {step === 2 && (
          <form onSubmit={handleVerify2FA}>
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: '8px',
                padding: '8px 14px', borderRadius: '100px',
                background: 'rgba(124,58,237,0.12)',
                border: '1px solid rgba(124,58,237,0.25)',
                fontSize: '12px', color: 'var(--purple-light)', marginBottom: '16px'
              }}>
                <span>✅</span> Credenciales verificadas: {email}
              </div>
            </div>

            <div className="input-group" style={{ marginBottom: '20px' }}>
              <input
                type="text"
                className="form-input otp-input"
                placeholder="000 000"
                value={twoFACode}
                onChange={e => setTwoFACode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                maxLength={6}
                required
                autoComplete="one-time-code"
                autoFocus
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading || twoFACode.length < 6}>
              {loading ? <><span className="spinner" /> Verificando...</> : '🔓 VERIFICAR ACCESO'}
            </button>

            <button
              type="button"
              className="btn btn-ghost"
              style={{ marginTop: '10px' }}
              onClick={() => { setStep(1); setError(''); setTwoFACode(''); }}
            >
              ← Volver
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default LoginPage;
