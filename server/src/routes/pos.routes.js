import express from 'express';
import { requirePermission } from '../middleware/auth.js';
import { executeSaleTransaction } from '../services/salesService.js';

export function createPosRouter(db) {
  const router = express.Router();

  router.get('/shifts', requirePermission('pos:shift'), async (_req, res, next) => {
    try {
      const r = await db.query('SELECT * FROM cash_shifts ORDER BY opened_at DESC LIMIT 30');
      res.json({ shifts: r.rows });
    } catch (err) {
      next(err);
    }
  });

  router.post('/sales', requirePermission('pos:sell'), async (req, res, next) => {
    try {
      const invoice = await executeSaleTransaction(db, req.user, req.body);
      res.status(201).json({ invoice });
    } catch (err) {
      if (err.name === 'ZodError' || /insuficiente|Turno|inválid/i.test(err.message)) {
        return res.status(400).json({ error: err.message });
      }
      return next(err);
    }
  });

  return router;
}
