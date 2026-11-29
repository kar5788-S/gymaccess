// Rutas de consentimientos, montadas en /api/clientes/:id/consentimientos.
// La autenticación la aplica el router de clientes.

import { Router } from 'express';
import {
  consultar,
  consultarHistorial,
  registrar,
  revocar,
} from '../controllers/consentimiento.controller.js';
import {
  reglasRegistrarConsentimiento,
  reglasRevocarBiometrico,
} from '../validators/consentimiento.validators.js';
import { validar } from '../validators/validar.js';
import { autorizar, rolesPermitidos } from '../middlewares/authorization.js';

const router = Router({ mergeParams: true });

router.get(
  '/',
  autorizar(...rolesPermitidos('GET /api/clientes/:id/consentimientos')),
  consultar
);

router.get(
  '/historial',
  autorizar(...rolesPermitidos('GET /api/clientes/:id/consentimientos/historial')),
  consultarHistorial
);

router.post(
  '/',
  autorizar(...rolesPermitidos('POST /api/clientes/:id/consentimientos')),
  reglasRegistrarConsentimiento,
  validar,
  registrar
);

// Solo existe revocación para los datos biométricos (FR-020).
router.post(
  '/biometricos/revocacion',
  autorizar(
    ...rolesPermitidos('POST /api/clientes/:id/consentimientos/biometricos/revocacion')
  ),
  reglasRevocarBiometrico,
  validar,
  revocar
);

export default router;
