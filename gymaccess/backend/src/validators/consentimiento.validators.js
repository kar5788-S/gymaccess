// Validaciones de consentimientos (contracts/api.md). La aceptación y la
// versión las valida el servicio para responder con sus códigos propios (R-54).

import { body } from 'express-validator';

export const reglasRegistrarConsentimiento = [
  body('tipo')
    .isIn(['datos_personales', 'datos_biometricos'])
    .withMessage('El tipo debe ser datos_personales o datos_biometricos.'),
];

// La revocación elimina el rostro de forma definitiva: exige confirmación.
export const reglasRevocarBiometrico = [
  body('confirmar')
    .custom((valor) => valor === true)
    .withMessage('Debe confirmar la revocación.'),
];
