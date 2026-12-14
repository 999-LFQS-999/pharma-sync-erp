import { useMemo, useState } from 'react';
import WorkspaceShell from '../components/WorkspaceShell.jsx';
import ThermalReceiptModal from '../components/ThermalReceiptModal.jsx';
import { useErp } from '../context/ErpContext.jsx';
import { formatCurrency } from '../core/whatsapp.js';
import { Search, Printer, Ban, Download } from 'lucide-react';

export default function BillingWorkspace() {
  const { state, voidInvoice } = useErp();
  const currency = state.settings?.currencySymbol || 'Bs.';

  const [query, setQuery] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [voidTarget, setVoidTarget] = useState(null);
  const [voidReason, setVoidReason] = useState('');
  const [feedback, setFeedback] = useState('');

  const filteredInvoices = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (state.invoices || []).filter(
      (i) =>
        !q ||
        i.id.toLowerCase().includes(q) ||
        i.number.toLowerCase().includes(q) ||
        i.customerName.toLowerCase().includes(q)
    );
  }, [state.invoices, query]);

  const handleVoidConfirm = async (e) => {
    e.preventDefault();
    setFeedback('');
    try {
      await voidInvoice(voidTarget.id, voidReason);
      setFeedback(`Factura ${voidTarget.id} anulada y registrada en audit_logs.`);
      setVoidTarget(null);
      setVoidReason('');
    } catch (err) {
      setFeedback(err.message);
    }
  };

  const handleExportCsv = () => {
    const headers = ['ID', 'Numero', 'Fecha', 'Cliente', 'NIT', 'Metodo', 'Subtotal', 'IVA', 'Total', 'Estado'];
    const rows = filteredInvoices.map((i) => [
      i.id,
      i.number,
      i.createdAt,
      `"${i.customerName}"`,
      i.customerNit,
      i.paymentMethod,
      i.subtotal,
      i.tax,
      i.total,
      i.status,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'libro_facturas_pharmasync.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <WorkspaceShell
      title="Facturación & Caja Fiscal"
      subtitle="Control de comprobantes emitidos, reimpresión térmica 80mm, anulación auditable con motivo obligatorio y exportación CSV."
      badgeText="Módulo Fiscal"
    >
      <div className="ps-card" style={{ marginBottom: '18px', display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 260px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} />
          <input
            className="ps-input"
            style={{ paddingLeft: '36px' }}
            placeholder="Buscar factura por número, ID o cliente..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <button type="button" className="ps-btn ps-btn-primary" onClick={handleExportCsv}>
          <Download size={15} /> Exportar Libro CSV
        </button>
      </div>

      {feedback && (
        <div className="ps-card" style={{ marginBottom: '14px', borderColor: 'var(--primary)', fontWeight: 600, fontSize: '13px' }}>
          {feedback}
        </div>
      )}

      <section className="ps-card">
        <div className="ps-table-wrap">
          <table className="ps-table">
            <thead>
              <tr>
                <th>Factura</th>
                <th>Fecha</th>
                <th>Cliente / NIT</th>
                <th>Pago</th>
                <th>IVA (13%)</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredInvoices.map((inv) => (
                <tr key={inv.id}>
                  <td>
                    <strong>{inv.id}</strong>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{inv.number}</div>
                  </td>
                  <td style={{ fontSize: '12px' }}>{new Date(inv.createdAt).toLocaleString()}</td>
                  <td>{inv.customerName} ({inv.customerNit})</td>
                  <td>{inv.paymentMethod}</td>
                  <td>{formatCurrency(inv.tax, currency)}</td>
                  <td><strong>{formatCurrency(inv.total, currency)}</strong></td>
                  <td>
                    <span
                      className="ps-pill"
                      style={{
                        fontSize: '11px',
                        background: inv.status === 'ANULADA' ? 'rgba(255, 82, 82, 0.14)' : 'rgba(0, 230, 118, 0.14)',
                        color: inv.status === 'ANULADA' ? 'var(--danger)' : 'var(--success)',
                      }}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td style={{ display: 'flex', gap: '6px' }}>
                    <button type="button" className="ps-btn" style={{ padding: '6px 10px', fontSize: '12px' }} onClick={() => setSelectedInvoice(inv)}>
                      <Printer size={13} /> Ticket
                    </button>
                    {inv.status !== 'ANULADA' && (
                      <button type="button" className="ps-btn ps-btn-danger" style={{ padding: '6px 10px', fontSize: '12px' }} onClick={() => setVoidTarget(inv)}>
                        <Ban size={13} /> Anular
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {voidTarget && (
        <div className="ps-modal-backdrop" role="dialog" aria-modal="true">
          <div className="ps-card" style={{ width: '100%', maxWidth: '420px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '6px' }}>Anular Factura {voidTarget.id}</h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '12px' }}>
              Esta acción es irreversible y queda registrada con usuario y fecha en auditoría.
            </p>
            <form onSubmit={handleVoidConfirm} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input
                className="ps-input"
                placeholder="Motivo obligatorio de anulación (mín. 5 caracteres)"
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                required
              />
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button type="button" className="ps-btn" onClick={() => setVoidTarget(null)}>Cancelar</button>
                <button type="submit" className="ps-btn ps-btn-danger">Confirmar Anulación</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ThermalReceiptModal invoice={selectedInvoice} settings={state.settings} onClose={() => setSelectedInvoice(null)} />
    </WorkspaceShell>
  );
}
