import { useEffect, useMemo, useRef, useState } from 'react';
import WorkspaceShell from '../components/WorkspaceShell.jsx';
import ThermalReceiptModal from '../components/ThermalReceiptModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useErp } from '../context/ErpContext.jsx';
import { formatCurrency } from '../core/whatsapp.js';
import {
  Search,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  Printer,
  WifiOff,
  RefreshCw,
  LockOpen,
  Lock,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

export default function PosWorkspace() {
  const { user } = useAuth();
  const {
    state,
    productSummaries,
    isOnline,
    offlineQueue,
    toggleSimulatedNetwork,
    openShift,
    closeShift,
    createSale,
    syncOfflineQueue,
  } = useErp();

  const currency = state.settings?.currencySymbol || 'Bs.';
  const searchInputRef = useRef(null);

  const [query, setQuery] = useState('');
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState('Consumidor Final');
  const [customerNit, setCustomerNit] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState('Efectivo');
  const [openingCash, setOpeningCash] = useState('250');
  const [declaredCash, setDeclaredCash] = useState('');
  const [showCloseShift, setShowCloseShift] = useState(false);
  const [receiptInvoice, setReceiptInvoice] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const openUserShift = useMemo(
    () =>
      (state.cashShifts || []).find(
        (s) => s.status === 'OPEN' && (s.cashierUsername === user?.username || user?.role === 'admin')
      ),
    [state.cashShifts, user]
  );

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return productSummaries.filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.includes(q)
    );
  }, [productSummaries, query]);

  const cartTotal = cart.reduce((s, item) => s + item.qty * Number(item.salePrice), 0);

  const addToCart = (product) => {
    if (product.validStock <= 0) return;
    setCart((prev) => {
      const ex = prev.find((i) => i.productId === product.id);
      if (ex) {
        if (ex.qty >= product.validStock) return prev;
        return prev.map((i) => (i.productId === product.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { productId: product.id, name: product.name, salePrice: product.salePrice, validStock: product.validStock, qty: 1 }];
    });
  };

  const updateQty = (productId, delta) => {
    setCart((prev) =>
      prev
        .map((i) => {
          if (i.productId !== productId) return i;
          const next = i.qty + delta;
          if (next <= 0) return null;
          return { ...i, qty: Math.min(next, i.validStock) };
        })
        .filter(Boolean)
    );
  };

  const handleCheckout = async () => {
    setFeedback({ type: '', text: '' });
    if (cart.length === 0) return;
    try {
      const res = await createSale({ items: cart, paymentMethod, customerName, customerNit });
      setCart([]);
      if (res.queued) {
        setFeedback({ type: 'warn', text: `Venta encolada offline (${res.offlineSale.id}). Sincroniza al volver la conexión.` });
      } else {
        setReceiptInvoice(res.invoice);
        setFeedback({ type: 'ok', text: `Venta ${res.invoice.id} registrada con descuento automático FEFO.` });
      }
    } catch (err) {
      setFeedback({ type: 'err', text: err.message });
    }
  };

  // Keyboard shortcuts F2 (focus search) & F4 (checkout)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'F2') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'F4') {
        e.preventDefault();
        handleCheckout();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleOpenShift = async (e) => {
    e.preventDefault();
    try {
      await openShift(openingCash);
      setFeedback({ type: 'ok', text: 'Turno de caja abierto correctamente.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err.message });
    }
  };

  const handleCloseShift = async (e) => {
    e.preventDefault();
    try {
      await closeShift(openUserShift.id, declaredCash);
      setShowCloseShift(false);
      setDeclaredCash('');
      setFeedback({ type: 'ok', text: 'Arqueo y cierre de turno registrado en auditoría.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err.message });
    }
  };

  const handleSync = async () => {
    const res = await syncOfflineQueue();
    setFeedback({ type: 'ok', text: `Sincronización completada: ${res.synced} venta(s) procesadas.` });
  };

  return (
    <WorkspaceShell
      title="Mostrador POS (Caja Rápida)"
      subtitle="Atajos: F2 Buscar / Código de barras · F4 Cobrar · Deducción automática FEFO sin acceso a costos de compra."
      badgeText={openUserShift ? `Turno ${openUserShift.id} Abierto` : 'Sin Turno Abierto'}
    >
      <div className="ps-card" style={{ marginBottom: '18px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          {openUserShift ? (
            <>
              <span className="ps-pill" style={{ background: 'rgba(0, 230, 118, 0.14)', color: 'var(--success)' }}>
                <LockOpen size={14} /> Turno {openUserShift.id} · Efectivo esperado: {formatCurrency(openUserShift.expectedCash, currency)}
              </span>
              <span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
                QR: {formatCurrency(openUserShift.qrTotal, currency)} · Tarjeta: {formatCurrency(openUserShift.cardTotal, currency)}
              </span>
            </>
          ) : (
            <form onSubmit={handleOpenShift} style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--warning)' }}>Abrir turno para vender:</span>
              <input
                type="number"
                step="0.5"
                min="0"
                className="ps-input"
                style={{ width: '130px' }}
                value={openingCash}
                onChange={(e) => setOpeningCash(e.target.value)}
              />
              <button type="submit" className="ps-btn ps-btn-primary">
                <LockOpen size={14} /> Abrir Caja
              </button>
            </form>
          )}
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" className="ps-btn" onClick={toggleSimulatedNetwork}>
            <WifiOff size={14} /> {isOnline ? 'Simular Corte de Red' : 'Restaurar Red'}
          </button>
          {offlineQueue.length > 0 && isOnline && (
            <button type="button" className="ps-btn ps-btn-primary" onClick={handleSync}>
              <RefreshCw size={14} /> Sincronizar {offlineQueue.length} Offline
            </button>
          )}
          {openUserShift && (
            <button type="button" className="ps-btn ps-btn-danger" onClick={() => setShowCloseShift(true)}>
              <Lock size={14} /> Cerrar Turno
            </button>
          )}
        </div>
      </div>

      {feedback.text && (
        <div
          className="ps-card"
          style={{
            marginBottom: '16px',
            padding: '12px 16px',
            borderColor: feedback.type === 'err' ? 'var(--danger)' : 'var(--success)',
            color: feedback.type === 'err' ? 'var(--danger)' : 'var(--success)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontWeight: 600,
            fontSize: '13.5px',
          }}
        >
          {feedback.type === 'err' ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.55fr) minmax(300px, 1fr)', gap: '20px', alignItems: 'start' }}>
        <section className="ps-card">
          <div style={{ position: 'relative', marginBottom: '14px' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} />
            <input
              ref={searchInputRef}
              type="text"
              className="ps-input"
              style={{ paddingLeft: '36px' }}
              placeholder="[F2] Buscar por nombre, SKU o escanear código de barras..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="ps-grid-2">
            {filteredProducts.map((p) => {
              const disabled = p.validStock <= 0 || !openUserShift;
              return (
                <div key={p.id} style={{ border: '1px solid var(--border)', borderRadius: '12px', padding: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '14px' }}>{p.name}</div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                      {p.sku} · Stock vigente: <strong>{p.validStock}</strong>
                    </div>
                    <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--primary-hover)', marginTop: '4px' }}>
                      {formatCurrency(p.salePrice, currency)}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="ps-btn ps-btn-primary"
                    style={{ padding: '8px 12px' }}
                    disabled={disabled}
                    onClick={() => addToCart(p)}
                  >
                    <Plus size={15} />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <aside className="ps-card">
          <h2 style={{ fontSize: '17px', fontWeight: 800, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShoppingBag size={18} /> Ticket de Venta Actual
          </h2>

          {cart.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '13px', padding: '14px 0' }}>
              Selecciona productos para cobrar. Al confirmar se asignarán lotes automáticamente por FEFO.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' }}>
              {cart.map((item) => (
                <div key={item.productId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', paddingBottom: '8px', borderBottom: '1px solid var(--border)' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '13px' }}>{item.name}</div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>{formatCurrency(item.qty * item.salePrice, currency)}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <button type="button" className="ps-btn" style={{ padding: '4px 7px' }} onClick={() => updateQty(item.productId, -1)}>
                      <Minus size={12} />
                    </button>
                    <span style={{ minWidth: '20px', textAlign: 'center', fontWeight: 700 }}>{item.qty}</span>
                    <button type="button" className="ps-btn" style={{ padding: '4px 7px' }} onClick={() => updateQty(item.productId, 1)}>
                      <Plus size={12} />
                    </button>
                    <button type="button" className="ps-btn ps-btn-danger" style={{ padding: '4px 7px' }} onClick={() => updateQty(item.productId, -item.qty)}>
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' }}>
            <input className="ps-input" placeholder="Nombre / Razón Social" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
            <input className="ps-input" placeholder="NIT / CI" value={customerNit} onChange={(e) => setCustomerNit(e.target.value)} />
            <select className="ps-select" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
              <option value="Efectivo">Efectivo</option>
              <option value="QR">QR Simple</option>
              <option value="Tarjeta">Tarjeta</option>
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '19px', fontWeight: 800, marginBottom: '12px' }}>
            <span>Total:</span>
            <span style={{ color: 'var(--primary-hover)' }}>{formatCurrency(cartTotal, currency)}</span>
          </div>

          <button
            type="button"
            className="ps-btn ps-btn-primary"
            style={{ width: '100%' }}
            disabled={cart.length === 0 || !openUserShift}
            onClick={handleCheckout}
          >
            <Printer size={16} /> [F4] Cobrar y Emitir Ticket
          </button>
        </aside>
      </div>

      {showCloseShift && openUserShift && (
        <div className="ps-modal-backdrop" role="dialog" aria-modal="true">
          <div className="ps-card" style={{ width: '100%', maxWidth: '400px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '8px' }}>Cierre y Arqueo de Caja</h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '12px' }}>
              Efectivo esperado en sistema: <strong>{formatCurrency(openUserShift.expectedCash, currency)}</strong>
            </p>
            <form onSubmit={handleCloseShift} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input
                type="number"
                step="0.5"
                min="0"
                className="ps-input"
                placeholder="Efectivo contado en caja"
                value={declaredCash}
                onChange={(e) => setDeclaredCash(e.target.value)}
                required
              />
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button type="button" className="ps-btn" onClick={() => setShowCloseShift(false)}>Cancelar</button>
                <button type="submit" className="ps-btn ps-btn-danger">Confirmar Cierre</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ThermalReceiptModal invoice={receiptInvoice} settings={state.settings} onClose={() => setReceiptInvoice(null)} />
    </WorkspaceShell>
  );
}
