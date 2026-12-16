import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useErp } from '../context/ErpContext.jsx';
import { buildWhatsAppOrderMessage, buildWhatsAppUrl, formatCurrency } from '../core/whatsapp.js';
import {
  MessageCircle,
  ShoppingCart,
  Search,
  Plus,
  Minus,
  Trash2,
  Copy,
  Check,
  AlertCircle,
  ArrowLeft,
  Sun,
  Moon,
  Pill,
} from 'lucide-react';

export default function PublicCatalogPage() {
  const { productSummaries, state, theme, toggleTheme } = useErp();
  const settings = state.settings || {};
  const currency = settings.currencySymbol || 'Bs.';

  const [query, setQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState('Todas');
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [customerNote, setCustomerNote] = useState('');
  const [copied, setCopied] = useState(false);

  const categories = useMemo(() => {
    const cats = new Set(productSummaries.map((p) => p.category));
    return ['Todas', ...Array.from(cats)];
  }, [productSummaries]);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return productSummaries.filter((p) => {
      const catMatch = selectedCat === 'Todas' || p.category === selectedCat;
      const textMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.activeIngredient.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [productSummaries, query, selectedCat]);

  const addToCart = (product) => {
    if (product.validStock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        if (existing.qty >= product.validStock) return prev;
        return prev.map((i) => (i.id === product.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { ...product, qty: 1 }];
    });
  };

  const updateQty = (id, delta, maxStock) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id !== id) return item;
          const nextQty = item.qty + delta;
          if (nextQty <= 0) return null;
          return { ...item, qty: Math.min(nextQty, maxStock) };
        })
        .filter(Boolean)
    );
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.qty * Number(item.salePrice), 0);
  const waMessage = useMemo(
    () =>
      buildWhatsAppOrderMessage({
        items: cart,
        pharmacyName: settings.pharmacyName,
        customerName,
        customerNote,
        currencySymbol: currency,
      }),
    [cart, settings.pharmacyName, customerName, customerNote, currency]
  );

  const waUrl = useMemo(() => buildWhatsAppUrl(settings.whatsappPhone, waMessage), [settings.whatsappPhone, waMessage]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(waMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  return (
    <div className="ps-page">
      <header className="ps-topbar">
        <div className="ps-topbar-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Link to="/" className="ps-btn" style={{ padding: '6px 10px', background: 'transparent', color: '#E2E8F0', borderColor: 'rgba(148, 163, 184, 0.3)' }}>
              <ArrowLeft size={15} /> Vitrina ERP
            </Link>
            <div className="ps-brand">
              <span>{settings.pharmacyName || 'PharmaSync'}</span>
              <span className="ps-pill" style={{ background: 'rgba(37, 211, 102, 0.2)', color: '#4ADE80', fontSize: '11px' }}>
                Pedidos WhatsApp
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '12.5px', color: '#CBD5E1' }}>
              {String(settings.whatsappPhone || '').replace(/\D+/g, '')
                ? `Stock vigente actualizado · WhatsApp: +${String(settings.whatsappPhone).replace(/\D+/g, '')}`
                : 'Stock vigente actualizado · WhatsApp: Configurable desde Admin'}
            </span>
            <button
              type="button"
              className="ps-btn"
              onClick={toggleTheme}
              style={{ padding: '6px 10px', background: 'transparent', color: '#E2E8F0', borderColor: 'rgba(148, 163, 184, 0.3)' }}
            >
              {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            </button>
          </div>
        </div>
      </header>

      <main className="ps-container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.7fr) minmax(300px, 1fr)',
            gap: '22px',
            alignItems: 'start',
          }}
        >
          <section>
            <div className="ps-card" style={{ marginBottom: '18px' }}>
              <h1 style={{ fontSize: '23px', fontWeight: 800, marginBottom: '6px' }}>
                Catálogo Público &amp; Consulta de Existencias
              </h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '13.5px', marginBottom: '14px' }}>
                Sin registro de clientes: revisa precios y existencias vigentes en tiempo real, arma tu carrito y envía el
                pedido estructurado directo a nuestro WhatsApp oficial.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                <div style={{ position: 'relative', flex: '1 1 240px' }}>
                  <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    className="ps-input"
                    style={{ paddingLeft: '36px' }}
                    placeholder="Buscar medicamento, principio activo o SKU..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </div>
                <select
                  className="ps-select"
                  style={{ width: 'auto', minWidth: '170px' }}
                  value={selectedCat}
                  onChange={(e) => setSelectedCat(e.target.value)}
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="ps-grid-2">
              {filteredProducts.map((p) => {
                const out = p.validStock <= 0;
                const inCart = cart.find((c) => c.id === p.id);
                return (
                  <article key={p.id} className="ps-card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                      <img
                        src={p.image}
                        alt={p.name}
                        style={{ width: '68px', height: '68px', objectFit: 'cover', borderRadius: '10px', border: '1px solid var(--border)' }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '4px' }}>
                          <span className="ps-pill" style={{ background: 'rgba(0, 229, 255, 0.12)', color: 'var(--primary-hover)', fontSize: '11px' }}>
                            {p.category}
                          </span>
                          {p.requiresPrescription && (
                            <span className="ps-pill" style={{ background: 'rgba(168, 85, 247, 0.14)', color: '#A855F7', fontSize: '11px' }}>
                              <AlertCircle size={11} /> Receta Médica
                            </span>
                          )}
                        </div>
                        <h3 style={{ fontSize: '16px', fontWeight: 700 }}>{p.name}</h3>
                        <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                          <Pill size={12} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                          {p.activeIngredient} · {p.presentation}
                        </p>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '8px', borderTop: '1px dashed var(--border)' }}>
                      <div>
                        <div style={{ fontSize: '19px', fontWeight: 800, color: 'var(--primary-hover)' }}>
                          {formatCurrency(p.salePrice, currency)}
                        </div>
                        <div style={{ fontSize: '12px', color: out ? 'var(--danger)' : 'var(--success)', fontWeight: 600 }}>
                          {out ? 'Agotado' : `${p.validStock} unidades disponibles`}
                        </div>
                      </div>

                      <button
                        type="button"
                        className="ps-btn ps-btn-primary"
                        disabled={out || (inCart && inCart.qty >= p.validStock)}
                        onClick={() => addToCart(p)}
                      >
                        <Plus size={15} /> {inCart ? `En carrito (${inCart.qty})` : 'Agregar'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <aside className="ps-card" style={{ position: 'sticky', top: '76px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShoppingCart size={18} /> Pedido por WhatsApp
              </h2>
              <span className="ps-pill" style={{ background: 'rgba(37, 211, 102, 0.16)', color: '#16A34A' }}>
                {cart.reduce((s, i) => s + i.qty, 0)} ítems
              </span>
            </div>

            {cart.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '13px', padding: '16px 0' }}>
                Agrega medicamentos del catálogo para generar automáticamente el mensaje de pedido listo para WhatsApp.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '14px' }}>
                {cart.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      paddingBottom: '8px',
                      borderBottom: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '13.5px' }}>{item.name}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        {formatCurrency(item.salePrice, currency)} c/u · Sub: {formatCurrency(item.qty * item.salePrice, currency)}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <button type="button" className="ps-btn" style={{ padding: '4px 7px' }} onClick={() => updateQty(item.id, -1, item.validStock)}>
                        <Minus size={13} />
                      </button>
                      <strong style={{ minWidth: '22px', textAlign: 'center', fontSize: '13px' }}>{item.qty}</strong>
                      <button type="button" className="ps-btn" style={{ padding: '4px 7px' }} onClick={() => updateQty(item.id, 1, item.validStock)}>
                        <Plus size={13} />
                      </button>
                      <button type="button" className="ps-btn ps-btn-danger" style={{ padding: '4px 7px' }} onClick={() => updateQty(item.id, -item.qty, item.validStock)}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '17px', fontWeight: 800, paddingTop: '4px' }}>
                  <span>Total Estimado:</span>
                  <span style={{ color: 'var(--primary-hover)' }}>{formatCurrency(cartTotal, currency)}</span>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '12px' }}>
              <input
                type="text"
                className="ps-input"
                placeholder="Tu nombre completo (opcional)"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
              <input
                type="text"
                className="ps-input"
                placeholder="Dirección / referencia de entrega o recojo en tienda"
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
              />
            </div>

            <div style={{ marginBottom: '12px' }}>
              <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '5px', textTransform: 'uppercase' }}>
                Vista previa del mensaje WhatsApp
              </div>
              <pre
                style={{
                  background: 'var(--bg-main)',
                  border: '1px solid var(--border)',
                  borderRadius: '10px',
                  padding: '10px',
                  fontSize: '11.5px',
                  whiteSpace: 'pre-wrap',
                  maxHeight: '150px',
                  overflowY: 'auto',
                  fontFamily: 'inherit',
                }}
              >
                {waMessage}
              </pre>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="ps-btn ps-btn-whatsapp"
                style={{ width: '100%' }}
              >
                <MessageCircle size={17} /> Confirmar Pedido en WhatsApp
              </a>
              <button type="button" className="ps-btn" style={{ width: '100%' }} onClick={handleCopy}>
                {copied ? <Check size={15} /> : <Copy size={15} />}
                {copied ? 'Mensaje copiado al portapapeles' : 'Copiar texto del pedido'}
              </button>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
