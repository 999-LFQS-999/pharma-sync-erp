import { useState } from 'react';
import WorkspaceShell from '../components/WorkspaceShell.jsx';
import { useErp } from '../context/ErpContext.jsx';
import { classifyExpiry } from '../core/fefo.js';
import { formatCurrency } from '../core/whatsapp.js';
import { PackagePlus, Truck, Trash2, ClipboardList } from 'lucide-react';

export default function WarehouseWorkspace() {
  const { state, receiveBatch, receivePurchaseOrder, writeOffExpiredBatch } = useErp();
  const currency = state.settings?.currencySymbol || 'Bs.';

  const [productId, setProductId] = useState(state.products?.[0]?.id || 'p1');
  const [lotCode, setLotCode] = useState('');
  const [expiresAt, setExpiresAt] = useState('2027-09-30');
  const [qty, setQty] = useState('20');
  const [unitCost, setUnitCost] = useState('7.0');
  const [supplier, setSupplier] = useState('Droguería INTI S.A.');
  const [feedback, setFeedback] = useState('');

  const handleReceiveBatch = async (e) => {
    e.preventDefault();
    setFeedback('');
    try {
      await receiveBatch({ productId, lotCode, expiresAt, qty, unitCost, supplier });
      setLotCode('');
      setFeedback('Lote ingresado correctamente y registrado en Kardex.');
    } catch (err) {
      setFeedback(err.message);
    }
  };

  const handleReceivePO = async (poId) => {
    setFeedback('');
    try {
      await receivePurchaseOrder(poId);
      setFeedback(`Orden ${poId} recibida e incorporada al inventario multi-lote.`);
    } catch (err) {
      setFeedback(err.message);
    }
  };

  const handleWriteOff = async (batchId) => {
    setFeedback('');
    try {
      await writeOffExpiredBatch(batchId, 'Baja sanitaria por vencimiento');
      setFeedback('Lote dado de baja en Kardex e historial de auditoría.');
    } catch (err) {
      setFeedback(err.message);
    }
  };

  const activeBatches = (state.batches || []).filter((b) => Number(b.qtyAvailable) > 0);

  return (
    <WorkspaceShell
      title="Almacén, Lotes FEFO y Compras"
      subtitle="Recepción de mercadería por lote y vencimiento, órdenes a droguerías, bajas sanitarias y Kardex inmutable."
      badgeText="Logística & Stock"
    >
      {feedback && (
        <div className="ps-card" style={{ marginBottom: '16px', borderColor: 'var(--primary)', fontWeight: 600, fontSize: '13.5px' }}>
          {feedback}
        </div>
      )}

      <div className="ps-grid-2" style={{ marginBottom: '22px' }}>
        <section className="ps-card">
          <h2 style={{ fontSize: '17px', fontWeight: 800, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <PackagePlus size={18} /> Registrar Nuevo Lote / Ingreso
          </h2>
          <form onSubmit={handleReceiveBatch} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <select className="ps-select" value={productId} onChange={(e) => setProductId(e.target.value)}>
              {(state.products || []).map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
              ))}
            </select>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <input className="ps-input" placeholder="Código de lote (ej. LOT-27Z)" value={lotCode} onChange={(e) => setLotCode(e.target.value)} required />
              <input type="date" className="ps-input" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} required />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <input type="number" min="1" className="ps-input" placeholder="Cantidad" value={qty} onChange={(e) => setQty(e.target.value)} required />
              <input type="number" step="0.1" min="0" className="ps-input" placeholder="Costo unitario" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} required />
            </div>
            <input className="ps-input" placeholder="Droguería / Proveedor" value={supplier} onChange={(e) => setSupplier(e.target.value)} required />
            <button type="submit" className="ps-btn ps-btn-primary">Ingresar Lote al Inventario</button>
          </form>
        </section>

        <section className="ps-card">
          <h2 style={{ fontSize: '17px', fontWeight: 800, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Truck size={18} /> Órdenes de Compra a Droguerías
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {(state.purchaseOrders || []).map((po) => (
              <div key={po.id} style={{ border: '1px solid var(--border)', borderRadius: '10px', padding: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                <div>
                  <strong>{po.id} · {po.productName}</strong>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    {po.supplier} · {po.qty} u. · Lote {po.lotCode} · Total {formatCurrency(po.totalCost, currency)}
                  </div>
                </div>
                {po.status === 'PENDIENTE' ? (
                  <button type="button" className="ps-btn ps-btn-primary" style={{ padding: '7px 11px', fontSize: '12px' }} onClick={() => handleReceivePO(po.id)}>
                    Recibir OC
                  </button>
                ) : (
                  <span className="ps-pill" style={{ background: 'rgba(0, 230, 118, 0.14)', color: 'var(--success)', fontSize: '11px' }}>
                    {po.status}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="ps-card" style={{ marginBottom: '22px' }}>
        <h2 style={{ fontSize: '17px', fontWeight: 800, marginBottom: '12px' }}>
          Lotes Activos en Almacén (Ordenados por Vencimiento)
        </h2>
        <div className="ps-table-wrap">
          <table className="ps-table">
            <thead>
              <tr>
                <th>Lote</th>
                <th>Medicamento</th>
                <th>Vencimiento</th>
                <th>Saldo</th>
                <th>Costo Unit.</th>
                <th>Estado / Baja</th>
              </tr>
            </thead>
            <tbody>
              {[...activeBatches]
                .sort((a, b) => Date.parse(a.expiresAt) - Date.parse(b.expiresAt))
                .map((b) => {
                  const prod = state.products.find((p) => p.id === b.productId);
                  const cls = classifyExpiry(b.expiresAt);
                  const expired = !cls.sellable;
                  return (
                    <tr key={b.id}>
                      <td><code>{b.lotCode}</code></td>
                      <td>{prod?.name || b.productId}</td>
                      <td>{b.expiresAt} ({cls.label})</td>
                      <td><strong>{b.qtyAvailable} u.</strong></td>
                      <td>{formatCurrency(b.unitCost, currency)}</td>
                      <td>
                        {expired ? (
                          <button type="button" className="ps-btn ps-btn-danger" style={{ padding: '5px 9px', fontSize: '11.5px' }} onClick={() => handleWriteOff(b.id)}>
                            <Trash2 size={12} /> Dar de Baja
                          </button>
                        ) : (
                          <span className="ps-pill" style={{ background: 'rgba(0, 229, 255, 0.12)', color: 'var(--primary-hover)', fontSize: '11px' }}>
                            Apto FEFO
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="ps-card">
        <h2 style={{ fontSize: '17px', fontWeight: 800, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ClipboardList size={18} /> Kardex Inmutable de Movimientos
        </h2>
        <div className="ps-table-wrap">
          <table className="ps-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Tipo</th>
                <th>Producto / Lote</th>
                <th>Delta</th>
                <th>Operador / Nota</th>
              </tr>
            </thead>
            <tbody>
              {(state.kardex || []).slice(0, 15).map((k) => (
                <tr key={k.id}>
                  <td style={{ fontSize: '12px' }}>{new Date(k.createdAt).toLocaleString()}</td>
                  <td><code>{k.type}</code></td>
                  <td>{k.productName} (<code>{k.lotCode}</code>)</td>
                  <td style={{ fontWeight: 700, color: k.qtyDelta > 0 ? 'var(--success)' : 'var(--danger)' }}>
                    {k.qtyDelta > 0 ? `+${k.qtyDelta}` : k.qtyDelta}
                  </td>
                  <td style={{ fontSize: '12px' }}>{k.actor} · {k.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </WorkspaceShell>
  );
}
