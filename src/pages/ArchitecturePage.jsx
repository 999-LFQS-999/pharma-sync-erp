import { Link } from 'react-router-dom';
import { ROLES, ROLE_ORDER } from '../core/rbac.js';
import { ArrowLeft, Database, Layers, ShieldCheck, Server, Container } from 'lucide-react';

export default function ArchitecturePage() {
  return (
    <div className="ps-page">
      <header className="ps-topbar">
        <div className="ps-topbar-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Link to="/" className="ps-btn" style={{ padding: '6px 10px', background: 'transparent', color: '#E2E8F0', borderColor: 'rgba(148, 163, 184, 0.3)' }}>
              <ArrowLeft size={15} /> Volver
            </Link>
            <span className="ps-brand">
              Arquitectura <span className="ps-brand-accent">PharmaSync ERP v2.0</span>
            </span>
          </div>
          <Link to="/catalogo" className="ps-btn ps-btn-whatsapp" style={{ padding: '7px 14px' }}>
            Catálogo WhatsApp
          </Link>
        </div>
      </header>

      <main className="ps-container">
        <div className="ps-card" style={{ marginBottom: '22px' }}>
          <h1 style={{ fontSize: '26px', fontWeight: 800, marginBottom: '8px' }}>
            Arquitectura Dual: Vitrina en Render + Núcleo Completo de Producción
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', lineHeight: 1.6 }}>
            El sistema separa claramente las responsabilidades de negocio mediante un patrón <strong>Repository / DataAdapter</strong>,
            rutas perezosas (<code>React.lazy</code>) por rol, catálogo externo sin cuentas dirigido a WhatsApp y una API
            de producción en <code>server/</code> con <strong>Node.js + Express + PostgreSQL 16 + JWT + RBAC</strong>.
          </p>
        </div>

        <div className="ps-grid-3" style={{ marginBottom: '24px' }}>
          <div className="ps-card">
            <Layers size={22} style={{ color: 'var(--primary-hover)', marginBottom: '8px' }} />
            <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '6px' }}>1. Centralizado vs. Desacoplado</h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.55 }}>
              La verdad financiera, los lotes FEFO y el Kardex viven <strong>centralizados en PostgreSQL</strong>, mientras cada
              estación operativa descarga únicamente su ventana y el mostrador soporta cola <em>offline-first</em> ante cortes de red.
            </p>
          </div>
          <div className="ps-card">
            <Server size={22} style={{ color: '#10B981', marginBottom: '8px' }} />
            <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '6px' }}>2. API Express + Transacciones SQL</h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.55 }}>
              Cada venta ejecuta <code>BEGIN ... SELECT FOR UPDATE</code> sobre <code>product_batches</code> ordenado por{' '}
              <code>expires_at ASC</code>, impidiendo sobreventa concurrente o despacho de medicamentos vencidos.
            </p>
          </div>
          <div className="ps-card">
            <Container size={22} style={{ color: '#A855F7', marginBottom: '8px' }} />
            <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '6px' }}>3. Despliegue Render + Docker</h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.55 }}>
              En <code>VITE_APP_MODE=showcase</code> corre como Static Site en <code>render.yaml</code>; en farmacia real
              levanta <code>postgres:16-alpine</code> + <code>api</code> + <code>web</code> con <code>docker compose up -d</code>.
            </p>
          </div>
        </div>

        <section className="ps-card" style={{ marginBottom: '24px' }}>
          <h2 style={{ fontSize: '19px', fontWeight: 800, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={19} /> Matriz Oficial de Roles y Ventanas (RBAC)
          </h2>
          <div className="ps-table-wrap">
            <table className="ps-table">
              <thead>
                <tr>
                  <th>Rol</th>
                  <th>Ruta / Chunk</th>
                  <th>Capacidades Autorizadas</th>
                  <th>Restricciones Estrictas</th>
                </tr>
              </thead>
              <tbody>
                {ROLE_ORDER.map((rk) => {
                  const r = ROLES[rk];
                  return (
                    <tr key={rk}>
                      <td><strong>{r.label}</strong></td>
                      <td><code>{r.workspace}</code></td>
                      <td>{r.canList.join(' · ')}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{r.cannotList.join(' · ')}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="ps-card">
          <h2 style={{ fontSize: '19px', fontWeight: 800, marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Database size={19} /> Modelo Relacional PostgreSQL (`server/db/schema.sql`)
          </h2>
          <p style={{ fontSize: '13.5px', color: 'var(--text-muted)', lineHeight: 1.6 }}>
            Tablas normalizadas: <code>users</code> · <code>pharmacy_settings</code> · <code>products</code> ·{' '}
            <code>product_batches</code> (lote, vencimiento, costo unitario, saldo) · <code>cash_shifts</code> ·{' '}
            <code>sales</code> · <code>sale_items</code> · <code>invoices</code> · <code>purchase_orders</code> ·{' '}
            <code>stock_movements</code> (Kardex) · <code>audit_logs</code> (bitácora inmutable de acciones críticas).
          </p>
        </section>
      </main>
    </div>
  );
}
