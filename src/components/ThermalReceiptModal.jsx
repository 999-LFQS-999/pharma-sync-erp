import { Printer, X, QrCode } from 'lucide-react';
import { formatCurrency } from '../core/whatsapp.js';

export default function ThermalReceiptModal({ invoice, settings, onClose }) {
  if (!invoice) return null;

  const currency = settings?.currencySymbol || 'Bs.';

  return (
    <div className="ps-modal-backdrop" role="dialog" aria-modal="true" aria-label="Comprobante Térmico">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center' }}>
        <div className="ps-receipt-paper ps-receipt-print-area">
          <div style={{ textAlign: 'center', borderBottom: '1px dashed #9CA3AF', paddingBottom: '10px', marginBottom: '10px' }}>
            <div style={{ fontWeight: 800, fontSize: '14px' }}>{settings?.pharmacyName || 'Farmacia PharmaSync'}</div>
            <div>{settings?.branchName}</div>
            <div>NIT: {settings?.nit || '1029384021'}</div>
            <div>{settings?.address}</div>
            <div style={{ marginTop: '6px', fontWeight: 700 }}>
              FACTURA / COMPROBANTE #{invoice.number}
            </div>
            <div>ID: {invoice.id} · Estado: {invoice.status}</div>
          </div>

          <div style={{ marginBottom: '10px', fontSize: '11.5px', lineHeight: 1.5 }}>
            <div><strong>Fecha:</strong> {new Date(invoice.createdAt).toLocaleString()}</div>
            <div><strong>Cliente:</strong> {invoice.customerName} (NIT/CI: {invoice.customerNit})</div>
            <div><strong>Cajero:</strong> {invoice.cashierName} · Turno: {invoice.shiftId}</div>
            <div><strong>Pago:</strong> {invoice.paymentMethod}</div>
          </div>

          <div style={{ borderTop: '1px dashed #9CA3AF', borderBottom: '1px dashed #9CA3AF', padding: '8px 0', marginBottom: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, marginBottom: '4px' }}>
              <span>Cant / Detalle (Lote)</span>
              <span>Importe</span>
            </div>
            {invoice.items.map((item, idx) => (
              <div key={`${item.productId}-${idx}`} style={{ marginBottom: '5px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>{item.qty}x {item.name}</span>
                  <span>{formatCurrency(item.qty * item.unitPrice, currency)}</span>
                </div>
                <div style={{ fontSize: '10.5px', color: '#4B5563' }}>
                  Lote FEFO: {item.lotCode} · P/U: {formatCurrency(item.unitPrice, currency)}
                </div>
              </div>
            ))}
          </div>

          <div style={{ fontSize: '12px', lineHeight: 1.6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Subtotal Neto:</span>
              <span>{formatCurrency(invoice.subtotal, currency)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>IVA Fiscal (13%):</span>
              <span>{formatCurrency(invoice.tax, currency)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '14px', marginTop: '4px' }}>
              <span>TOTAL A PAGAR:</span>
              <span>{formatCurrency(invoice.total, currency)}</span>
            </div>
          </div>

          {invoice.voidReason && (
            <div style={{ marginTop: '8px', padding: '6px', background: '#FEE2E2', color: '#991B1B', fontSize: '11px', fontWeight: 700 }}>
              ANULADA: {invoice.voidReason}
            </div>
          )}

          <div style={{ textAlign: 'center', marginTop: '12px', paddingTop: '10px', borderTop: '1px dashed #9CA3AF' }}>
            <QrCode size={54} style={{ margin: '0 auto 6px' }} />
            <div style={{ fontSize: '10.5px', color: '#4B5563' }}>
              Verificación Fiscal: {invoice.fiscalStatus}
            </div>
            <div style={{ fontSize: '10.5px', marginTop: '4px' }}>
              ¡Gracias por confiar su salud a PharmaSync!
            </div>
          </div>
        </div>

        <div className="ps-no-print" style={{ display: 'flex', gap: '10px' }}>
          <button type="button" className="ps-btn ps-btn-primary" onClick={() => window.print()}>
            <Printer size={15} /> Imprimir 80mm / PDF
          </button>
          <button type="button" className="ps-btn" onClick={onClose}>
            <X size={15} /> Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
