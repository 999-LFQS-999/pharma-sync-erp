import test from 'node:test';
import assert from 'node:assert/strict';

import { canAccessWorkspace, getDefaultRouteForRole, hasPermission } from '../src/core/rbac.js';
import { allocateFefoBatches, classifyExpiry, computeProductSummary } from '../src/core/fefo.js';
import { buildWhatsAppOrderMessage, buildWhatsAppUrl, sanitizePhoneNumber } from '../src/core/whatsapp.js';

const NOW = Date.parse('2026-12-13T12:00:00Z');

test('RBAC isolates workspaces strictly by role', () => {
  assert.equal(canAccessWorkspace('admin', '/admin'), true);
  assert.equal(canAccessWorkspace('admin', '/pos'), true);
  assert.equal(canAccessWorkspace('cajero', '/pos'), true);
  assert.equal(canAccessWorkspace('cajero', '/admin'), false);
  assert.equal(canAccessWorkspace('cajero', '/facturacion'), false);
  assert.equal(canAccessWorkspace('facturacion', '/facturacion'), true);
  assert.equal(canAccessWorkspace('regente', '/farmacia'), true);
  assert.equal(canAccessWorkspace('almacen', '/almacen'), true);
  assert.equal(canAccessWorkspace('contador', '/contabilidad'), true);
  assert.equal(canAccessWorkspace('contador', '/pos'), false);
  assert.equal(getDefaultRouteForRole('regente'), '/farmacia');
  assert.equal(hasPermission('cajero', 'admin:audit'), false);
  assert.equal(hasPermission('facturacion', 'billing:void'), true);
});

test('FEFO ignores expired batches and allocates earliest expiry first', () => {
  const batches = [
    { id: 'b-expired', productId: 'p2', lotCode: 'LOT-EXP', expiresAt: '2026-12-01', qtyAvailable: 50, unitCost: 5 },
    { id: 'b-later', productId: 'p2', lotCode: 'LOT-LATER', expiresAt: '2027-06-01', qtyAvailable: 10, unitCost: 8 },
    { id: 'b-soon', productId: 'p2', lotCode: 'LOT-SOON', expiresAt: '2027-01-05', qtyAvailable: 4, unitCost: 7 },
  ];

  assert.equal(classifyExpiry('2026-12-01', NOW).sellable, false);
  assert.equal(classifyExpiry('2027-01-05', NOW).status, 'critical');

  const { allocations, updatedBatches } = allocateFefoBatches(batches, 'p2', 6, NOW);
  assert.equal(allocations.length, 2);
  assert.equal(allocations[0].lotCode, 'LOT-SOON');
  assert.equal(allocations[0].quantity, 4);
  assert.equal(allocations[1].lotCode, 'LOT-LATER');
  assert.equal(allocations[1].quantity, 2);

  const soonAfter = updatedBatches.find((b) => b.id === 'b-soon');
  const laterAfter = updatedBatches.find((b) => b.id === 'b-later');
  const expiredAfter = updatedBatches.find((b) => b.id === 'b-expired');
  assert.equal(soonAfter.qtyAvailable, 0);
  assert.equal(laterAfter.qtyAvailable, 8);
  assert.equal(expiredAfter.qtyAvailable, 50);

  assert.throws(() => allocateFefoBatches(batches, 'p2', 20, NOW), /Stock vigente insuficiente/);

  const summary = computeProductSummary({ id: 'p2', minStock: 10 }, batches, NOW);
  assert.equal(summary.validStock, 14);
  assert.equal(summary.expiredStock, 50);
  assert.equal(summary.expiryStatus, 'critical');
});

test('WhatsApp builder formats order items, prescription notice, and encodes URL', () => {
  assert.equal(sanitizePhoneNumber('+591 700-00000'), '59170000000');

  const msg = buildWhatsAppOrderMessage({
    pharmacyName: 'Farmacia PharmaSync Central',
    customerName: 'Ana Torres',
    customerNote: 'Entrega zona Parque Bolívar',
    items: [
      { id: 'p1', sku: 'MED-PAR-500', name: 'Paracetamol 500mg', qty: 2, salePrice: 12.5, requiresPrescription: false },
      { id: 'p3', sku: 'MED-MET-850', name: 'Metformina 850mg', qty: 1, salePrice: 28.0, requiresPrescription: true },
    ],
  });

  assert.match(msg, /Farmacia PharmaSync Central/);
  assert.match(msg, /Paracetamol 500mg/);
  assert.match(msg, /\[Requiere Receta\]/);
  assert.match(msg, /Bs\. 53\.00/);
  assert.match(msg, /Ana Torres/);

  const url = buildWhatsAppUrl('+591 70000000', msg);
  assert.ok(url.startsWith('https://wa.me/59170000000?text='));
  assert.ok(url.includes('Paracetamol'));

  assert.equal(sanitizePhoneNumber(''), '');
  const genericUrl = buildWhatsAppUrl('', msg);
  assert.ok(genericUrl.startsWith('https://wa.me/?text='));
});
