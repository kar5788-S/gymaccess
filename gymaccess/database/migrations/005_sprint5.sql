-- Sprint 5: consentimiento de datos personales y biométricos (R-49, R-56, R-57).
-- Requiere MySQL 8.0.16 o posterior para que se apliquen las restricciones CHECK.
-- Registro de eventos de solo inserción: la aplicación nunca ejecuta UPDATE ni
-- DELETE sobre esta tabla. Sin ALTER, sin seeds y sin migración de datos.
-- Las claves foráneas no llevan ON DELETE ni ON UPDATE: MySQL 8 lo exige para
-- usar esas columnas en restricciones CHECK.

CREATE TABLE IF NOT EXISTS consentimientos (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  cliente_id INT UNSIGNED NULL,
  usuario_id INT UNSIGNED NULL,
  tipo ENUM('datos_personales', 'datos_biometricos') NOT NULL,
  evento ENUM('aceptacion', 'revocacion') NOT NULL,
  version_aviso INT UNSIGNED NULL,
  registrado_por INT UNSIGNED NOT NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_consentimientos_cliente (cliente_id, tipo, id),
  KEY idx_consentimientos_usuario (usuario_id, tipo, id),
  KEY idx_consentimientos_registrado_por (registrado_por),
  CONSTRAINT fk_consentimientos_cliente
    FOREIGN KEY (cliente_id) REFERENCES clientes (id),
  CONSTRAINT fk_consentimientos_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id),
  CONSTRAINT fk_consentimientos_registrado_por
    FOREIGN KEY (registrado_por) REFERENCES usuarios (id),
  -- Exactamente un titular: cliente o usuario.
  CONSTRAINT chk_consentimientos_titular
    CHECK ((cliente_id IS NULL) <> (usuario_id IS NULL)),
  -- El personal solo acepta datos personales.
  CONSTRAINT chk_consentimientos_personal
    CHECK (usuario_id IS NULL OR (tipo = 'datos_personales' AND evento = 'aceptacion')),
  -- Solo se revoca el consentimiento biométrico.
  CONSTRAINT chk_consentimientos_revocacion
    CHECK (evento <> 'revocacion' OR tipo = 'datos_biometricos'),
  -- Toda aceptación indica la versión del aviso.
  CONSTRAINT chk_consentimientos_version
    CHECK (evento <> 'aceptacion' OR version_aviso IS NOT NULL)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
