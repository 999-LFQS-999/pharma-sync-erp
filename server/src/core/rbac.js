export const SERVER_ROLES = {
  admin: ['*'],
  cajero: ['pos:sell', 'pos:shift', 'catalog:read', 'invoice:print'],
  facturacion: ['billing:view', 'billing:void', 'billing:export', 'invoice:print'],
  regente: ['pharmacy:manage', 'pharmacy:magistral', 'catalog:read', 'inventory:read'],
  almacen: ['warehouse:receive', 'warehouse:po', 'warehouse:writeoff', 'inventory:read'],
  contador: ['accounting:read', 'accounting:export', 'billing:view', 'inventory:read'],
};

export function serverHasPermission(role, perm) {
  const perms = SERVER_ROLES[role];
  if (!perms) return false;
  if (perms.includes('*')) return true;
  return perms.includes(perm);
}
