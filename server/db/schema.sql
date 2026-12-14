-- PharmaSync ERP v2.0 - Normalized PostgreSQL 16 Production Schema

CREATE TABLE IF NOT EXISTS pharmacy_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  pharmacy_name TEXT NOT NULL,
  branch_name TEXT NOT NULL,
  nit TEXT NOT NULL,
  currency_symbol TEXT NOT NULL DEFAULT 'Bs.',
  tax_rate NUMERIC(5,4) NOT NULL DEFAULT 0.1300,
  whatsapp_phone TEXT NOT NULL,
  address TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'cajero', 'facturacion', 'regente', 'almacen', 'contador')),
  branch TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  sku TEXT UNIQUE NOT NULL,
  barcode TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  active_ingredient TEXT NOT NULL,
  presentation TEXT NOT NULL,
  category TEXT NOT NULL,
  sale_price NUMERIC(12,2) NOT NULL CHECK (sale_price >= 0),
  min_stock INTEGER NOT NULL DEFAULT 10 CHECK (min_stock >= 0),
  requires_prescription BOOLEAN NOT NULL DEFAULT FALSE,
  image_url TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS product_batches (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  lot_code TEXT NOT NULL,
  expires_at DATE NOT NULL,
  qty_available INTEGER NOT NULL CHECK (qty_available >= 0),
  unit_cost NUMERIC(12,2) NOT NULL CHECK (unit_cost >= 0),
  supplier TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (product_id, lot_code)
);

CREATE INDEX IF NOT EXISTS idx_batches_fefo ON product_batches (product_id, expires_at ASC) WHERE qty_available > 0;

CREATE TABLE IF NOT EXISTS cash_shifts (
  id TEXT PRIMARY KEY,
  cashier_username TEXT NOT NULL REFERENCES users(username),
  cashier_name TEXT NOT NULL,
  opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at TIMESTAMPTZ,
  opening_amount NUMERIC(12,2) NOT NULL CHECK (opening_amount >= 0),
  expected_cash NUMERIC(12,2) NOT NULL DEFAULT 0,
  declared_cash NUMERIC(12,2),
  qr_total NUMERIC(12,2) NOT NULL DEFAULT 0,
  card_total NUMERIC(12,2) NOT NULL DEFAULT 0,
  difference NUMERIC(12,2),
  status TEXT NOT NULL CHECK (status IN ('OPEN', 'CLOSED')) DEFAULT 'OPEN'
);

CREATE TABLE IF NOT EXISTS sales (
  id TEXT PRIMARY KEY,
  shift_id TEXT NOT NULL REFERENCES cash_shifts(id),
  cashier_username TEXT NOT NULL REFERENCES users(username),
  customer_name TEXT NOT NULL,
  customer_nit TEXT NOT NULL DEFAULT '0',
  payment_method TEXT NOT NULL CHECK (payment_method IN ('Efectivo', 'QR', 'Tarjeta')),
  subtotal NUMERIC(12,2) NOT NULL,
  tax NUMERIC(12,2) NOT NULL,
  total NUMERIC(12,2) NOT NULL,
  cogs_total NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sale_items (
  id SERIAL PRIMARY KEY,
  sale_id TEXT NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id),
  batch_id TEXT NOT NULL REFERENCES product_batches(id),
  lot_code TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(12,2) NOT NULL,
  unit_cost NUMERIC(12,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY,
  sale_id TEXT UNIQUE NOT NULL REFERENCES sales(id),
  invoice_number TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('EMITIDA', 'ANULADA')) DEFAULT 'EMITIDA',
  fiscal_status TEXT NOT NULL DEFAULT 'VALIDADA_SIN',
  void_reason TEXT,
  voided_by TEXT REFERENCES users(username),
  voided_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS purchase_orders (
  id TEXT PRIMARY KEY,
  supplier TEXT NOT NULL,
  product_id TEXT NOT NULL REFERENCES products(id),
  lot_code TEXT NOT NULL,
  expires_at DATE NOT NULL,
  qty INTEGER NOT NULL CHECK (qty > 0),
  unit_cost NUMERIC(12,2) NOT NULL CHECK (unit_cost >= 0),
  total_cost NUMERIC(12,2) NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('PENDIENTE', 'RECIBIDA')) DEFAULT 'PENDIENTE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS stock_movements (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id),
  batch_id TEXT REFERENCES product_batches(id),
  lot_code TEXT NOT NULL,
  movement_type TEXT NOT NULL CHECK (movement_type IN ('INGRESO_LOTE', 'INGRESO_OC', 'VENTA_FEFO', 'BAJA_MERMA')),
  qty_delta INTEGER NOT NULL,
  actor TEXT NOT NULL,
  note TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor TEXT NOT NULL,
  role TEXT NOT NULL,
  action TEXT NOT NULL,
  detail TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
