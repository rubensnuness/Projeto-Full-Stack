import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { login } from '../controllers/auth.controller.js';

const router = Router();

const limitarLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: { erro: 'Muitas tentativas. Tente novamente em alguns minutos.' },
});

router.post('/login', limitarLogin, login);

export default router;
