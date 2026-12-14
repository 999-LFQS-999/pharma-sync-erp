import { z } from 'zod';
import { allocateFefoFromRows } from '../core/fefo.js';

export const createSaleSchema = z.object({
  shiftId: z.string().min(1),
  customerName: z.string().min(1).default('Consumidor Final'),
  customerNit: z.string().default('0'),
  paymentMethod: z.enum(['Efectivo', 'QR', 'Tarjeta']),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        qty: z.number().int().positive(),
      })
    )
    .min(1),
});

export async function executeSaleTransaction(db, user, payload) {
  const parsed = createSaleSchema.parse(payload);

  if (typeof db.createSaleAtomic === 'function') {
    return db.createSaleAtomic(user, parsed);
  }

  return db.withTransaction(async (client) => {
    const shiftRes = await client.query(
      'SELECT * FROM cash_shifts WHERE id = $1 AND status = $2 FOR UPDATE',
      [parsed.shiftId, 'OPEN']
    );
    if (shiftRes.rows.length === 0) {
      throw new Error('Turno abierto no encontrado.');
    }

    const settingsRes = await client.query('SELECT tax_rate FROM pharmacy_settings WHERE id = 1');
    const taxRate = Number(settingsRes.rows[0]?.tax_rate || 0.13);

    const saleId = `SAL-${Date.now()}`;
    const invId = `FAC-${Date.now()}`;
    const invNumber = `001-001-${String(Date.now()).slice(-6)}`;

    let total = 0;
    let cogsTotal = 0;
    const allocatedItems = [];

    for (const reqItem of parsed.items) {
      const prodRes = await client.query(
        'SELECT id, name, sale_price FROM products WHERE id = $1',
        [reqItem.productId]
      );
      if (prodRes.rows.length === 0) {
        throw new Error(`Producto no encontrado: ${reqItem.productId}`);
      }
      const product = prodRes.rows[0];
      const batchRes = await client.query(
        `SELECT id, lot_code, expires_at, qty_available, unit_cost
         FROM product_batches
         WHERE product_id = $1 AND qty_available > 0 AND expires_at >= CURRENT_DATE
         ORDER BY expires_at ASC
         FOR UPDATE`,
        [reqItem.productId]
      );

      const allocations = allocateFefoFromRows(batchRes.rows, reqItem.qty);
      for (const alloc of allocations) {
        await client.query(
          'UPDATE product_batches SET qty_available = qty_available - $1 WHERE id = $2',
          [alloc.quantity, alloc.batchId]
        );
        const unitPrice = Number(product.sale_price);
        total += alloc.quantity * unitPrice;
        cogsTotal += alloc.quantity * alloc.unitCost;
        allocatedItems.push({
          productId: product.id,
          name: product.name,
          batchId: alloc.batchId,
          lotCode: alloc.lotCode,
          quantity: alloc.quantity,
          unitPrice,
          unitCost: alloc.unitCost,
        });
      }
    }

    const tax = Number((total * taxRate).toFixed(2));
    const subtotal = Number((total - tax).toFixed(2));
    total = Number(total.toFixed(2));
    cogsTotal = Number(cogsTotal.toFixed(2));

    await client.query(
      `INSERT INTO sales (id, shift_id, cashier_username, customer_name, customer_nit, payment_method, subtotal, tax, total, cogs_total)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [saleId, parsed.shiftId, user.username, parsed.customerName, parsed.customerNit, parsed.paymentMethod, subtotal, tax, total, cogsTotal]
    );

    for (const item of allocatedItems) {
      await client.query(
        `INSERT INTO sale_items (sale_id, product_id, batch_id, lot_code, quantity, unit_price, unit_cost)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [saleId, item.productId, item.batchId, item.lotCode, item.quantity, item.unitPrice, item.unitCost]
      );
      await client.query(
        `INSERT INTO stock_movements (id, product_id, batch_id, lot_code, movement_type, qty_delta, actor, note)
         VALUES ($1, $2, $3, $4, 'VENTA_FEFO', $5, $6, $7)`,
        [`k-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, item.productId, item.batchId, item.lotCode, -item.quantity, user.fullName || user.username, `Factura ${invNumber}`]
      );
    }

    await client.query(
      `INSERT INTO invoices (id, sale_id, invoice_number, status, fiscal_status)
       VALUES ($1, $2, $3, 'EMITIDA', 'VALIDADA_SIN')`,
      [invId, saleId, invNumber]
    );

    if (parsed.paymentMethod === 'Efectivo') {
      await client.query('UPDATE cash_shifts SET expected_cash = expected_cash + $1 WHERE id = $2', [total, parsed.shiftId]);
    } else if (parsed.paymentMethod === 'QR') {
      await client.query('UPDATE cash_shifts SET qr_total = qr_total + $1 WHERE id = $2', [total, parsed.shiftId]);
    } else {
      await client.query('UPDATE cash_shifts SET card_total = card_total + $1 WHERE id = $2', [total, parsed.shiftId]);
    }

    await client.query(
      'INSERT INTO audit_logs (id, actor, role, action, detail) VALUES ($1, $2, $3, $4, $5)',
      [`aud-${Date.now()}`, user.username, user.role, 'SALE_COMPLETED', `Factura ${invId} (${parsed.paymentMethod}) por ${total}`]
    );

    return { id: invId, saleId, number: invNumber, total, subtotal, tax, items: allocatedItems, status: 'EMITIDA' };
  });
}
