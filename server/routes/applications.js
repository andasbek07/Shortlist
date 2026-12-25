import { Router } from 'express';
import { requireSession } from '../middleware/session.js';
import { checkOwner, list, create, update, remove } from '../controllers/applications.js';

const router = Router();
router.use(requireSession);
router.get('/', list);
router.post('/', create);
router.get('/:id', checkOwner, (req, res) => res.json(req.record));
router.put('/:id', checkOwner, update);
router.delete('/:id', checkOwner, remove);
export default router;
