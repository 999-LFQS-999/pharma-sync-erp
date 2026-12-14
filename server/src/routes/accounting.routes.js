import express from 'express';
import { requirePermission } from '../middleware/auth.js';

export function createAccountingRouter(db) {
  const router = express.Router();

  router.get('/summary', requirePermission('accounting:read'), async (_req, res, next) => {
    try {
      const salesAgg = await db.query(
        `SELECT COALESCE(SUM(s.total), 0)::float AS gross_sales,
                COALESCE(SUM(s.tax), 0)::float AS tax_debit,
                COALESCE(SUM(s.cogs_total), 0)::float AS cogs_total
         FROM invoices i
         JOIN sales s ON s.id = i.sale_id
         WHERE i.status = 'EMITIDA'`
      );
      res.json({ summary: salesAgg.rows[0] || { gross_sales: 0, tax_debit: 0, cogs_total: 0 } });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
