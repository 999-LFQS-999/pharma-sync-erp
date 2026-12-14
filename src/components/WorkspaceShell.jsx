import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useErp } from '../context/ErpContext.jsx';
import { ROLES, ROLE_ORDER, canAccessWorkspace } from '../core/rbac.js';
import {
  LogOut,
  Sun,
  Moon,
  RotateCcw,
  ShieldCheck,
  Store,
  Cpu,
  Wifi,
  WifiOff,
  Home,
} from 'lucide-react';

export default function WorkspaceShell({ title, subtitle, badgeText, children }) {
  const { user, isShowcase, loginWithRole, logout } = useAuth();
  const { theme, toggleTheme, isOnline, offlineQueue, resetDemo, state } = useErp();
  const location = useLocation();
  const navigate = useNavigate();

  const roleDef = ROLES[user?.role] || ROLES.admin;

  const handleQuickSwitch = async (nextRole) => {
    const u = await loginWithRole(nextRole);
    navigate(ROLES[u.role].workspace);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navWorkspaces = ROLE_ORDER.map((r) => ROLES[r]).filter((def) =>
    canAccessWorkspace(user?.role, def.workspace)
  );

  return (
    <div className="ps-page">
      {isShowcase && (
        <div className="ps-showcase-ribbon ps-no-print">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span className="ps-pill" style={{ background: 'rgba(0, 229, 255, 0.18)', color: '#00E5FF', borderColor: 'rgba(0, 229, 255, 0.35)' }}>
              <ShieldCheck size={14} />
              MODO VITRINA INTERACTIVA (Render Demo)
            </span>
            <span style={{ color: '#CBD5E1' }}>
              Cambia de rol al instante para probar el desacoplamiento de ventanas:
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <select
              aria-label="Cambiar rol demo"
              className="ps-select"
              style={{ width: 'auto', padding: '5px 10px', fontSize: '12.5px', background: '#0F172A', color: '#F8FAFC', borderColor: '#334155' }}
              value={user?.role || ''}
              onChange={(e) => handleQuickSwitch(e.target.value)}
            >
              {ROLE_ORDER.map((rk) => (
                <option key={rk} value={rk}>
                  {ROLES[rk].label} ({ROLES[rk].workspace})
                </option>
              ))}
            </select>
            <button
              type="button"
              className="ps-btn"
              style={{ padding: '5px 10px', fontSize: '12px', background: '#1E293B', color: '#F8FAFC', borderColor: '#334155' }}
              onClick={() => resetDemo()}
            >
              <RotateCcw size={13} />
              Restaurar Demo
            </button>
          </div>
        </div>
      )}

      <header className="ps-topbar ps-no-print">
        <div className="ps-topbar-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <Link to="/" className="ps-brand">
              <span>Pharma<span className="ps-brand-accent">Sync</span> ERP</span>
            </Link>
            <span
              className="ps-pill"
              style={{ background: roleDef.accentBg, color: roleDef.color, borderColor: roleDef.color }}
            >
              {roleDef.shortLabel}
            </span>
            <span style={{ fontSize: '12px', color: '#94A3B8' }}>
              {state.settings?.branchName}
            </span>
          </div>

          <nav style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {navWorkspaces.map((ws) => {
              const active = location.pathname === ws.workspace;
              return (
                <Link
                  key={ws.workspace}
                  to={ws.workspace}
                  className="ps-btn"
                  style={{
                    padding: '6px 11px',
                    fontSize: '12.5px',
                    background: active ? 'rgba(0, 229, 255, 0.18)' : 'transparent',
                    color: active ? '#00E5FF' : '#CBD5E1',
                    borderColor: active ? '#00E5FF' : 'rgba(148, 163, 184, 0.25)',
                  }}
                >
                  {ws.shortLabel}
                </Link>
              );
            })}
            <Link
              to="/catalogo"
              className="ps-btn"
              style={{ padding: '6px 11px', fontSize: '12.5px', background: 'transparent', color: '#86EFAC', borderColor: 'rgba(37, 211, 102, 0.35)' }}
            >
              <Store size={14} /> Catálogo WhatsApp
            </Link>
            <Link
              to="/arquitectura"
              className="ps-btn"
              style={{ padding: '6px 11px', fontSize: '12.5px', background: 'transparent', color: '#CBD5E1', borderColor: 'rgba(148, 163, 184, 0.25)' }}
            >
              <Cpu size={14} /> Arquitectura
            </Link>
            <span
              className="ps-pill"
              style={{
                background: isOnline ? 'rgba(0, 230, 118, 0.15)' : 'rgba(255, 82, 82, 0.2)',
                color: isOnline ? '#00E676' : '#FF5252',
              }}
              title="Estado de conexión del mostrador"
            >
              {isOnline ? <Wifi size={13} /> : <WifiOff size={13} />}
              {isOnline ? 'En línea' : `Offline (${offlineQueue.length})`}
            </span>
            <button
              type="button"
              className="ps-btn"
              onClick={toggleTheme}
              title="Cambiar tema claro/oscuro"
              style={{ padding: '6px 10px', background: 'transparent', color: '#E2E8F0', borderColor: 'rgba(148, 163, 184, 0.25)' }}
            >
              {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            </button>
            <Link
              to="/"
              className="ps-btn"
              title="Portada del sistema"
              style={{ padding: '6px 10px', background: 'transparent', color: '#E2E8F0', borderColor: 'rgba(148, 163, 184, 0.25)' }}
            >
              <Home size={15} />
            </Link>
            <button
              type="button"
              className="ps-btn ps-btn-danger"
              onClick={handleLogout}
              style={{ padding: '6px 11px', fontSize: '12.5px' }}
            >
              <LogOut size={14} /> Salir
            </button>
          </nav>
        </div>
      </header>

      <main className="ps-container">
        {location.state?.deniedFrom && (
          <div
            className="ps-card ps-no-print"
            style={{
              marginBottom: '18px',
              borderColor: 'var(--danger)',
              background: 'rgba(255, 82, 82, 0.08)',
              color: 'var(--danger)',
              fontWeight: 600,
              fontSize: '13.5px',
            }}
          >
            {location.state.message}
          </div>
        )}

        <div
          className="ps-no-print"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '22px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.02em' }}>{title}</h1>
              {badgeText && (
                <span className="ps-pill" style={{ background: roleDef.accentBg, color: roleDef.color }}>
                  {badgeText}
                </span>
              )}
            </div>
            {subtitle && <p style={{ color: 'var(--text-muted)', marginTop: '4px', fontSize: '14px' }}>{subtitle}</p>}
          </div>
          <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
            Operador: <strong style={{ color: 'var(--text-main)' }}>{user?.name}</strong> (@{user?.username})
          </div>
        </div>

        {children}
      </main>
    </div>
  );
}
