import { allocateFefoBatches } from '../core/fefo.js';
import { createInitialDemoState } from './seedData.js';

const STORAGE_KEY = 'pharmasync_v2_demo_state';

function readStoredState() {
  try {
    if (typeof localStorage === 'undefined') return createInitialDemoState();
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createInitialDemoState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return JSON.parse(raw);
  } catch {
    return createInitialDemoState();
  }
}

function writeStoredState(nextState) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    }
  } catch {
    // Ignore storage quota errors in showcase fallback
  }
  return nextState;
}

function appendAudit(state, actorUser, action, detail) {
  const entry = {
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    createdAt: new Date().toISOString(),
    actor: actorUser?.username || 'system',
    role: actorUser?.role || 'system',
    action,
    detail,
  };
  return [entry, ...(state.auditLogs || [])].slice(0, 120);
}

export class DemoAdapter {
  getState() {
    return readStoredState();
  }

  resetDemo() {
    const fresh = createInitialDemoState();
    return writeStoredState(fresh);
  }

  async login({ username, roleHint }) {
    const state = readStoredState();
    const match = state.users.find(
      (u) => (roleHint && u.role === roleHint) || u.username.toLowerCase() === String(username || '').toLowerCase()
    );
    if (!match || !match.active) {
      throw new Error('Usuario no encontrado o deshabilitado.');
    }
    return { user: match, token: `demo-token-${match.role}` };
  }

  async openShift({ user, openingAmount }) {
    const state = readStoredState();
    const existingOpen = state.cashShifts.find((s) => s.status === 'OPEN' && s.cashierUsername === user.username);
    if (existingOpen) {
      throw new Error('Ya tienes un turno de caja abierto.');
    }
    const amt = Number(openingAmount);
    if (Number.isNaN(amt) || amt < 0) {
      throw new Error('El monto inicial debe ser >= 0.');
    }
    const newShift = {
      id: `SH-${String(state.cashShifts.length + 1).padStart(3, '0')}`,
      cashierUsername: user.username,
      cashierName: user.name,
      openedAt: new Date().toISOString(),
      closedAt: null,
      openingAmount: amt,
      expectedCash: amt,
      declaredCash: null,
      qrTotal: 0,
      cardTotal: 0,
      difference: null,
      status: 'OPEN',
    };
    const next = {
      ...state,
      cashShifts: [newShift, ...state.cashShifts],
      auditLogs: appendAudit(state, user, 'SHIFT_OPENED', `Apertura turno ${newShift.id} con Bs. ${amt.toFixed(2)}`),
    };
    return writeStoredState(next);
  }

  async closeShift({ user, shiftId, declaredCash }) {
    const state = readStoredState();
    const shift = state.cashShifts.find((s) => s.id === shiftId && s.status === 'OPEN');
    if (!shift) throw new Error('Turno abierto no encontrado.');
    const declared = Number(declaredCash);
    if (Number.isNaN(declared) || declared < 0) {
      throw new Error('El efectivo declarado es inválido.');
    }
    const diff = Number((declared - shift.expectedCash).toFixed(2));
    const updatedShifts = state.cashShifts.map((s) =>
      s.id === shiftId
        ? {
            ...s,
            closedAt: new Date().toISOString(),
            declaredCash: declared,
            difference: diff,
            status: 'CLOSED',
          }
        : s
    );
    const next = {
      ...state,
      cashShifts: updatedShifts,
      auditLogs: appendAudit(
        state,
        user,
        'SHIFT_CLOSED',
        `Cierre turno ${shiftId}: esperado Bs. ${shift.expectedCash.toFixed(2)}, declarado Bs. ${declared.toFixed(2)} (dif ${diff.toFixed(2)})`
      ),
    };
    return writeStoredState(next);
  }

  async createSale({ user, items, paymentMethod = 'Efectivo', customerName = 'Consumidor Final', customerNit = '0' }) {
    const state = readStoredState();
    const openShift = state.cashShifts.find((s) => s.status === 'OPEN' && (s.cashierUsername === user.username || user.role === 'admin'));
    if (!openShift) {
      throw new Error('Debes abrir un turno de caja antes de registrar ventas.');
    }
    if (!Array.isArray(items) || items.length === 0) {
      throw new Error('El carrito está vacío.');
    }

    let workingBatches = [...state.batches];
    const invoiceItems = [];
    const kardexEntries = [];
    let total = 0;
    let cogsTotal = 0;

    for (const cartItem of items) {
      const product = state.products.find((p) => p.id === cartItem.productId);
      if (!product) throw new Error(`Producto no encontrado: ${cartItem.productId}`);
      const { allocations, updatedBatches } = allocateFefoBatches(workingBatches, product.id, cartItem.qty);
      workingBatches = updatedBatches;

      for (const alloc of allocations) {
        const lineTotal = alloc.quantity * Number(product.salePrice);
        const lineCost = alloc.quantity * Number(alloc.unitCost);
        total += lineTotal;
        cogsTotal += lineCost;
        invoiceItems.push({
          productId: product.id,
          name: product.name,
          qty: alloc.quantity,
          unitPrice: Number(product.salePrice),
          unitCost: Number(alloc.unitCost),
          lotCode: alloc.lotCode,
          batchId: alloc.batchId,
        });
        kardexEntries.push({
          id: `k-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          createdAt: new Date().toISOString(),
          productId: product.id,
          productName: product.name,
          lotCode: alloc.lotCode,
          type: 'VENTA_FEFO',
          qtyDelta: -alloc.quantity,
          actor: user.name,
          note: `Venta POS turno ${openShift.id}`,
        });
      }
    }

    const taxRate = Number(state.settings?.taxRate || 0.13);
    const tax = Number((total * taxRate).toFixed(2));
    const subtotal = Number((total - tax).toFixed(2));
    const seq = state.invoices.length + 1001;

    const newInvoice = {
      id: `FAC-${seq}`,
      number: `001-001-${String(seq).padStart(6, '0')}`,
      createdAt: new Date().toISOString(),
      cashierName: user.name,
      shiftId: openShift.id,
      customerName: customerName.trim() || 'Consumidor Final',
      customerNit: customerNit.trim() || '0',
      paymentMethod,
      items: invoiceItems,
      subtotal,
      tax,
      total: Number(total.toFixed(2)),
      cogsTotal: Number(cogsTotal.toFixed(2)),
      status: 'EMITIDA',
      fiscalStatus: 'VALIDADA_SIN',
      voidReason: null,
    };

    const updatedShifts = state.cashShifts.map((s) => {
      if (s.id !== openShift.id) return s;
      return {
        ...s,
        expectedCash: paymentMethod === 'Efectivo' ? Number((s.expectedCash + newInvoice.total).toFixed(2)) : s.expectedCash,
        qrTotal: paymentMethod === 'QR' ? Number((s.qrTotal + newInvoice.total).toFixed(2)) : s.qrTotal,
        cardTotal: paymentMethod === 'Tarjeta' ? Number((s.cardTotal + newInvoice.total).toFixed(2)) : s.cardTotal,
      };
    });

    const next = {
      ...state,
      batches: workingBatches,
      invoices: [newInvoice, ...state.invoices],
      cashShifts: updatedShifts,
      kardex: [...kardexEntries, ...state.kardex].slice(0, 150),
      auditLogs: appendAudit(state, user, 'SALE_COMPLETED', `Factura ${newInvoice.id} (${paymentMethod}) por Bs. ${newInvoice.total.toFixed(2)}`),
    };
    const saved = writeStoredState(next);
    return { state: saved, invoice: newInvoice };
  }

  async voidInvoice({ user, invoiceId, reason }) {
    if (!reason || reason.trim().length < 5) {
      throw new Error('Debe ingresar un motivo de anulación (mínimo 5 caracteres).');
    }
    const state = readStoredState();
    const inv = state.invoices.find((i) => i.id === invoiceId);
    if (!inv) throw new Error('Factura no encontrada.');
    if (inv.status === 'ANULADA') throw new Error('La factura ya está anulada.');

    const updatedInvoices = state.invoices.map((i) =>
      i.id === invoiceId ? { ...i, status: 'ANULADA', fiscalStatus: 'ANULADA_SIN', voidReason: reason.trim() } : i
    );

    const next = {
      ...state,
      invoices: updatedInvoices,
      auditLogs: appendAudit(state, user, 'INVOICE_VOIDED', `Anulada ${invoiceId} (Bs. ${inv.total.toFixed(2)}). Motivo: ${reason.trim()}`),
    };
    return writeStoredState(next);
  }

  async receiveBatch({ user, productId, lotCode, expiresAt, qty, unitCost, supplier }) {
    const state = readStoredState();
    const product = state.products.find((p) => p.id === productId);
    if (!product) throw new Error('Producto no encontrado.');
    const numQty = Number(qty);
    const numCost = Number(unitCost);
    if (!lotCode || numQty <= 0 || numCost < 0 || !expiresAt) {
      throw new Error('Complete lote, vencimiento, cantidad positiva y costo válido.');
    }

    const batch = {
      id: `b-${Date.now()}`,
      productId,
      lotCode: lotCode.trim().toUpperCase(),
      expiresAt,
      qtyAvailable: numQty,
      unitCost: numCost,
      supplier: supplier?.trim() || 'Droguería Nacional',
    };

    const kardexEntry = {
      id: `k-${Date.now()}`,
      createdAt: new Date().toISOString(),
      productId,
      productName: product.name,
      lotCode: batch.lotCode,
      type: 'INGRESO_LOTE',
      qtyDelta: numQty,
      actor: user.name,
      note: `Ingreso proveedor: ${batch.supplier}`,
    };

    const next = {
      ...state,
      batches: [batch, ...state.batches],
      kardex: [kardexEntry, ...state.kardex].slice(0, 150),
      auditLogs: appendAudit(state, user, 'BATCH_RECEIVED', `Ingreso lote ${batch.lotCode} (+${numQty} ${product.name})`),
    };
    return writeStoredState(next);
  }

  async receivePurchaseOrder({ user, orderId }) {
    const state = readStoredState();
    const po = state.purchaseOrders.find((o) => o.id === orderId && o.status === 'PENDIENTE');
    if (!po) throw new Error('Orden de compra pendiente no encontrada.');

    const updatedOrders = state.purchaseOrders.map((o) => (o.id === orderId ? { ...o, status: 'RECIBIDA' } : o));
    writeStoredState({ ...state, purchaseOrders: updatedOrders });
    return this.receiveBatch({
      user,
      productId: po.productId,
      lotCode: po.lotCode,
      expiresAt: po.expiresAt,
      qty: po.qty,
      unitCost: po.unitCost,
      supplier: po.supplier,
    });
  }

  async writeOffExpiredBatch({ user, batchId, reason = 'Baja por vencimiento' }) {
    const state = readStoredState();
    const batch = state.batches.find((b) => b.id === batchId && Number(b.qtyAvailable) > 0);
    if (!batch) throw new Error('Lote con existencias no encontrado.');
    const product = state.products.find((p) => p.id === batch.productId);
    const removedQty = Number(batch.qtyAvailable);

    const updatedBatches = state.batches.map((b) => (b.id === batchId ? { ...b, qtyAvailable: 0 } : b));
    const kardexEntry = {
      id: `k-${Date.now()}`,
      createdAt: new Date().toISOString(),
      productId: batch.productId,
      productName: product?.name || batch.productId,
      lotCode: batch.lotCode,
      type: 'BAJA_MERMA',
      qtyDelta: -removedQty,
      actor: user.name,
      note: reason,
    };

    const next = {
      ...state,
      batches: updatedBatches,
      kardex: [kardexEntry, ...state.kardex].slice(0, 150),
      auditLogs: appendAudit(state, user, 'BATCH_WRITEOFF', `Baja lote ${batch.lotCode} (-${removedQty} u.) · ${reason}`),
    };
    return writeStoredState(next);
  }

  async togglePrescriptionFlag({ user, productId }) {
    const state = readStoredState();
    const prod = state.products.find((p) => p.id === productId);
    if (!prod) throw new Error('Producto no encontrado.');
    const nextVal = !prod.requiresPrescription;
    const updatedProducts = state.products.map((p) =>
      p.id === productId ? { ...p, requiresPrescription: nextVal } : p
    );
    const next = {
      ...state,
      products: updatedProducts,
      auditLogs: appendAudit(state, user, 'RX_FLAG_UPDATED', `${prod.name}: receta controlada = ${nextVal ? 'SÍ' : 'NO'}`),
    };
    return writeStoredState(next);
  }

  async produceMagistralBatch({ user, formulaId }) {
    const state = readStoredState();
    const formula = state.magistralFormulas.find((f) => f.id === formulaId);
    if (!formula) throw new Error('Fórmula magistral no encontrada.');
    const lotCode = `MAG-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}`;
    const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    return this.receiveBatch({
      user,
      productId: formula.productId,
      lotCode,
      expiresAt,
      qty: formula.yieldUnits,
      unitCost: formula.unitCost,
      supplier: 'Lab. Magistral Interno',
    });
  }

  async updateSettings({ user, patch }) {
    const state = readStoredState();
    const nextSettings = { ...state.settings, ...patch };
    const next = {
      ...state,
      settings: nextSettings,
      auditLogs: appendAudit(state, user, 'SETTINGS_UPDATED', `Actualización configuración (${Object.keys(patch).join(', ')})`),
    };
    return writeStoredState(next);
  }
}
