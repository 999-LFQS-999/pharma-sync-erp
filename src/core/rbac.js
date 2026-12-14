export const ROLES = {
  admin: {
    id: 'admin',
    label: 'Administrador / Gerente',
    shortLabel: 'Admin',
    workspace: '/admin',
    color: '#00E5FF',
    accentBg: 'rgba(0, 229, 255, 0.14)',
    summary: 'Control ejecutivo total, sucursales, usuarios/RBAC, márgenes y auditoría inmutable.',
    canList: ['Dashboard ejecutivo y márgenes', 'Gestión de usuarios, roles y WhatsApp', 'Bitácora de auditoría inmutable', 'Supervisión de cualquier módulo'],
    cannotList: ['Ninguna restricción de lectura/gestión operativa'],
    permissions: ['*'],
  },
  cajero: {
    id: 'cajero',
    label: 'Cajero / Mostrador (POS)',
    shortLabel: 'Cajero POS',
    workspace: '/pos',
    color: '#00E676',
    accentBg: 'rgba(0, 230, 118, 0.14)',
    summary: 'Cobro ultrarrápido en mostrador, turnos de caja, FEFO automático y ticket térmico 80mm.',
    canList: ['Abrir y cerrar su turno de caja', 'Registrar ventas con código de barras (FEFO)', 'Imprimir ticket térmico y sincronizar cola offline'],
    cannotList: ['Ver costos de compra o márgenes', 'Editar precios o inventario maestro', 'Anular facturas sin módulo de Facturación'],
    permissions: ['pos:sell', 'pos:shift', 'catalog:read', 'invoice:print'],
  },
  facturacion: {
    id: 'facturacion',
    label: 'Facturación / Caja Fiscal',
    shortLabel: 'Facturación',
    workspace: '/facturacion',
    color: '#29B6F6',
    accentBg: 'rgba(41, 182, 246, 0.14)',
    summary: 'Control fiscal de facturas emitidas, reimpresión térmica/PDF, notas de crédito y anulaciones auditables.',
    canList: ['Consultar libro diario de facturas', 'Reimprimir comprobantes con QR fiscal', 'Anular facturas con motivo obligatorio (auditado)', 'Exportar comprobantes en CSV'],
    cannotList: ['Modificar compras o stock físico', 'Editar fórmulas magistrales', 'Cambiar configuración de usuarios o permisos'],
    permissions: ['billing:view', 'billing:void', 'billing:export', 'invoice:print'],
  },
  regente: {
    id: 'regente',
    label: 'Regente Farmacéutico',
    shortLabel: 'Regente',
    workspace: '/farmacia',
    color: '#A855F7',
    accentBg: 'rgba(168, 85, 247, 0.14)',
    summary: 'Supervisión clínica, principios activos, recetas controladas, semáforo FEFO y Laboratorio Magistral.',
    canList: ['Gestionar fichas clínicas y bandera de receta', 'Supervisar semáforo FEFO (<30d y <90d)', 'Aprobar lotes y elaborar fórmulas magistrales'],
    cannotList: ['Ver márgenes contables ni costos de compra', 'Abrir/cerrar caja o anular facturas', 'Eliminar registros históricos de auditoría'],
    permissions: ['pharmacy:manage', 'pharmacy:magistral', 'catalog:read', 'inventory:read'],
  },
  almacen: {
    id: 'almacen',
    label: 'Almacén y Compras',
    shortLabel: 'Almacén',
    workspace: '/almacen',
    color: '#F59E0B',
    accentBg: 'rgba(245, 158, 11, 0.14)',
    summary: 'Recepción por lote y vencimiento, órdenes de compra a droguerías, Kardex inmutable y bajas por merma.',
    canList: ['Ingresar nuevos lotes con vencimiento y costo', 'Emitir y recibir órdenes a droguerías', 'Registrar bajas por vencimiento/merma y revisar Kardex'],
    cannotList: ['Cobrar en mostrador ni emitir facturas', 'Acceder a arqueos de caja', 'Gestionar roles o parámetros fiscales'],
    permissions: ['warehouse:receive', 'warehouse:po', 'warehouse:writeoff', 'inventory:read'],
  },
  contador: {
    id: 'contador',
    label: 'Contador / Auditoría',
    shortLabel: 'Contabilidad',
    workspace: '/contabilidad',
    color: '#EC4899',
    accentBg: 'rgba(236, 72, 153, 0.14)',
    summary: 'Libro de ventas/compras, cálculo fiscal IVA/IT, arqueos por turno y rentabilidad (solo lectura operativa).',
    canList: ['Consultar ventas, compras e impuestos consolidados', 'Auditar cierres de caja por turno', 'Analizar márgenes por producto y exportar CSV'],
    cannotList: ['Alterar existencias o lotes', 'Registrar ventas ni anular facturas', 'Modificar usuarios o catálogo'],
    permissions: ['accounting:read', 'accounting:export', 'billing:view', 'inventory:read'],
  },
};

export const ROLE_ORDER = ['admin', 'cajero', 'facturacion', 'regente', 'almacen', 'contador'];

export const WORKSPACE_REQUIRED_ROLE = {
  '/admin': ['admin'],
  '/pos': ['admin', 'cajero'],
  '/facturacion': ['admin', 'facturacion'],
  '/farmacia': ['admin', 'regente'],
  '/almacen': ['admin', 'almacen'],
  '/contabilidad': ['admin', 'contador'],
};

export function hasPermission(role, permission) {
  const def = ROLES[role];
  if (!def) return false;
  if (def.permissions.includes('*')) return true;
  return def.permissions.includes(permission);
}

export function canAccessWorkspace(role, workspacePath) {
  if (!role || !workspacePath) return false;
  const cleanPath = workspacePath.startsWith('/') ? workspacePath : `/${workspacePath}`;
  const allowed = WORKSPACE_REQUIRED_ROLE[cleanPath];
  if (!allowed) return false;
  return allowed.includes(role);
}

export function getDefaultRouteForRole(role) {
  return ROLES[role]?.workspace || '/';
}
