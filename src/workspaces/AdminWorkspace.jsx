import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import WorkspaceShell from '../components/WorkspaceShell.jsx';
import { useErp } from '../context/ErpContext.jsx';
import { ROLES, ROLE_ORDER } from '../core/rbac.js';
import { formatCurrency } from '../core/whatsapp.js';
import { ShieldCheck, TrendingUp, Users, Settings, FileWarning, ArrowUpRight, Save } from 'lucide-react';

export default function AdminWorkspace() {
  const { state, productSummaries, updateSettings } = useErp();
  const settings = state.settings || {};
  const currency = settings.currencySymbol || 'Bs.';

  const [pharmacyName, setPharmacyName] = useState(settings.pharmacyName || '');
  const [branchName, setBranchName] = useState(settings.branchName || '');
  const [whatsappPhone, setWhatsappPhone] = useState(settings.whatsappPhone || '');
  const [statusMsg, setStatusMsg] = useState('');

  const metrics = useMemo(() => {
    const activeInvoices = (state.invoices || []).filter((i) => i.status === 'EMITIDA');
    const revenue = activeInvoices.reduce((s, i) => s + Number(i.total || 0), 0);
    const cogs = activeInvoices.reduce((s, i) => s + Number(i.cogsTotal || 0), 0);
    const criticalLots = (state.batches || []).filter((b) => {
      if (Number(b.qtyAvailable) <= 0) return false;
      const days = Math.ceil((Date.parse(b.expiresAt) - Date.now()) / (24 * 60 * 60 * 1000));
      return days <= 30;
    }).length;
    const lowStock = productSummaries.filter((p) => p.isLowStock).length;
    return { revenue, margin: revenue - cogs, criticalLots, lowStock, invoicesCount: activeInvoices.length };
  }, [state.invoices, state.batches, productSummaries]);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setStatusMsg('');
    try {
      await updateSettings({ pharmacyName, branchName, whatsappPhone });
      setStatusMsg('Configuración guardada y registrada en audit_logs.');
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  return (
    <WorkspaceShell
      title="Panel Ejecutivo & Control RBAC"
      subtitle="Acceso total de administración, márgenes reales, configuración de WhatsApp comercial y auditoría inmutable."
      badgeText="Acceso Completo"
    >
      <div className="ps-grid-4" style={{ marginBottom: '22px' }}>
        <div className="ps-card">
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Ingresos Emitidos</div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--primary-hover)', marginTop: '4px' }}>
            {formatCurrency(metrics.revenue, currency)}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>{metrics.invoicesCount} facturas activas</div>
        </div>
        <div className="ps-card">
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Margen Bruto Real</div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--success)', marginTop: '4px' }}>
            {formatCurrency(metrics.margin, currency)}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>Solo visible para Admin / Contador</div>
        </div>
        <div className="ps-card">
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Alertas Lotes (&le;30d o vencidos)</div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: metrics.criticalLots > 0 ? 'var(--danger)' : 'var(--success)', marginTop: '4px' }}>
            {metrics.criticalLots} lotes
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>{metrics.lowStock} productos bajo stock mínimo</div>
        </div>
        <div className="ps-card">
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Supervisión Directa</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' }}>
            {ROLE_ORDER.filter((r) => r !== 'admin').map((rk) => (
              <Link key={rk} to={ROLES[rk].workspace} className="ps-btn" style={{ padding: '5px 8px', fontSize: '11.5px' }}>
                {ROLES[rk].shortLabel} <ArrowUpRight size={12} />
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="ps-grid-2" style={{ marginBottom: '22px' }}>
        <section className="ps-card">
          <h2 style={{ fontSize: '17px', fontWeight: 800, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Settings size={18} /> Configuración Comercial y Canal WhatsApp
          </h2>
          <form onSubmit={handleSaveSettings} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600 }}>Nombre Comercial</label>
              <input className="ps-input" value={pharmacyName} onChange={(e) => setPharmacyName(e.target.value)} required />
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600 }}>Sucursal Activa</label>
              <input className="ps-input" value={branchName} onChange={(e) => setBranchName(e.target.value)} required />
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600 }}>Número Oficial WhatsApp (formato E.164 sin +)</label>
              <input className="ps-input" value={whatsappPhone} onChange={(e) => setWhatsappPhone(e.target.value)} placeholder="Ej. 5917XXXXXXX (opcional)" />
            </div>
            {statusMsg && <div style={{ fontSize: '12.5px', color: 'var(--success)', fontWeight: 600 }}>{statusMsg}</div>}
            <button type="submit" className="ps-btn ps-btn-primary">
              <Save size={15} /> Guardar Configuración
            </button>
          </form>
        </section>

        <section className="ps-card">
          <h2 style={{ fontSize: '17px', fontWeight: 800, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Users size={18} /> Personal y Roles Asignados
          </h2>
          <div className="ps-table-wrap">
            <table className="ps-table">
              <thead>
                <tr>
                  <th>Operador</th>
                  <th>Rol</th>
                  <th>Workspace</th>
                </tr>
              </thead>
              <tbody>
                {(state.users || []).map((u) => (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.name}</strong>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>@{u.username}</div>
                    </td>
                    <td>
                      <span className="ps-pill" style={{ background: ROLES[u.role]?.accentBg, color: ROLES[u.role]?.color, fontSize: '11px' }}>
                        {ROLES[u.role]?.shortLabel}
                      </span>
                    </td>
                    <td><code>{ROLES[u.role]?.workspace}</code></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section className="ps-card">
        <h2 style={{ fontSize: '17px', fontWeight: 800, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ShieldCheck size={18} /> Bitácora Inmutable de Auditoría (`audit_logs`)
        </h2>
        <div className="ps-table-wrap">
          <table className="ps-table">
            <thead>
              <tr>
                <th>Fecha / Hora</th>
                <th>Actor (Rol)</th>
                <th>Acción</th>
                <th>Detalle</th>
              </tr>
            </thead>
            <tbody>
              {(state.auditLogs || []).slice(0, 20).map((log) => (
                <tr key={log.id}>
                  <td style={{ whiteSpace: 'nowrap', fontSize: '12px' }}>{new Date(log.createdAt).toLocaleString()}</td>
                  <td><strong>{log.actor}</strong> ({log.role})</td>
                  <td><code>{log.action}</code></td>
                  <td>{log.detail}</td>
                </tr>
              ))}
              {(!state.auditLogs || state.auditLogs.length === 0) && (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    <FileWarning size={15} /> Sin eventos registrados todavía.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div style={{ marginTop: '10px', fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <TrendingUp size={14} /> Cada venta FEFO, anulación, ingreso de lote o cambio de configuración genera un registro trazable.
        </div>
      </section>
    </WorkspaceShell>
  );
}
