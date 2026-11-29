// Rutas de privacidad. El aviso es público: no requiere autenticación.
// El consentimiento propio usa `autenticarToken`, sin exigir el aviso
// aceptado, porque es la vía para aceptarlo (FR-018, FR-019).

import { Router } from 'express';
import {
  aceptarMiConsentimiento,
  obtenerAvisoVigente,
  obtenerMiConsentimiento,
} from '../controllers/privacidad.controller.js';
import { autenticarToken } from '../middlewares/authentication.js';
import { autorizar, rolesPermitidos } from '../middlewares/authorization.js';

const router = Router();

router.get('/aviso', obtenerAvisoVigente);

router.get(
  '/mi-consentimiento',
  autenticarToken,
  autorizar(...rolesPermitidos('GET /api/privacidad/mi-consentimiento')),
  obtenerMiConsentimiento
);

router.post(
  '/mi-consentimiento',
  autenticarToken,
  autorizar(...rolesPermitidos('POST /api/privacidad/mi-consentimiento')),
  aceptarMiConsentimiento
);

export default router;
