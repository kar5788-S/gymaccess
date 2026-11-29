// Sprint 6: verificación pública del servicio (sin autenticación).

import { Router } from 'express';
import { estado } from '../controllers/health.controller.js';

const router = Router();

router.get('/', estado);

export default router;
