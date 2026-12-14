import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useErp } from '../context/ErpContext.jsx';
import { ROLES, ROLE_ORDER } from '../core/rbac.js';
import {
  ShieldCheck,
  Store,
  Cpu,
  ArrowRight,
  CheckCircle2,
  Lock,
  Layers,
  Database,
  MessageCircle,
  Sun,
  Moon,
  LogIn,
} from 'lucide-react';

export default function ShowcaseLanding() {
  const { isShowcase, loginWithRole } = useAuth();
  const { theme, toggleTheme, productSummaries } = useErp();
  const navigate = useNavigate();

  const totalValidUnits = productSummaries.reduce((acc, p) => acc + p.validStock, 0);

  const handleLaunchRole = async (roleId) => {
    await loginWithRole(roleId);
    navigate(ROLES[roleId].workspace);
  };

  return (
    <div className="ps-page">
      <header className="ps-topbar">
        <div className="ps-topbar-inner">
          <Link to="/" className="ps-brand">
            <span>Pharma<span className="ps-brand-accent">Sync</span> ERP</span>
            <span className="ps-pill" style={{ background: 'rgba(0, 229, 255, 0.14)', color: '#00E5FF', fontSize: '11px' }}>
              v2.0
            </span>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <Link to="/catalogo" className="ps-btn ps-btn-whatsapp" style={{ padding: '8px 14px' }}>
              <MessageCircle size={15} /> Catálogo Público + WhatsApp
            </Link>
            <Link
              to="/arquitectura"
              className="ps-btn"
              style={{ background: 'transparent', color: '#E2E8F0', borderColor: 'rgba(148, 163, 184, 0.3)' }}
            >
              <Cpu size={15} /> Arquitectura Dual
            </Link>
            {!isShowcase && (
              <Link to="/login" className="ps-btn ps-btn-primary">
                <LogIn size={15} /> Iniciar Sesión
              </Link>
            )}
            <button
              type="button"
              className="ps-btn"
              onClick={toggleTheme}
              style={{ padding: '8px 10px', background: 'transparent', color: '#E2E8F0', borderColor: 'rgba(148, 163, 184, 0.3)' }}
              title="Cambiar tema"
            >
              {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            </button>
          </div>
        </div>
      </header>

      <main className="ps-container">
        <section
          className="ps-card"
          style={{
            background: 'linear-gradient(135deg, #090D16 0%, #0F172A 55%, #083344 100%)',
            color: '#F8FAFC',
            borderColor: 'rgba(0, 229, 255, 0.3)',
            padding: '36px 28px',
            marginBottom: '28px',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '16px' }}>
            <span className="ps-pill" style={{ background: 'rgba(0, 229, 255, 0.18)', color: '#00E5FF' }}>
              <ShieldCheck size={14} /> Arquitectura Centralizada + RBAC Real
            </span>
            <span className="ps-pill" style={{ background: 'rgba(16, 185, 129, 0.18)', color: '#34D399' }}>
              <Database size={14} /> Motor FEFO Multi-Lote + Kardex Inmutable
            </span>
            <span className="ps-pill" style={{ background: 'rgba(37, 211, 102, 0.2)', color: '#4ADE80' }}>
              <Store size={14} /> {productSummaries.length} Medicamentos · {totalValidUnits} u. vigentes
            </span>
          </div>

          <h1 style={{ fontSize: 'clamp(28px, 4vw, 42px)', fontWeight: 800, lineHeight: 1.15, maxWidth: '880px' }}>
            ERP Farmacéutico de Producción con <span style={{ color: '#00E5FF' }}>Ventanas Desacopladas por Rol</span> y Catálogo WhatsApp
          </h1>
          <p style={{ color: '#CBD5E1', marginTop: '14px', maxWidth: '820px', fontSize: '15.5px', lineHeight: 1.65 }}>
            Diseñado bajo arquitectura dual: esta vitrina en <strong>Render.com</strong> permite probar en 1 clic cómo
            cada miembro de la farmacia accede únicamente a su entorno operativo (<em>Admin, Cajero POS, Facturación,
            Regente, Almacén y Contabilidad</em>), mientras el núcleo completo en producción corre sobre{' '}
            <strong>Node.js + Express + PostgreSQL 16 + Docker</strong> con transacciones FEFO y JWT.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '24px' }}>
            <Link to="/catalogo" className="ps-btn ps-btn-whatsapp">
              <MessageCircle size={17} /> Probar Catálogo Cliente → WhatsApp
            </Link>
            <Link
              to="/arquitectura"
              className="ps-btn"
              style={{ background: 'rgba(255,255,255,0.08)', color: '#F8FAFC', borderColor: 'rgba(255,255,255,0.22)' }}
            >
              <Layers size={16} /> Ver Diagrama RBAC y Esquema PostgreSQL
            </Link>
            {!isShowcase && (
              <Link to="/login" className="ps-btn ps-btn-primary">
                <LogIn size={16} /> Acceder con Credenciales
              </Link>
            )}
          </div>
        </section>

        <section style={{ marginBottom: '30px' }}>
          <div style={{ marginBottom: '16px' }}>
            <h2 style={{ fontSize: '22px', fontWeight: 800 }}>
              {isShowcase ? '1. Elige un Rol y Entra Directo a su Ventana Independiente' : '1. Workspaces Independientes por Rol'}
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '4px' }}>
              Cada ruta se carga de forma perezosa (<code>React.lazy</code>) y bloquea accesos cruzados no autorizados.
            </p>
          </div>

          <div className="ps-grid-3">
            {ROLE_ORDER.map((rk) => {
              const role = ROLES[rk];
              return (
                <article
                  key={rk}
                  className="ps-card"
                  style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                      <span className="ps-pill" style={{ background: role.accentBg, color: role.color, borderColor: role.color }}>
                        {role.shortLabel}
                      </span>
                      <code style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{role.workspace}</code>
                    </div>
                    <h3 style={{ fontSize: '17px', fontWeight: 700, marginBottom: '6px' }}>{role.label}</h3>
                    <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: '12px' }}>
                      {role.summary}
                    </p>

                    <div style={{ fontSize: '12.5px', display: 'flex', flexDirection: 'column', gap: '5px', marginBottom: '10px' }}>
                      {role.canList.map((item) => (
                        <div key={item} style={{ display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
                          <CheckCircle2 size={14} style={{ color: 'var(--success)', flexShrink: 0, marginTop: '2px' }} />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>

                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      {role.cannotList.map((item) => (
                        <div key={item} style={{ display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
                          <Lock size={13} style={{ color: 'var(--danger)', flexShrink: 0, marginTop: '2px' }} />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {isShowcase ? (
                    <button
                      type="button"
                      className="ps-btn ps-btn-primary"
                      style={{ width: '100%' }}
                      onClick={() => handleLaunchRole(rk)}
                    >
                      Entrar como {role.shortLabel} <ArrowRight size={15} />
                    </button>
                  ) : (
                    <Link to="/login" className="ps-btn ps-btn-primary" style={{ width: '100%' }}>
                      Iniciar Sesión ({role.shortLabel}) <ArrowRight size={15} />
                    </Link>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        <section className="ps-card" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
          <div style={{ maxWidth: '720px' }}>
            <h2 style={{ fontSize: '19px', fontWeight: 800, marginBottom: '6px' }}>
              2. Flujo para Clientes Externos (Sin Cuentas Internas → Confirmación por WhatsApp)
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '13.5px', lineHeight: 1.55 }}>
              En lugar de crear un panel interno innecesario para pacientes, el sistema expone un catálogo público ligero
              con <strong>existencias vigentes en tiempo real</strong>, precios, indicador de receta médica y carrito que
              compila automáticamente el pedido para confirmarlo directo en el chat oficial de WhatsApp de la farmacia.
            </p>
          </div>
          <Link to="/catalogo" className="ps-btn ps-btn-whatsapp">
            <MessageCircle size={16} /> Abrir Catálogo WhatsApp <ArrowRight size={15} />
          </Link>
        </section>
      </main>
    </div>
  );
}
