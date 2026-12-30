import { Router } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { loginLimiter } from '../middleware/rateLimiters.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

function safeCompare(a = '', b = '') {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

router.post('/login', loginLimiter, (req, res) => {
  const { password } = req.body || {};
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminPassword) {
    return res.status(500).json({ message: 'ADMIN_PASSWORD non configuré sur le serveur.' });
  }

  if (!password || !safeCompare(password, adminPassword)) {
    return res.status(401).json({ message: 'Mot de passe incorrect.' });
  }

  const token = jwt.sign({ role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '12h' });
  res.json({ token });
});

router.get('/verify', requireAdmin, (_req, res) => {
  res.json({ valid: true });
});

export default router;
