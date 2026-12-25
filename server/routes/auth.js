import { Router } from 'express';
import { login, logout, register } from '../controllers/auth.js';
import { requireSession } from '../middleware/session.js';

const router = Router();
router.post('/register', register);
router.post('/login', login);
router.get('/me', requireSession, (req, res) => res.json(req.user));
router.post('/logout', requireSession, logout);
export default router;
