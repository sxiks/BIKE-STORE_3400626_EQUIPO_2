// Traduce los errores a la respuesta uniforme { ok: false, message, code?, data? }.
// IMPORTANTE: nunca registra req.body (puede contener datos de pago).
const multer = require('multer');
const AppError = require('../utils/AppError');

const MSG_ERROR_INESPERADO = 'No pudimos completar la operación. Inténtalo de nuevo en unos minutos.';

// Códigos SQLSTATE de PostgreSQL que pueden llegar si un servicio no los tradujo antes.
const PG_ERRORES = {
  23505: { status: 409, message: 'El registro ya existe' },
  23503: { status: 409, message: 'La operación viola una relación con otro registro' },
  23514: { status: 400, message: 'Los datos no cumplen las reglas de validación' },
  '22P02': { status: 400, message: 'Formato de dato inválido' },
  22003: { status: 400, message: 'Un valor numérico está fuera del rango permitido' }
};

// Express reconoce un manejador de errores porque recibe 4 parámetros: next no se usa, pero debe estar.
// eslint-disable-next-line no-unused-vars
function errorHandler(error, req, res, next) {
  if (error instanceof AppError) {
    const cuerpo = { ok: false, message: error.message };
    if (error.code) cuerpo.code = error.code;
    if (error.data) cuerpo.data = error.data;
    return res.status(error.status).json(cuerpo);
  }

  if (error instanceof multer.MulterError) {
    const message = error.code === 'LIMIT_FILE_SIZE' ? 'La imagen supera el máximo de 2 MB' : 'Error al subir la imagen';
    return res.status(400).json({ ok: false, message });
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ ok: false, message: 'El cuerpo de la solicitud no es JSON válido' });
  }

  // express.json({ limit: '100kb' }) rechaza cuerpos más grandes con este tipo (H-05).
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ ok: false, message: 'El cuerpo de la solicitud supera el tamaño permitido (100 kB)' });
  }

  const pg = PG_ERRORES[error.code];
  if (pg) {
    return res.status(pg.status).json({ ok: false, message: pg.message });
  }

  // El detalle queda solo en el registro del servidor; la persona recibe un texto que la invita a reintentar.
  console.error(`[${req.method} ${req.originalUrl}]`, error.message, error.stack);
  res.status(500).json({ ok: false, message: MSG_ERROR_INESPERADO });
}

module.exports = errorHandler;
module.exports.MSG_ERROR_INESPERADO = MSG_ERROR_INESPERADO;
