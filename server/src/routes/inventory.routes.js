import express from 'express';
import { z } from 'zod';
import { requirePermission } from '../middleware/auth.js';

const receiveBatchSchema = z.object({
  productId: z.string().min(1),
  lotCode: z.string().min(2),
  expiresAt: z.string().min(8),
  qty: z.number().int().positive(),
  unitCost: z.number().nonnegative(),
  supplier: z.string().min(2),
});

export function createInventoryRouter(db) {
  const router = express.Router();

  router.get('/batches', requirePermission('inventory:read'), async (_req, res, next) => {
    try {
      const r = await db.query('SELECT * FROM product_batches ORDER BY expires_at ASC');
      res.json({ batches: r.rows });
    } catch (err) {
      next(err);
    }
  });

  router.post('/batches', requirePermission('warehouse:receive'), async (req, res, next) => {
    try {
      const body = receiveBatchSchema.parse(req.body);
      const id = `b-${Date.now()}`;
      const inserted = await db.query(
        `INSERT INTO product_batches (id, product_id, lot_code, expires_at, qty_available, unit_cost, supplier)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [id, body.productId, body.lotCode.toUpperCase(), body.expiresAt, body.qty, body.unitCost, body.supplier]
      );
      await db.query(
        'INSERT INTO audit_logs (id, actor, role, action, detail) VALUES ($1, $2, $3, $4, $5)',
        [`aud-${Date.now()}`, req.user.username, req.user.role, 'BATCH_RECEIVED', `Ingreso ${body.lotCode} (+${body.qty})`]
      );
      res.status(201).json({ batch: inserted.rows[0] });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: 'Datos de lote inválidos.' });
      }
      return next(err);
    }
  });

  return router;
}
