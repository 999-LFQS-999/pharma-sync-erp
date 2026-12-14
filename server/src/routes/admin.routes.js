import express from 'express';
import { requirePermission } from '../middleware/auth.js';

export function createAdminRouter(db) {
  const router = express.Router();

  router.get('/audit', requirePermission('admin:audit'), async (_req, res, next) => {
    try {
      const r = await db.query('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 100');
      res.json({ auditLogs: r.rows });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/settings', requirePermission('admin:settings'), async (req, res, next) => {
    try {
      const { pharmacyName, branchName, whatsappPhone } = req.body;
      const r = await db.query(
        `UPDATE pharmacy_settings
         SET pharmacy_name = COALESCE($1, pharmacy_name),
             branch_name = COALESCE($2, branch_name),
             whatsapp_phone = COALESCE($3, whatsapp_phone),
             updated_at = NOW()
         WHERE id = 1 RETURNING *`,
        [pharmacyName || null, branchName || null, whatsappPhone || null]
      );
      res.json({ settings: r.rows[0] });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
