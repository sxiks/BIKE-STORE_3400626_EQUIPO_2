import { API_URL } from '../config/env';
import { getToken } from '../utils/storage';

// Error de la API con los datos del contrato: { ok: false, message, code?, data? } + status HTTP.
// Las pantallas reaccionan por `code` (tabla de códigos en API_CONTRATOS.md), nunca por el texto.
export class ApiError extends Error {
  constructor(message, { status = 0, code = null, data = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

// api.js no es un componente de React y no puede usar el AuthContext.
// El AuthProvider registra aquí su función para cerrar la sesión cuando la API la rechace.
let manejadorSesionInvalida = null;

export function registrarManejadorSesionInvalida(fn) {
  manejadorSesionInvalida = fn;
  return () => {
    if (manejadorSesionInvalida === fn) manejadorSesionInvalida = null;
  };
}

// Sesión rechazada: token inválido o vencido (401) o cuenta desactivada (403 CUENTA_DESACTIVADA).
// Solo cuenta si la petición llevaba token: un login con la contraseña mal escrita no cierra nada.
function esSesionInvalida(error) {
  return error.status === 401 || (error.status === 403 && error.code === 'CUENTA_DESACTIVADA');
}

// Textos para la persona usuaria cuando la API no da uno (CU, paso "fallo del sistema"): dicen qué pasó
// y que puede reintentar, sin detalles técnicos.
export const MSG_SIN_CONEXION = 'No pudimos conectar con la tienda. Revisa tu conexión e inténtalo de nuevo.';
export const MSG_FALLO_SERVIDOR = 'No pudimos completar la operación. Inténtalo de nuevo en unos minutos.';
export const MSG_FALLO_SOLICITUD = 'No pudimos completar la solicitud. Revisa los datos e inténtalo de nuevo.';

// Hace la petición con el token y, si la API responde un error (JSON del contrato), lanza ApiError y
// aplica el manejo global de sesión inválida. Devuelve la Response para que quien llama lea el cuerpo.
async function pedir(endpoint, { manejarSesion = true, ...options } = {}) {
  const token = getToken();
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {})
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
  } catch {
    throw new ApiError(MSG_SIN_CONEXION);
  }

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    // Un 5xx nunca trae un texto útil para la persona (el backend no usa AppError con 5xx): siempre el genérico.
    const mensaje = response.status >= 500 ? MSG_FALLO_SERVIDOR : data.message || MSG_FALLO_SOLICITUD;
    const error = new ApiError(mensaje, {
      status: response.status,
      code: data.code ?? null,
      data: data.data ?? null
    });

    if (token && manejarSesion && esSesionInvalida(error) && manejadorSesionInvalida) {
      manejadorSesionInvalida(error);
    }
    throw error;
  }

  return response;
}

/**
 * Llama a la API y devuelve el cuerpo { ok: true, data, message? }.
 * Opciones extra: manejarSesion (default true) desactiva el manejo global de sesión inválida.
 */
export async function api(endpoint, options) {
  const response = await pedir(endpoint, options);
  return response.json().catch(() => ({}));
}

// Nombre que el servidor puso en Content-Disposition: attachment; filename="…".
function nombreDeArchivo(response) {
  const cabecera = response.headers?.get?.('Content-Disposition') ?? '';
  return /filename="([^"]+)"/.exec(cabecera)?.[1] ?? null;
}

/**
 * Variante para respuestas que son un archivo (F4 · CU-18): devuelve { blob, nombre }.
 * Los errores siguen llegando en JSON y se lanzan como ApiError, igual que en api().
 */
export async function apiArchivo(endpoint, options) {
  const response = await pedir(endpoint, options);
  return { blob: await response.blob(), nombre: nombreDeArchivo(response) };
}
