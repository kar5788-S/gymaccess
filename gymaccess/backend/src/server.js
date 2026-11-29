// Punto de entrada del backend (ES Modules, sin CommonJS).

import 'dotenv/config';
import app from './app.js';
import { registrar } from './services/auditoria.service.js';
import { validarEntorno } from './config/entorno.js';
import { versionVigente } from './services/aviso.service.js';

const puerto = Number(process.env.PORT || 4000);

let configuracion;
try {
  configuracion = validarEntorno();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

// Sin un aviso de privacidad válido no se debe operar en producción (R-47).
if (configuracion) {
  try {
    versionVigente();
  } catch (error) {
    if (configuracion.modo === 'produccion') {
      console.error(`No se puede iniciar: ${error.mensaje}`);
      process.exitCode = 1;
      configuracion = null;
    } else {
      console.warn(`Advertencia: ${error.mensaje}`);
    }
  }
}

if (configuracion) {
  app.listen(puerto, () => {
    console.log(`API escuchando en el puerto ${puerto} (modo ${configuracion.modo})`);
    registrar({
      usuarioId: null,
      accion: 'validacion_entorno',
      modulo: 'configuracion',
      resultado: 'exitoso',
      descripcion:
        `Configuración ${configuracion.modo} validada; ` +
        `${configuracion.faltantes.length} variable(s) sin definir.`,
    });
  });
}
