import express from 'express';
import { z } from 'zod';
import { requirePermission } from '../middleware/auth.js';

const voidSchema = z.object({
  reason: z.string().min(5),
});

export function createBillingRouter(db) {
  const router = express.Router();

  router.get('/', requirePermission('billing:view'), async (_req, res, next) => {
    try {
      const r = await db.query(
        `SELECT i.*, s.customer_name, s.customer_nit, s.payment_method, s.subtotal, s.tax, s.total
         FROM invoices i
         JOIN sales s ON s.id = i.sale_id
         ORDER BY i.created_at DESC LIMIT 100`
      );
      res.json({ invoices: r.rows });
    } catch (err) {
      next(err);
    }
  });

  router.post('/:id/void', requirePermission('billing:void'), async (req, res, next) => {
    try {
      const { reason } = voidSchema.parse(req.body);
      const { id } = req.params;
      const updated = await db.query(
        `UPDATE invoices SET status = 'ANULADA', fiscal_status = 'ANULADA_SIN', void_reason = $1, voided_by = $2, voided_at = NOW()
         WHERE id = $3 AND status = 'EMITIDA'
         RETURNING *`,
        [reason, req.user.username, id]
      );
      if (updated.rows.length === 0) {
        return res.status(404).json({ error: 'Factura emitida no encontrada.' });
      }
      await db.query(
        'INSERT INTO audit_logs (id, actor, role, action, detail) VALUES ($1, $2, $3, $4, $5)',
        [`aud-${Date.now()}`, req.user.username, req.user.role, 'INVOICE_VOIDED', `Anulada ${id}: ${reason}`]
      );
      return res.json({ invoice: updated.rows[0] });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: 'Motivo mínimo de 5 caracteres requerido.' });
      }
      return next(err);
    }
  });

  return router;
}
