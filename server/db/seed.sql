-- PharmaSync ERP v2.0 - Initial Production Seed Data
-- Default demo credential for all seed accounts in development: "Pharma2026!" (rotate before production!)

INSERT INTO pharmacy_settings (id, pharmacy_name, branch_name, nit, currency_symbol, tax_rate, whatsapp_phone, address)
VALUES (1, 'Farmacia PharmaSync Central', 'Sucursal Central · Sucre', '1029384021', 'Bs.', 0.1300, '59170000000', 'Av. Hernando Siles #412, Sucre - Bolivia')
ON CONFLICT (id) DO NOTHING;

-- Password hash generated with bcryptjs (10 rounds) for "Pharma2026!"
INSERT INTO users (id, username, password_hash, full_name, role, branch) VALUES
('u-admin', 'admin', '$2a$10$/9XkbjsI.Q0EyKkTqBw50u.rcESWs07KkpV8CicjBJEyYMNmaS.iy', 'Luis Fernando Quispe', 'admin', 'Sucursal Central'),
('u-cajero', 'cajero', '$2a$10$/9XkbjsI.Q0EyKkTqBw50u.rcESWs07KkpV8CicjBJEyYMNmaS.iy', 'Roberto Canales', 'cajero', 'Caja 01 · Mostrador'),
('u-fact', 'facturacion', '$2a$10$/9XkbjsI.Q0EyKkTqBw50u.rcESWs07KkpV8CicjBJEyYMNmaS.iy', 'Valeria Mendoza', 'facturacion', 'Caja Fiscal Central'),
('u-regente', 'regente', '$2a$10$/9XkbjsI.Q0EyKkTqBw50u.rcESWs07KkpV8CicjBJEyYMNmaS.iy', 'Lic. Eduardo Sotomayor', 'regente', 'Regencia Clínica'),
('u-almacen', 'almacen', '$2a$10$/9XkbjsI.Q0EyKkTqBw50u.rcESWs07KkpV8CicjBJEyYMNmaS.iy', 'Patricia Benavidez', 'almacen', 'Almacén Central'),
('u-contador', 'contador', '$2a$10$/9XkbjsI.Q0EyKkTqBw50u.rcESWs07KkpV8CicjBJEyYMNmaS.iy', 'Mónica Vaca', 'contador', 'Contabilidad & Auditoría')
ON CONFLICT (id) DO NOTHING;

INSERT INTO products (id, sku, barcode, name, active_ingredient, presentation, category, sale_price, min_stock, requires_prescription, image_url) VALUES
('p1', 'MED-PAR-500', '7771001000011', 'Paracetamol 500mg', 'Paracetamol (Acetaminofén)', 'Caja x 20 tabletas', 'Analgesia', 12.50, 25, FALSE, 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400&q=80'),
('p2', 'MED-IBU-400', '7771001000028', 'Ibuprofeno 400mg', 'Ibuprofeno', 'Blíster x 10 cápsulas blandas', 'Antiinflamatorio', 14.00, 20, FALSE, '/ibuprofeno.jpg'),
('p3', 'MED-MET-850', '7771001000035', 'Metformina 850mg', 'Metformina Clorhidrato', 'Caja x 30 comprimidos', 'Antidiabético', 28.00, 20, TRUE, 'https://images.unsplash.com/photo-1585435557343-3b092031a831?w=400&q=80'),
('p4', 'MED-LOS-050', '7771001000042', 'Losartán Potásico 50mg', 'Losartán Potásico', 'Caja x 30 comprimidos', 'Cardiovascular', 32.00, 15, TRUE, '/losartan.jpg'),
('p5', 'MED-ATO-020', '7771001000059', 'Atorvastatina 20mg', 'Atorvastatina Cálcica', 'Caja x 30 comprimidos', 'Cardiovascular', 38.00, 12, TRUE, 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=400&q=80'),
('p6', 'MED-AMO-500', '7771001000066', 'Amoxicilina 500mg', 'Amoxicilina Trihidrato', 'Caja x 12 cápsulas', 'Antibiótico', 24.50, 18, TRUE, '/amoxicilina.jpg'),
('p7', 'MAG-ACN-001', '7771001000073', 'Fórmula Magistral Antiacné', 'Ácido Salicílico 2% + Eritromicina 4%', 'Frasco Gel 50g', 'Fórmula Magistral', 68.00, 6, TRUE, '/antiacne.jpg')
ON CONFLICT (id) DO NOTHING;

INSERT INTO product_batches (id, product_id, lot_code, expires_at, qty_available, unit_cost, supplier) VALUES
('b-p1-1', 'p1', 'PAR-26A', CURRENT_DATE + 52, 14, 6.80, 'Droguería INTI'),
('b-p1-2', 'p1', 'PAR-26B', CURRENT_DATE + 380, 42, 7.10, 'Droguería INTI'),
('b-p2-exp', 'p2', 'IBU-OLD', CURRENT_DATE - 12, 6, 7.40, 'Laboratorios BAGO'),
('b-p2-1', 'p2', 'IBU-26C', CURRENT_DATE + 18, 11, 7.80, 'Laboratorios BAGO'),
('b-p2-2', 'p2', 'IBU-27A', CURRENT_DATE + 290, 24, 8.00, 'Laboratorios BAGO'),
('b-p3-1', 'p3', 'MET-27A', CURRENT_DATE + 410, 48, 16.50, 'Droguería INTI'),
('b-p4-1', 'p4', 'LOS-26X', CURRENT_DATE + 72, 10, 19.20, 'Vita Pharma'),
('b-p5-1', 'p5', 'ATO-27K', CURRENT_DATE + 320, 26, 22.00, 'Laboratorios BAGO'),
('b-p6-1', 'p6', 'AMO-26M', CURRENT_DATE + 22, 8, 13.50, 'Droguería INTI'),
('b-p6-2', 'p6', 'AMO-27N', CURRENT_DATE + 260, 18, 14.00, 'Droguería INTI'),
('b-p7-1', 'p7', 'MAG-2601', CURRENT_DATE + 110, 8, 26.00, 'Lab. Magistral Propio')
ON CONFLICT (id) DO NOTHING;
