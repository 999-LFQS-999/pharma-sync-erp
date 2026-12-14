import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLES, ROLE_ORDER, getDefaultRouteForRole } from '../core/rbac.js';
import { KeyRound, ShieldAlert, ArrowLeft, Sparkles } from 'lucide-react';

export default function LoginPage() {
  const { isShowcase, loginWithCredentials, loginWithRole } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await loginWithCredentials(username, password);
      navigate(getDefaultRouteForRole(user.role), { replace: true });
    } catch (err) {
      setError(err.message || 'Error de autenticación.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickRole = async (roleId) => {
    const user = await loginWithRole(roleId);
    navigate(getDefaultRouteForRole(user.role), { replace: true });
  };

  return (
    <div className="ps-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div className="ps-card" style={{ width: '100%', maxWidth: '460px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <Link to="/" className="ps-btn" style={{ padding: '6px 10px', fontSize: '12.5px' }}>
            <ArrowLeft size={14} /> Portada
          </Link>
          <span className="ps-pill" style={{ background: 'rgba(0, 229, 255, 0.14)', color: 'var(--primary-hover)' }}>
            {isShowcase ? 'Modo Vitrina' : 'Modo Producción'}
          </span>
        </div>

        <h1 style={{ fontSize: '24px', fontWeight: 800, marginBottom: '4px' }}>
          Pharma<span style={{ color: 'var(--primary-hover)' }}>Sync</span> ERP
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '13.5px', marginBottom: '20px' }}>
          Acceso restringido a personal interno de farmacia según matriz RBAC.
        </p>

        {error && (
          <div className="ps-card" style={{ marginBottom: '16px', padding: '10px 12px', borderColor: 'var(--danger)', color: 'var(--danger)', display: 'flex', gap: '8px', alignItems: 'center', fontSize: '13px' }}>
            <ShieldAlert size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '5px' }}>Usuario</label>
            <input
              type="text"
              className="ps-input"
              placeholder="Ej: admin, cajero, regente..."
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '5px' }}>Contraseña</label>
            <input
              type="password"
              className="ps-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required={!isShowcase}
            />
          </div>
          <button type="submit" className="ps-btn ps-btn-primary" disabled={loading}>
            <KeyRound size={15} /> {loading ? 'Verificando...' : 'Ingresar a mi Workspace'}
          </button>
        </form>

        {isShowcase && (
          <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
            <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Sparkles size={14} /> Acceso rápido Demo (solo en Vitrina):
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {ROLE_ORDER.map((rk) => (
                <button
                  key={rk}
                  type="button"
                  className="ps-btn"
                  style={{ padding: '6px 10px', fontSize: '12px' }}
                  onClick={() => handleQuickRole(rk)}
                >
                  {ROLES[rk].shortLabel}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
