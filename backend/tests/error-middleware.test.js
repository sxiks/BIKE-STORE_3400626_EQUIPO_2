// Manejador de errores (error.middleware.js): un error no previsto responde 500 con un texto para la
// persona usuaria, sin el detalle técnico (H2-02). El detalle solo va al registro del servidor.
import { createRequire } from 'node:module';
import { afterEach, describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const errorHandler = require('../src/middlewares/error.middleware.js');
const AppError = require('../src/utils/AppError');

function respuestaFalsa() {
  const res = {};
  res.status = vi.fn(() => res);
  res.json = vi.fn(() => res);
  return res;
}

const req = { method: 'GET', originalUrl: '/api/prueba' };

afterEach(() => vi.restoreAllMocks());

describe('errorHandler', () => {
  it('un error inesperado responde 500 con el mensaje para la persona, sin el detalle', () => {
    const registro = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = respuestaFalsa();

    errorHandler(new Error('relation "x" does not exist'), req, res, () => {});

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ ok: false, message: errorHandler.MSG_ERROR_INESPERADO });
    expect(errorHandler.MSG_ERROR_INESPERADO).toMatch(/inténtalo de nuevo/i);
    expect(JSON.stringify(res.json.mock.calls[0][0])).not.toMatch(/relation/);
    expect(registro).toHaveBeenCalledWith('[GET /api/prueba]', 'relation "x" does not exist', expect.any(String));
  });

  it('un AppError conserva su estado y su mensaje', () => {
    const res = respuestaFalsa();

    errorHandler(new AppError('El producto no existe', 404), req, res, () => {});

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ ok: false, message: 'El producto no existe' });
  });
});
