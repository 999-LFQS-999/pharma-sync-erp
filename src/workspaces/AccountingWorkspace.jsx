import { useMemo } from 'react';
import WorkspaceShell from '../components/WorkspaceShell.jsx';
import { useErp } from '../context/ErpContext.jsx';
import { formatCurrency } from '../core/whatsapp.js';
import { Calculator, Download, Lock } from 'lucide-react';

export default function AccountingWorkspace() {
  const { state, productSummaries } = useErp();
  const currency = state.settings?.currencySymbol || 'Bs.';

  const summary = useMemo(() => {
    const active = (state.invoices || []).filter((i) => i.status === 'EMITIDA');
    const grossSales = active.reduce((s, i) => s + Number(i.total || 0), 0);
    const taxDebit = active.reduce((s, i) => s + Number(i.tax || 0), 0);
    const cogs = active.reduce((s, i) => s + Number(i.cogsTotal || 0), 0);
    const voidedCount = (state.invoices || []).filter((i) => i.status === 'ANULADA').length;
    const inventoryValuation = productSummaries.reduce(
      (s, p) => s + p.validStock * p.avgUnitCost,
      0
    );
    return {
      grossSales,
      taxDebit,
      cogs,
      netProfit: grossSales - taxDebit - cogs,
      voidedCount,
      inventoryValuation,
    };
  }, [state.invoices, productSummaries]);

  const handleExportSummary = () => {
    const headers = ['SKU', 'Producto', 'StockVigente', 'CostoPromedio', 'PrecioVenta', 'MargenUnitario'];
    const rows = productSummaries.map((p) => [
      p.sku,
      `"${p.name}"`,
      p.validStock,
      p.avgUnitCost.toFixed(2),
      p.salePrice.toFixed(2),
      (p.salePrice - p.avgUnitCost).toFixed(2),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'contabilidad_margenes_pharmasync.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <WorkspaceShell
      title="Contabilidad, Impuestos y Arqueos"
      subtitle="Vista financiera consolidada de solo lectura operativa: débito fiscal IVA, costo de ventas (COGS), cierres de caja y valoración."
      badgeText="Solo Lectura Operativa"
    >
      <div className="ps-grid-4" style={{ marginBottom: '22px' }}>
        <div className="ps-card">
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Ventas Brutas Activas</div>
          <div style={{ fontSize: '23px', fontWeight: 800, color: 'var(--primary-hover)' }}>{formatCurrency(summary.grossSales, currency)}</div>
        </div>
        <div className="ps-card">
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Débito Fiscal IVA (13%)</div>
          <div style={{ fontSize: '23px', fontWeight: 800, color: '#EC4899' }}>{formatCurrency(summary.taxDebit, currency)}</div>
        </div>
        <div className="ps-card">
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Utilidad Bruta (neta de IVA/COGS)</div>
          <div style={{ fontSize: '23px', fontWeight: 800, color: 'var(--success)' }}>{formatCurrency(summary.netProfit, currency)}</div>
        </div>
        <div className="ps-card">
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Valoración Stock Vigente</div>
          <div style={{ fontSize: '23px', fontWeight: 800 }}>{formatCurrency(summary.inventoryValuation, currency)}</div>
        </div>
      </div>

      <section className="ps-card" style={{ marginBottom: '22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '10px' }}>
          <h2 style={{ fontSize: '17px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calculator size={18} /> Análisis de Márgenes por Producto
          </h2>
          <button type="button" className="ps-btn ps-btn-primary" onClick={handleExportSummary}>
            <Download size={14} /> Exportar Rentabilidad CSV
          </button>
        </div>

        <div className="ps-table-wrap">
          <table className="ps-table">
            <thead>
              <tr>
                <th>Producto</th>
                <th>Stock Vigente</th>
                <th>Costo Prom. FEFO</th>
                <th>Precio Venta</th>
                <th>Margen Unitario</th>
              </tr>
            </thead>
            <tbody>
              {productSummaries.map((p) => {
                const margin = Number(p.salePrice) - Number(p.avgUnitCost);
                return (
                  <tr key={p.id}>
                    <td><strong>{p.name}</strong></td>
                    <td>{p.validStock} u.</td>
                    <td>{formatCurrency(p.avgUnitCost, currency)}</td>
                    <td>{formatCurrency(p.salePrice, currency)}</td>
                    <td style={{ fontWeight: 700, color: 'var(--success)' }}>{formatCurrency(margin, currency)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="ps-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h2 style={{ fontSize: '17px', fontWeight: 800 }}>Conciliación de Cierres de Caja por Turno</h2>
          <span className="ps-pill" style={{ background: 'rgba(148, 163, 184, 0.14)', color: 'var(--text-muted)', fontSize: '11.5px' }}>
            <Lock size={12} /> Auditoría Solo Lectura
          </span>
        </div>
        <div className="ps-table-wrap">
          <table className="ps-table">
            <thead>
              <tr>
                <th>Turno</th>
                <th>Cajero</th>
                <th>Apertura</th>
                <th>Efectivo Esperado</th>
                <th>Efectivo Declarado</th>
                <th>QR / Tarjeta</th>
                <th>Diferencia</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {(state.cashShifts || []).map((s) => (
                <tr key={s.id}>
                  <td><code>{s.id}</code></td>
                  <td>{s.cashierName}</td>
                  <td>{formatCurrency(s.openingAmount, currency)}</td>
                  <td>{formatCurrency(s.expectedCash, currency)}</td>
                  <td>{s.declaredCash !== null ? formatCurrency(s.declaredCash, currency) : '—'}</td>
                  <td>{formatCurrency(Number(s.qrTotal || 0) + Number(s.cardTotal || 0), currency)}</td>
                  <td style={{ fontWeight: 700, color: s.difference === 0 ? 'var(--success)' : 'var(--warning)' }}>
                    {s.difference !== null ? formatCurrency(s.difference, currency) : 'En curso'}
                  </td>
                  <td><code>{s.status}</code></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </WorkspaceShell>
  );
}
