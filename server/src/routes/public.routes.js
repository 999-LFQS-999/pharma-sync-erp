import express from 'express';

export function createPublicRouter(db) {
  const router = express.Router();

  router.get('/catalog', async (_req, res, next) => {
    try {
      const settingsRes = await db.query(
        'SELECT pharmacy_name, branch_name, currency_symbol, whatsapp_phone, address FROM pharmacy_settings WHERE id = 1'
      );
      const productsRes = await db.query(
        `SELECT p.id, p.sku, p.name, p.active_ingredient, p.presentation, p.category,
                p.sale_price, p.requires_prescription, p.image_url,
                COALESCE(SUM(CASE WHEN b.expires_at >= CURRENT_DATE AND b.qty_available > 0 THEN b.qty_available ELSE 0 END), 0)::int AS valid_stock
         FROM products p
         LEFT JOIN product_batches b ON b.product_id = p.id
         GROUP BY p.id
         ORDER BY p.name ASC`
      );
      res.json({
        settings: settingsRes.rows[0] || {},
        products: productsRes.rows,
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
