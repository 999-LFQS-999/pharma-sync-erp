import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';

function createMockDb() {
  const pwHash = bcrypt.hashSync('Pharma2026!', 4);
  const users = [
    { id: 'u1', username: 'admin', password_hash: pwHash, full_name: 'Admin', role: 'admin', branch: 'Central', active: true },
    { id: 'u2', username: 'cajero', password_hash: pwHash, full_name: 'Cajero', role: 'cajero', branch: 'Caja 1', active: true },
    { id: 'u3', username: 'contador', password_hash: pwHash, full_name: 'Contador', role: 'contador', branch: 'Contabilidad', active: true },
  ];
  const auditLogs = [{ id: 'aud-1', actor: 'admin', role: 'admin', action: 'INIT', detail: 'Boot' }];

  return {
    async query(sql, params = []) {
      if (sql.includes('FROM pharmacy_settings')) {
        return { rows: [{ pharmacy_name: 'Farmacia PharmaSync Central', whatsapp_phone: '59170000000' }] };
      }
      if (sql.includes('FROM products')) {
        return { rows: [{ id: 'p1', sku: 'MED-PAR-500', name: 'Paracetamol 500mg', sale_price: 12.5, valid_stock: 40 }] };
      }
      if (sql.includes('FROM users')) {
        const u = users.find((x) => x.username.toLowerCase() === String(params[0]).toLowerCase());
        return { rows: u ? [u] : [] };
      }
      if (sql.includes('FROM audit_logs')) {
        return { rows: auditLogs };
      }
      return { rows: [] };
    },
    async createSaleAtomic(user, parsed) {
      return { id: 'FAC-TEST', number: '001-001-009999', total: 25.0, items: parsed.items, cashier: user.username, status: 'EMITIDA' };
    },
  };
}

test('API enforces public catalog access, JWT login, and strict RBAC', async () => {
  const db = createMockDb();
  const app = createApp({ db, jwtSecret: 'test-secret-123' });
  const server = app.listen(0);
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const health = await fetch(`${baseUrl}/api/health`);
    assert.equal(health.status, 200);
    const healthJson = await health.json();
    assert.equal(healthJson.status, 'ok');

    const catalog = await fetch(`${baseUrl}/api/public/catalog`);
    assert.equal(catalog.status, 200);
    const catalogJson = await catalog.json();
    assert.equal(catalogJson.products[0].sku, 'MED-PAR-500');

    // Invalid login
    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'cajero', password: 'wrong' }),
    });
    assert.equal(badLogin.status, 401);

    // Login as cajero
    const cajeroRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'cajero', password: 'Pharma2026!' }),
    });
    assert.equal(cajeroRes.status, 200);
    const cajeroAuth = await cajeroRes.json();

    // Cajero blocked from /api/admin/audit and /api/invoices/FAC-1/void
    const cajeroAudit = await fetch(`${baseUrl}/api/admin/audit`, {
      headers: { Authorization: `Bearer ${cajeroAuth.token}` },
    });
    assert.equal(cajeroAudit.status, 403);

    const cajeroVoid = await fetch(`${baseUrl}/api/invoices/FAC-1/void`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cajeroAuth.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'Error de digito' }),
    });
    assert.equal(cajeroVoid.status, 403);

    // Cajero CAN sell at /api/pos/sales
    const cajeroSale = await fetch(`${baseUrl}/api/pos/sales`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cajeroAuth.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ shiftId: 'SH-001', paymentMethod: 'Efectivo', items: [{ productId: 'p1', qty: 2 }] }),
    });
    assert.equal(cajeroSale.status, 201);

    // Contador blocked from POS sales
    const contRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'contador', password: 'Pharma2026!' }),
    });
    const contAuth = await contRes.json();
    const contSale = await fetch(`${baseUrl}/api/pos/sales`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${contAuth.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ shiftId: 'SH-001', paymentMethod: 'Efectivo', items: [{ productId: 'p1', qty: 1 }] }),
    });
    assert.equal(contSale.status, 403);

    // Admin allowed at /api/admin/audit
    const adminRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'Pharma2026!' }),
    });
    const adminAuth = await adminRes.json();
    const adminAudit = await fetch(`${baseUrl}/api/admin/audit`, {
      headers: { Authorization: `Bearer ${adminAuth.token}` },
    });
    assert.equal(adminAudit.status, 200);
  } finally {
    server.close();
  }
});
