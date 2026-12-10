-- =====================================================================
-- 008_token_recuperacion_en_usuarios.sql
-- Bike Store - el token de recuperacion de contrasena pasa a ser atributo de usuarios
-- (decision T del ROADMAP). PostgreSQL 15+. Ejecutar conectado a la base, DESPUES de la 007.
--
-- La regla de negocio solo permite UN token vigente por usuario (pedir uno nuevo anula el
-- anterior), asi que la tabla tokens_recuperacion (1:N) solo acumulaba filas usadas o vencidas.
--   - token_recuperacion_hash      : SHA-256 en hexadecimal del token (nunca el token).
--                                    NULL = sin recuperacion en curso.
--   - token_recuperacion_expira_en : vencimiento del token. NULL junto con el hash.
--   - Un solo uso: al restablecer, el backend deja las dos columnas en NULL.
-- Se copia el token vigente de quien este a mitad de una recuperacion, para no romper su
-- enlace. Despues se elimina tokens_recuperacion: se pierde el historial de tokens usados o
-- vencidos, que ningun requisito usa.
-- Todo en una transaccion: si algo falla, la base queda como estaba.
-- No se puede ejecutar dos veces (ADD COLUMN fallaria): se aplica una sola vez por base.
-- =====================================================================
BEGIN;

ALTER TABLE usuarios
    ADD COLUMN token_recuperacion_hash      CHAR(64)    NULL,
    ADD COLUMN token_recuperacion_expira_en TIMESTAMPTZ NULL,
    ADD CONSTRAINT ck_usuarios_token_recuperacion
        CHECK ((token_recuperacion_hash IS NULL) = (token_recuperacion_expira_en IS NULL));

-- Cada token es irrepetible y se busca por su hash al restablecer. Parcial: muchos usuarios
-- tienen NULL (sin recuperacion en curso).
CREATE UNIQUE INDEX uq_usuarios_token_recuperacion
    ON usuarios (token_recuperacion_hash)
    WHERE token_recuperacion_hash IS NOT NULL;

UPDATE usuarios u
   SET token_recuperacion_hash      = t.token_hash,
       token_recuperacion_expira_en = t.expira_en
  FROM (SELECT DISTINCT ON (id_usuario) id_usuario, token_hash, expira_en
          FROM tokens_recuperacion
         WHERE usado_en IS NULL
           AND expira_en > CURRENT_TIMESTAMP
         ORDER BY id_usuario, created_at DESC) t
 WHERE u.id_usuario = t.id_usuario;

DROP TABLE tokens_recuperacion;

COMMENT ON COLUMN usuarios.token_recuperacion_hash IS
    'SHA-256 del token de recuperacion vigente (CU-11). NULL = sin recuperacion en curso.';
COMMENT ON COLUMN usuarios.token_recuperacion_expira_en IS
    'Vencimiento del token de recuperacion. NULL junto con token_recuperacion_hash.';

COMMIT;
