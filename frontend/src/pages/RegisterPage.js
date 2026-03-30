// src/pages/RegisterPage.js
import React, { useState } from 'react';
import { authService } from '../services/api';

const passwordStrength = (pw) => {
  let score = 0;
  if (!pw) return { score: 0, label: '', color: '' };
  if (pw.length >= 10) score++;
  if (pw.length >= 14) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const labels = ['', 'Débil', 'Regular', 'Buena', 'Fuerte', 'Excelente'];
  const colors = ['', '#EF4444', '#F59E0B', '#3B82F6', '#10B981', '#8B5CF6'];
  return { score: Math.min(score, 5), label: labels[Math.min(score, 5)], color: colors[Math.min(score, 5)] };
};

const RegisterPage = ({ onGoLogin }) => {
  // Paso 1: datos | Paso 2: QR / confirmar 2FA
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ email: '', password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [qrData, setQrData] = useState(null); // { qrCode, userId, manualKey }
  const [otpCode, setOtpCode] = useState('');
  const [showPw, setShowPw] = useState(false);

  const strength = passwordStrength(form.password);

  const handleChange = e => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  // ── PASO 1: Registro ──────────────────────────────────────────────────────
  const handleRegister = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    if (form.password !== form.confirmPassword) {
      return setError('Las contraseñas no coinciden');
    }
    setLoading(true);
    try {
      const res = await authService.register(form);
      const { qrCode, userId, manualKey, instruction } = res.data.data;
      setQrData({ qrCode, userId, manualKey });
      setSuccess(instruction);
      setStep(2);
    } catch (err) {
      const data = err.response?.data;
      if (data?.errors?.length) {
        setError(data.errors.join(' • '));
      } else {
        setError(data?.message || 'Error en el registro');
      }
    } finally {
      setLoading(false);
    }
  };

  // ── PASO 2: Confirmar 2FA ─────────────────────────────────────────────────
  const handleConfirm2FA = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    setLoading(true);
    try {
      await authService.confirm2FA({ userId: qrData.userId, token: otpCode });
      setSuccess('✅ ¡2FA activado! Ya puedes iniciar sesión.');
      setStep(3);
    } catch (err) {
      setError(err.response?.data?.message || 'Código inválido');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', padding: '24px'
    }}>
      <div className="glass-card fade-in" style={{
        width: '100%', maxWidth: '420px', padding: '40px 36px'
      }}>
        {/* Avatar */}
        <div className="avatar-circle">
          {step === 1 ? '👤' : step === 2 ? '📲' : '✅'}
        </div>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <h1 style={{ fontSize: '22px', fontWeight: 700, marginBottom: '6px' }}>
            {step === 1 && <><span className="gradient-text">Crear</span> Cuenta</>}
            {step === 2 && <>Configurar <span className="gradient-text">2FA</span></>}
            {step === 3 && <>¡Registro <span className="gradient-text">Completo</span>!</>}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
            {step === 1 && 'Completa los campos para registrarte'}
            {step === 2 && 'Escanea el QR con tu app autenticadora'}
            {step === 3 && 'Tu cuenta está lista y segura'}
          </p>
        </div>

        {/* Pasos */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
          {[1, 2, 3].map(s => (
            <div key={s} style={{
              flex: 1, height: '3px', borderRadius: '2px',
              background: s <= step ? 'var(--gradient-main)' : 'rgba(255,255,255,0.08)',
              transition: 'all 0.4s ease'
            }} />
          ))}
        </div>

        {error && (
          <div className="alert alert-error"><span>⚠</span><span>{error}</span></div>
        )}
        {success && step !== 3 && (
          <div className="alert alert-success"><span>✔</span><span>{success}</span></div>
        )}

        {/* ── PASO 1: Formulario ── */}
        {step === 1 && (
          <form onSubmit={handleRegister}>
            <div className="input-group">
              <input
                type="email" name="email" className="form-input"
                placeholder="Email" value={form.email}
                onChange={handleChange} required autoComplete="email"
              />
              <span className="input-icon">✉</span>
            </div>

            <div className="input-group">
              <input
                type={showPw ? 'text' : 'password'} name="password"
                className="form-input" placeholder="Contraseña (mín. 10 caracteres)"
                value={form.password} onChange={handleChange}
                required style={{ paddingRight: '44px' }}
              />
              <span className="input-icon">🔒</span>
              <button type="button" onClick={() => setShowPw(!showPw)} style={{
                position: 'absolute', right: '14px', background: 'none',
                border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '16px'
              }}>{showPw ? '🙈' : '👁'}</button>
            </div>

            {/* Barra de fortaleza */}
            {form.password && (
              <div style={{ marginBottom: '14px', marginTop: '-8px' }}>
                <div className="strength-bar">
                  <div className="strength-fill" style={{
                    width: `${(strength.score / 5) * 100}%`,
                    background: strength.color
                  }} />
                </div>
                <div style={{ fontSize: '11px', color: strength.color, marginTop: '4px', textAlign: 'right' }}>
                  {strength.label}
                </div>
              </div>
            )}

            <div className="input-group" style={{ marginBottom: '20px' }}>
              <input
                type={showPw ? 'text' : 'password'} name="confirmPassword"
                className="form-input" placeholder="Confirmar contraseña"
                value={form.confirmPassword} onChange={handleChange} required
              />
              <span className="input-icon">🔑</span>
            </div>

            {/* Requisitos */}
            <div style={{
              background: 'rgba(124,58,237,0.06)', border: '1px solid rgba(124,58,237,0.15)',
              borderRadius: 'var(--radius-sm)', padding: '12px 14px', marginBottom: '20px',
              fontSize: '11px', color: 'var(--text-secondary)'
            }}>
              <div style={{ marginBottom: '6px', color: 'var(--text-primary)', fontWeight: 600, fontSize: '12px' }}>
                Requisitos de contraseña:
              </div>
              {[
                ['Mínimo 10 caracteres', form.password.length >= 10],
                ['Al menos una mayúscula', /[A-Z]/.test(form.password)],
                ['Al menos un número', /[0-9]/.test(form.password)],
                ['Las contraseñas coinciden', form.password === form.confirmPassword && form.confirmPassword.length > 0]
              ].map(([label, met]) => (
                <div key={label} style={{
                  display: 'flex', gap: '6px', alignItems: 'center',
                  color: met ? '#6EE7B7' : 'var(--text-muted)', marginBottom: '3px'
                }}>
                  <span>{met ? '✓' : '○'}</span> {label}
                </div>
              ))}
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <><span className="spinner" /> Registrando...</> : 'CREAR CUENTA'}
            </button>

            <div className="divider">¿Ya tienes cuenta?</div>
            <button type="button" className="btn btn-ghost" onClick={onGoLogin}>
              INICIAR SESIÓN
            </button>
          </form>
        )}

        {/* ── PASO 2: QR + confirmación 2FA ── */}
        {step === 2 && qrData && (
          <form onSubmit={handleConfirm2FA}>
            <div style={{ textAlign: 'center', marginBottom: '16px' }}>
              <div className="qr-container">
                <img src={qrData.qrCode} alt="QR 2FA" style={{ display: 'block', width: '180px', height: '180px' }} />
              </div>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '10px' }}>
                Escanea con <strong style={{ color: 'var(--text-primary)' }}>Google Authenticator</strong> o <strong style={{ color: 'var(--text-primary)' }}>Authy</strong>
              </p>

              {/* Clave manual */}
              <details style={{ textAlign: 'left', marginBottom: '16px' }}>
                <summary style={{
                  fontSize: '11px', color: 'var(--text-secondary)', cursor: 'pointer',
                  marginBottom: '8px', listStyle: 'none', display: 'flex', alignItems: 'center', gap: '6px'
                }}>
                  🔑 ¿No puedes escanear? Ver clave manual
                </summary>
                <div className="hash-box">
                  <span className="mono" style={{ fontSize: '12px', color: 'var(--purple-light)', letterSpacing: '0.1em' }}>
                    {qrData.manualKey}
                  </span>
                </div>
              </details>
            </div>

            <div style={{ marginBottom: '8px', fontSize: '13px', color: 'var(--text-secondary)', textAlign: 'center' }}>
              Ingresa el código de 6 dígitos para confirmar:
            </div>
            <div className="input-group" style={{ marginBottom: '20px' }}>
              <input
                type="text" className="form-input otp-input"
                placeholder="000 000" value={otpCode}
                onChange={e => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                maxLength={6} required autoFocus
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading || otpCode.length < 6}>
              {loading ? <><span className="spinner" /> Verificando...</> : '✅ ACTIVAR 2FA'}
            </button>
          </form>
        )}

        {/* ── PASO 3: Éxito ── */}
        {step === 3 && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '64px', marginBottom: '16px' }}>🎉</div>
            <div className="alert alert-success" style={{ textAlign: 'left' }}>
              <span>✔</span>
              <span>Cuenta creada y 2FA activado. Tu cuenta está protegida con autenticación de dos factores.</span>
            </div>
            <button className="btn btn-primary" onClick={onGoLogin} style={{ marginTop: '8px' }}>
              INICIAR SESIÓN
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default RegisterPage;
