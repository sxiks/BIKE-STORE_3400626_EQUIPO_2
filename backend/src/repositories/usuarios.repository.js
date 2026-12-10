// Acceso a datos de `usuarios`. El correo se compara siempre con lower() (índice uq_usuarios_email).
const pool = require('../config/db');
const { patronContiene } = require('../utils/like');

// El hash del token de recuperación (migración 008) nunca sale en estas columnas.
const COLUMNAS_PUBLICAS = 'id_usuario, nombre, email, rol, estado, created_at';

async function findByEmail(email, db = pool) {
  const { rows } = await db.query(
    `SELECT ${COLUMNAS_PUBLICAS}, password FROM usuarios WHERE lower(email) = lower($1)`,
    [email]
  );
  return rows[0] || null;
}

async function findById(id, db = pool) {
  const { rows } = await db.query(
    `SELECT ${COLUMNAS_PUBLICAS} FROM usuarios WHERE id_usuario = $1`,
    [id]
  );
  return rows[0] || null;
}

// Sesión (CU-22): además de los datos públicos, cuándo se restableció la contraseña por última vez (H-04).
async function findSesion(id, db = pool) {
  const { rows } = await db.query(
    `SELECT ${COLUMNAS_PUBLICAS}, password_cambiada_en FROM usuarios WHERE id_usuario = $1`,
    [id]
  );
  return rows[0] || null;
}

async function existsByEmail(email, db = pool) {
  const { rowCount } = await db.query(
    'SELECT 1 FROM usuarios WHERE lower(email) = lower($1)',
    [email]
  );
  return rowCount > 0;
}

async function create({ nombre, email, passwordHash, rol }, db = pool) {
  const { rows } = await db.query(
    `INSERT INTO usuarios (nombre, email, password, rol)
     VALUES ($1, $2, $3, $4)
     RETURNING id_usuario`,
    [nombre, email, passwordHash, rol]
  );
  return rows[0].id_usuario;
}

// CU-19: búsqueda por nombre o correo, con filtros opcionales.
async function buscar({ q, rol, estado }, db = pool) {
  const condiciones = [];
  const valores = [];

  if (q) {
    valores.push(patronContiene(q));
    condiciones.push(`(nombre ILIKE $${valores.length} OR email ILIKE $${valores.length})`);
  }
  if (rol) {
    valores.push(rol);
    condiciones.push(`rol = $${valores.length}`);
  }
  if (estado) {
    valores.push(estado);
    condiciones.push(`estado = $${valores.length}`);
  }

  const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  const { rows } = await db.query(
    `SELECT ${COLUMNAS_PUBLICAS} FROM usuarios ${where} ORDER BY nombre`,
    valores
  );
  return rows;
}

async function updateRol(id, rol, db = pool) {
  const { rows } = await db.query(
    `UPDATE usuarios SET rol = $2 WHERE id_usuario = $1 RETURNING ${COLUMNAS_PUBLICAS}`,
    [id, rol]
  );
  return rows[0] || null;
}

async function updateEstado(id, estado, db = pool) {
  const { rows } = await db.query(
    `UPDATE usuarios SET estado = $2 WHERE id_usuario = $1 RETURNING ${COLUMNAS_PUBLICAS}`,
    [id, estado]
  );
  return rows[0] || null;
}

// cambiadaEn sale del reloj del backend, el mismo que firma los tokens (ver auth.middleware).
// También borra el token de recuperación: cada token sirve una sola vez (CU-11, decisión T).
async function updatePassword(id, passwordHash, cambiadaEn, db = pool) {
  await db.query(
    `UPDATE usuarios
        SET password = $2, password_cambiada_en = $3,
            token_recuperacion_hash = NULL, token_recuperacion_expira_en = NULL
      WHERE id_usuario = $1`,
    [id, passwordHash, cambiadaEn]
  );
}

// CU-11 · decisión T: guarda el SHA-256 del token y su vencimiento. Sobrescribe el anterior,
// así que pedir un token nuevo anula el que hubiera. El vencimiento se calcula con el reloj de la base.
async function guardarTokenRecuperacion(id, tokenHash, minutos, db = pool) {
  const { rows } = await db.query(
    `UPDATE usuarios
        SET token_recuperacion_hash = $2,
            token_recuperacion_expira_en = now() + make_interval(mins => $3)
      WHERE id_usuario = $1
      RETURNING token_recuperacion_expira_en AS expira_en`,
    [id, tokenHash, minutos]
  );
  return rows[0] || null;
}

// Busca el usuario dueño de un token vigente y bloquea su fila, para que el mismo token no se
// use dos veces en paralelo (dentro de la transacción de restablecerPassword).
async function buscarPorTokenRecuperacion(tokenHash, db = pool) {
  const { rows } = await db.query(
    `SELECT id_usuario FROM usuarios
      WHERE token_recuperacion_hash = $1 AND token_recuperacion_expira_en > now()
      FOR UPDATE`,
    [tokenHash]
  );
  return rows[0] || null;
}

module.exports = {
  findByEmail,
  findById,
  findSesion,
  existsByEmail,
  create,
  buscar,
  updateRol,
  updateEstado,
  updatePassword,
  guardarTokenRecuperacion,
  buscarPorTokenRecuperacion
};
