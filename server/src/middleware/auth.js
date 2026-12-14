import jwt from 'jsonwebtoken';
import { serverHasPermission } from '../core/rbac.js';

export function authenticateJwt(jwtSecret) {
  return (req, res, next) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) {
      return res.status(401).json({ error: 'Token Bearer requerido.' });
    }
    try {
      const payload = jwt.verify(token, jwtSecret);
      req.user = payload;
      return next();
    } catch {
      return res.status(401).json({ error: 'Token inválido o expirado.' });
    }
  };
}

export function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.user || !serverHasPermission(req.user.role, permission)) {
      return res.status(403).json({
        error: `Acceso denegado: rol "${req.user?.role || 'anon'}" sin permiso "${permission}".`,
      });
    }
    return next();
  };
}
