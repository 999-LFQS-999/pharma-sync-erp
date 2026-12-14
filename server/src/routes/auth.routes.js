import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export function createAuthRouter(db, jwtSecret) {
  const router = express.Router();

  router.post('/login', async (req, res, next) => {
    try {
      const { username, password } = loginSchema.parse(req.body);
      const userRes = await db.query(
        'SELECT id, username, password_hash, full_name, role, branch, active FROM users WHERE LOWER(username) = LOWER($1)',
        [username]
      );
      const user = userRes.rows[0];
      if (!user || !user.active) {
        return res.status(401).json({ error: 'Credenciales inválidas.' });
      }
      const valid = await bcrypt.compare(password, user.password_hash);
      if (!valid) {
        return res.status(401).json({ error: 'Credenciales inválidas.' });
      }

      const safeUser = {
        id: user.id,
        username: user.username,
        name: user.full_name,
        role: user.role,
        branch: user.branch,
      };
      const token = jwt.sign(safeUser, jwtSecret, { expiresIn: '12h' });
      return res.json({ token, user: safeUser });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: 'Usuario y contraseña requeridos.' });
      }
      return next(err);
    }
  });

  return router;
}
