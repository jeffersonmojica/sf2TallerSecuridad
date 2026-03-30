// src/pages/DashboardPage.js
import React, { useState, useEffect } from 'react';
import { useAuth } from '../utils/AuthContext';
import { messageService } from '../services/api';

const DashboardPage = () => {
  const { user, authToken, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('send');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  // ── Envío de mensajes (Sistema A) ─────────────────────────────────────────
  const [msgContent, setMsgContent] = useState('');
  const [sentMsg, setSentMsg] = useState(null);

  // ── Recepción y verificación (Sistema B) ─────────────────────────────────
  const [recvContent, setRecvContent] = useState('');
  const [recvHash, setRecvHash]       = useState('');
  const [verifyResult, setVerifyResult] = useState(null);

  // ── Historial ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (activeTab === 'history') loadMessages();
  }, [activeTab]);

  const loadMessages = async () => {
    setLoading(true);
    try {
      const res = await messageService.getMessages(authToken);
      setMessages(res.data.data);
    } catch (_) {}
    setLoading(false);
  };

  // ── Enviar mensaje ────────────────────────────────────────────────────────
  const handleSend = async (e) => {
    e.preventDefault();
    setLoading(true); setSentMsg(null);
    try {
      const res = await messageService.sendMessage(msgContent, authToken);
      setSentMsg(res.data.data);
    } catch (err) {
      alert(err.response?.data?.message || 'Error enviando mensaje');
    }
    setLoading(false);
  };

  // ── Copiar al panel de recepción (simula transmisión) ────────────────────
  const loadToReceiver = (integrity = true) => {
    if (!sentMsg) return;
    setRecvContent(sentMsg.content);
    setRecvHash(integrity ? sentMsg.hash : sentMsg.hash.replace(/^../, 'XX')); // altera el hash
    setVerifyResult(null);
    setActiveTab('receive');
  };

  // ── Verificar integridad ──────────────────────────────────────────────────
  const handleVerify = async (e) => {
    e.preventDefault();
    setLoading(true); setVerifyResult(null);
    try {
      const res = await messageService.receiveMessage(
        { content: recvContent, hash: recvHash, messageId: sentMsg?.messageId },
        authToken
      );
      setVerifyResult(res.data);
    } catch (err) {
      alert(err.response?.data?.message || 'Error verificando mensaje');
    }
    setLoading(false);
  };

  const statusColor = (status) => {
    if (!status) return 'var(--text-muted)';
    if (status === 'verified') return 'var(--success)';
    if (status === 'tampered' || status === 'rejected') return 'var(--error)';
    return 'var(--warning)';
  };

  return (
    <div className="app-bg">
      {/* Navbar */}
      <nav className="navbar">
        <div className="nav-brand">
          <div className="nav-logo">🛡</div>
          <span className="gradient-text">SecureAuth</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
            👤 {user?.email}
          </span>
          <span className="badge badge-success">2FA activo</span>
          <button className="btn btn-ghost" onClick={logout} style={{
            width: 'auto', padding: '8px 16px', fontSize: '12px'
          }}>
            Cerrar sesión
          </button>
        </div>
      </nav>

      <div className="page-content" style={{ padding: '32px', maxWidth: '960px', margin: '0 auto' }}>

        {/* Stats */}
        <div className="grid-3" style={{ marginBottom: '28px' }}>
          {[
            { icon: '🔐', label: 'Autenticación', value: '2FA Activo', color: 'var(--success)' },
            { icon: '🔒', label: 'Algoritmo Hash', value: 'SHA-256', color: 'var(--purple-light)' },
            { icon: '🛡', label: 'Tokens', value: 'JWT / TOTP', color: 'var(--orange)' }
          ].map(({ icon, label, value, color }) => (
            <div key={label} className="glass-card stat-card">
              <div style={{ fontSize: '28px', marginBottom: '8px' }}>{icon}</div>
              <div className="stat-number gradient-text" style={{ fontSize: '18px' }}>{value}</div>
              <div className="stat-label">{label}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="tab-nav" style={{ marginBottom: '24px' }}>
          {[
            { key: 'send',    label: 'Sistema A — Enviar',   icon: '📤' },
            { key: 'receive', label: 'Sistema B — Verificar', icon: '📥' },
            { key: 'history', label: 'Historial',             icon: '📋' }
          ].map(t => (
            <button
              key={t.key}
              className={`tab-btn ${activeTab === t.key ? 'active' : ''}`}
              onClick={() => setActiveTab(t.key)}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* ─── TAB: ENVIAR (Sistema A) ─────────────────────────────────────── */}
        {activeTab === 'send' && (
          <div className="glass-card" style={{ padding: '28px' }}>
            <div className="section-title">📤 Sistema A — Preparar y Enviar Mensaje</div>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
              El sistema genera un hash <strong>SHA-256</strong> del mensaje antes de enviarlo.
              Este hash garantiza que el receptor puede verificar que no fue alterado en tránsito.
            </p>

            <form onSubmit={handleSend}>
              <textarea
                className="form-input"
                style={{
                  minHeight: '110px', resize: 'vertical', padding: '14px 16px',
                  lineHeight: 1.6, fontFamily: 'var(--font-main)'
                }}
                placeholder="Escribe el mensaje a enviar..."
                value={msgContent}
                onChange={e => setMsgContent(e.target.value)}
                required
              />
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
                style={{ marginTop: '12px' }}
              >
                {loading ? <><span className="spinner" /> Procesando...</> : '📤 GENERAR HASH Y ENVIAR'}
              </button>
            </form>

            {/* Resultado del envío */}
            {sentMsg && (
              <div style={{ marginTop: '24px' }}>
                <div className="section-title">📦 Paquete generado</div>

                <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
                  <div style={{
                    flex: 1, background: 'rgba(0,0,0,0.25)',
                    border: '1px solid var(--border-glass)',
                    borderRadius: 'var(--radius-md)', padding: '14px'
                  }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                      Contenido
                    </div>
                    <div style={{ fontSize: '14px' }}>{sentMsg.content}</div>
                  </div>
                </div>

                <div style={{
                  background: 'rgba(0,0,0,0.25)', border: '1px solid rgba(124,58,237,0.25)',
                  borderRadius: 'var(--radius-md)', padding: '14px'
                }}>
                  <div style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    marginBottom: '8px'
                  }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                      Hash SHA-256
                    </span>
                    <span className="badge badge-purple">SHA-256</span>
                  </div>
                  <div className="mono" style={{ color: 'var(--purple-light)' }}>
                    {sentMsg.hash}
                  </div>
                </div>

                {/* Botones de escenario */}
                <div className="section-title" style={{ marginTop: '20px' }}>
                  🧪 Simular escenarios de entrega
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    className="btn btn-success"
                    onClick={() => loadToReceiver(true)}
                    style={{ flex: 1 }}
                  >
                    ✅ Mensaje Íntegro
                  </button>
                  <button
                    className="btn btn-danger"
                    onClick={() => loadToReceiver(false)}
                    style={{ flex: 1 }}
                  >
                    ❌ Mensaje Alterado
                  </button>
                </div>
                <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '8px', textAlign: 'center' }}>
                  "Alterado" modifica el hash para simular una intercepción maliciosa
                </p>
              </div>
            )}
          </div>
        )}

        {/* ─── TAB: RECIBIR / VERIFICAR (Sistema B) ────────────────────────── */}
        {activeTab === 'receive' && (
          <div className="glass-card" style={{ padding: '28px' }}>
            <div className="section-title">📥 Sistema B — Verificar Integridad del Mensaje</div>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
              El sistema B recalcula el hash <strong>SHA-256</strong> del contenido recibido
              y lo compara con el hash adjunto. Si coinciden, el mensaje es auténtico.
            </p>

            <form onSubmit={handleVerify}>
              <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                Contenido recibido
              </label>
              <textarea
                className="form-input"
                style={{ minHeight: '90px', resize: 'vertical', padding: '14px 16px', marginBottom: '14px' }}
                placeholder="Contenido del mensaje recibido..."
                value={recvContent}
                onChange={e => setRecvContent(e.target.value)}
                required
              />

              <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                Hash recibido (SHA-256)
              </label>
              <input
                type="text"
                className="form-input mono"
                style={{ marginBottom: '20px', fontSize: '12px' }}
                placeholder="Hash SHA-256 adjunto al mensaje..."
                value={recvHash}
                onChange={e => setRecvHash(e.target.value)}
                required
              />

              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <><span className="spinner" /> Verificando...</> : '🔍 VERIFICAR INTEGRIDAD'}
              </button>
            </form>

            {/* Resultado de verificación */}
            {verifyResult && (
              <div style={{ marginTop: '24px' }}>
                <div className="section-title">📊 Resultado de Verificación</div>

                {/* Banner principal */}
                <div style={{
                  padding: '20px',
                  borderRadius: 'var(--radius-md)',
                  background: verifyResult.accepted
                    ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
                  border: `1px solid ${verifyResult.accepted
                    ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
                  marginBottom: '16px', textAlign: 'center'
                }}>
                  <div style={{ fontSize: '40px', marginBottom: '8px' }}>
                    {verifyResult.accepted ? '✅' : '❌'}
                  </div>
                  <div style={{
                    fontSize: '20px', fontWeight: 700,
                    color: verifyResult.accepted ? '#10B981' : '#EF4444'
                  }}>
                    Mensaje {verifyResult.accepted ? 'ACEPTADO' : 'RECHAZADO'}
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '6px' }}>
                    {verifyResult.data?.detail}
                  </div>
                </div>

                {/* Comparación de hashes */}
                <div style={{ display: 'grid', gap: '12px' }}>
                  <div className="hash-box">
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px', textTransform: 'uppercase' }}>
                      Hash recibido
                    </div>
                    <div className="mono" style={{ color: verifyResult.accepted ? '#6EE7B7' : '#FCA5A5' }}>
                      {verifyResult.data?.receivedHash}
                    </div>
                  </div>
                  <div className="hash-box">
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px', textTransform: 'uppercase' }}>
                      Hash recalculado (SHA-256)
                    </div>
                    <div className="mono" style={{ color: 'var(--purple-light)' }}>
                      {verifyResult.data?.computedHash}
                    </div>
                  </div>
                  <div style={{
                    textAlign: 'center', fontSize: '13px',
                    color: verifyResult.data?.hashMatch ? '#10B981' : '#EF4444',
                    fontWeight: 600
                  }}>
                    {verifyResult.data?.hashMatch
                      ? '✓ Los hashes coinciden — integridad garantizada'
                      : '✗ Los hashes NO coinciden — mensaje alterado'}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ─── TAB: HISTORIAL ────────────────────────────────────────────── */}
        {activeTab === 'history' && (
          <div className="glass-card" style={{ padding: '28px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div className="section-title" style={{ marginBottom: 0 }}>📋 Historial de Mensajes</div>
              <button
                className="btn btn-ghost"
                onClick={loadMessages}
                style={{ width: 'auto', padding: '8px 14px', fontSize: '12px' }}
              >
                🔄 Actualizar
              </button>
            </div>

            {loading && (
              <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                <span className="spinner" style={{ width: '24px', height: '24px' }} />
              </div>
            )}

            {!loading && messages.length === 0 && (
              <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                No hay mensajes registrados aún.
              </div>
            )}

            {messages.map(msg => (
              <div key={msg._id} className="message-item">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <span style={{ fontSize: '13px', fontWeight: 600 }}>{msg.sender} → {msg.receiver}</span>
                    <span className={`badge ${
                      msg.integrity_status === 'verified' ? 'badge-success' :
                      msg.integrity_status === 'tampered' ? 'badge-error' :
                      'badge-warning'
                    }`}>
                      {msg.integrity_status === 'verified' ? '✓ Íntegro' :
                       msg.integrity_status === 'tampered' ? '✗ Alterado' :
                       'Pendiente'}
                    </span>
                  </div>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    {new Date(msg.created_at).toLocaleString('es-CO')}
                  </span>
                </div>
                <div style={{ fontSize: '13px', marginBottom: '8px' }}>{msg.content}</div>
                <div className="hash-box" style={{ marginTop: '0' }}>
                  <span className="mono">{msg.hash}</span>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
};

export default DashboardPage;
