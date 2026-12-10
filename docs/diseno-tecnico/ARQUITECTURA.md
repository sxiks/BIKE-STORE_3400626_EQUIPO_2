# Arquitectura en capas · Bike Store

> **Para qué sirve:** explica cómo está organizado el código en [capas](../GLOSARIO.md#arquitectura-capas) y qué puede importar cada una.
> **Cuándo usarlo:** antes de crear un archivo nuevo, y antes de abrir un PR (comprobación de la sección 2).
> ← Volver al [índice de la documentación](../README.md) · Términos desconocidos: [GLOSARIO](../GLOSARIO.md)

## 1. Vista general

```
┌──────────────────────────── frontend/ (Capa de Presentación) ────────────────────────────┐
│ pages/ → components/ → context/ + hooks/ → services/ (api.js) ──── fetch JSON + Bearer JWT─┼──┐
└───────────────────────────────────────────────────────────────────────────────────────────┘  │
┌──────────────────────────── backend/src/ ─────────────────────────────────────────────────┐  │
│ routes/        Capa API: URL + verbo + middlewares                              ◄──────────┼──┘
│ middlewares/   Seguridad transversal: authenticate (JWT + estado/rol en BD), authorize,    │
│                upload (multer), errorHandler                                               │
│ controllers/   Capa API: traduce HTTP ↔ negocio (lee req, responde res). Sin reglas.      │
│ services/      Capa de Negocio: reglas, validaciones, cálculos, transacciones. Sin SQL.    │
│ repositories/  Capa de Acceso a Datos: único lugar con SQL (pg, parámetros $1, $2…).      │
│ config/        env.js (valida .env), db.js (Pool de pg), uploads.js (carpetas)            │
└─────────────────────────────────────────────────────────────────────────────┬─────────────┘
                                                                              ▼
                                     PostgreSQL 15+ (17 en Docker, D13) · database/migrations
```

### Flujo de una petición: pagar un pedido (CU-08)

El mismo recorrido vale para cualquier endpoint: cada capa habla solo con la de abajo, y la transacción la abre el servicio.

```mermaid
sequenceDiagram
    autonumber
    participant UI as FormularioPago (frontend)
    participant API as services/api.js
    participant R as pedidos.routes + authenticate/authorize
    participant C as pedidos.controller
    participant S as pedidos.services.pagar
    participant Repo as pedidos/productos/pagos.repository
    participant DB as PostgreSQL

    UI->>API: pagarPedido(id_pedido, datos)
    API->>R: POST /api/pedidos/:id/pagos (Bearer JWT)
    R->>R: valida el token y lee rol y estado en la base (G)
    R->>C: req autenticado
    C->>S: pagar(idUsuario, idPedido, datos)
    S->>Repo: withTransaction(tx)
    Repo->>DB: bloquea el pedido y sus productos (FOR UPDATE, ORDER BY id_producto)
    S->>S: valida stock (E) y simula el pago (D)
    Repo->>DB: INSERT pagos (solo 4 dígitos) · UPDATE existencias y estado
    S-->>C: resultado (aprobado o rechazado) o AppError (404, 409)
    C-->>API: 201 aprobado · 402 PAGO_RECHAZADO · 404 o 409 con message y code
    API-->>UI: datos, o ApiError con status y code
```

## 2. Regla de dependencia (obligatoria)

Cada capa **solo** importa a la capa inmediatamente inferior ([regla de dependencia](../GLOSARIO.md#regla-dependencia)). Qué hace cada capa: [ruta](../GLOSARIO.md#ruta), [middleware](../GLOSARIO.md#middleware), [controlador](../GLOSARIO.md#controlador), [servicio](../GLOSARIO.md#servicio), [repositorio](../GLOSARIO.md#repositorio-capa).

| Capa | Puede importar | NO puede importar |
|------|----------------|-------------------|
| `routes` | `controllers`, `middlewares` | `services`, `repositories`, `db` |
| `middlewares` | `services` (ej. `authenticate` → `usuarios.services`), `config`, `utils` | `repositories`, `db` |
| `controllers` | `services`, `utils/respuesta` | `repositories`, `db` |
| `services` | otros `services`, `repositories` (incluido `transaction.js`), `config`, `utils` | `req`, `res`, `db`, SQL, `middlewares` |
| `repositories` | `config/db` | `AppError` de negocio, `req/res` |

Comprobación rápida antes de abrir un PR (ninguna línea debe imprimir nada):

```bash
grep -rn "config/db" backend/src --include=*.js | grep -v repositories/
grep -rnE "\breq\.|\bres\." backend/src/services backend/src/repositories
grep -rn "middlewares" backend/src/services
```

## 3. Convenciones del backend

- **Nombres de archivo:** `<modulo>.routes.js`, `<modulo>.controller.js`, `<modulo>.services.js`, `<modulo>.repository.js`.
- **Respuesta HTTP uniforme:** éxito `{ ok: true, data?, message? }` con `utils/respuesta.ok()`; error `{ ok: false, message, code?, data? }`. Ver [API_CONTRATOS](API_CONTRATOS.md#formato-de-respuesta).
- **Errores de negocio:** `throw new AppError(mensaje, status, code?, data?)` en `services`. El `error.middleware.js` los convierte en respuesta.
- **Errores async:** Express 5 envía al `errorHandler` cualquier error de un controlador `async`, así que los controladores no necesitan `try/catch`.
- **Cuerpo vacío:** en Express 5, `req.body` es `undefined` si no llega cuerpo. Los controladores pasan `req.body ?? {}`.
- **Validación:** `utils/validators.js` (`id`, `entero`, `precio`, `textoObligatorio`, `validarPassword`…). Un id que no es entero responde 400, nunca 500.
- **Seguridad:**
  - `authenticate` valida el JWT y **consulta el estado y el rol en la base en cada petición**: un usuario desactivado o con rol cambiado pierde el acceso de inmediato.
  - `authorize('admin')` valida el rol.
  - Ocultar un botón en React **no** es seguridad: el backend valida todo.
- **Datos sensibles:**
  - `errorHandler` nunca registra `req.body`, porque puede traer datos de pago.
  - De los pagos solo se guardan los últimos 4 dígitos.
  - Los tokens de recuperación se guardan como SHA-256.

### Acceso a datos con PostgreSQL

- **SQL:** siempre parametrizado (`db.query(sql, [valores])` con `$1, $2…`), nunca concatenando texto del usuario. Lo que no puede ser parámetro, como el `ORDER BY`, sale de una lista cerrada en el repositorio.
- **IDs:** se leen con `RETURNING` (no hay `insertId`). Las PK son `GENERATED ALWAYS AS IDENTITY`: nunca se envía un id al insertar.
- **Tipos:** `config/db.js` convierte NUMERIC (precios) e INT8 (`COUNT`) a `Number`. Las fechas `TIMESTAMPTZ` llegan como `Date` y se envían en ISO UTC.
- **Mayúsculas:** los correos y nombres únicos se comparan con `lower(col) = lower($1)`, que es lo que usan los índices únicos.
- **Transacciones:** con `withTransaction` de `repositories/transaction.js`. Cada función de repositorio recibe un último parámetro opcional `db` (el pool por defecto, o el cliente de la transacción):

  ```js
  await withTransaction(async (tx) => {
    const pedido = await pedidosRepository.crear(idUsuario, envio, tx);
    await pedidosRepository.insertarDetalle(pedido.id_pedido, items, tx);
  });
  ```

- **Bloqueos:** para descontar stock se usa `SELECT … FOR UPDATE ORDER BY id_producto`, que evita deadlocks, y luego `UPDATE … WHERE existencias >= n`.
- **Errores de PostgreSQL:** el servicio traduce los que tienen significado de negocio (ej. 23505 → "El correo ya está registrado"). Los demás los traduce el `errorHandler`: 23505 → 409, 23503 → 409, 23514 → 400, 22P02 → 400.
- **Esquema:** cada cambio es una migración nueva en `database/migrations/`. Ver [database/README](../../database/README.md).

## 4. Mapa de módulos del backend

| Módulo | Rutas | Servicio | Repositorios | CU |
|--------|-------|----------|--------------|----|
| Autenticación | `/api/auth` | `auth.services` | `usuarios` (incluye el token de recuperación, decisión T) | 09, 10, 11, 22 |
| Usuarios (admin) | `/api/usuarios` | `usuarios.services` | `usuarios` | 19, 20, 21 |
| Catálogo y productos | `/api/categorias`, `/api/productos` | `productos.services`, `categorias.services` | `categorias`, `productos`, `producto_imagenes` (galería, decisión M) | 01, 02, 12–15 |
| Carrito | `/api/carrito` | `carrito.services` | `pedidos` (el carrito es un pedido en estado `carrito`, D12), `productos` | 03–07 |
| Pedidos y pagos | `/api/pedidos` (incluye `/api/pedidos/admin`, decisión N) | `pedidos.services` | `pedidos`, `pagos`, `productos` | 07, 08 |
| Tablero | `/api/dashboard` | `dashboard.services` (el informe se arma en `utils/informe/`, D11) | `dashboard`, `categorias` | 16, 17, 18 |

## 5. Convenciones del frontend

| Carpeta | Responsabilidad |
|---------|-----------------|
| `pages/` | Una pantalla por ruta. Orquesta componentes y llama a servicios o contextos. |
| `components/` | Piezas visuales reutilizables. Casi todas reciben datos por props. Dos componentes con una tarea completa llaman a un servicio (nunca a `fetch`): `GaleriaProducto` (`productos.service`, decisión M) y `FormularioPago` (`pedidos.service`, CU-08). |
| `context/` | Estado global (`TemaContext`, `ToastContext`, `AuthContext`, `CarritoContext`). `App.jsx` monta los proveedores en este orden: Router → `TemaProvider` → `ToastProvider` → `AuthProvider` → `CarritoProvider`. |
| `hooks/` | Hooks propios (`useAuth`, `useDebounce`, `usePedido`). |
| `services/` | Único lugar que llama a la API. `api.js` agrega el token Bearer, lanza `ApiError` (`message`, `status`, `code`, `data`) y avisa al `AuthContext` cuando una petición con token recibe 401 o 403 `CUENTA_DESACTIVADA`. |
| `utils/` | Funciones puras (`formato`, `fechas`, `validaciones`, `departamentos`, `storage`, `descarga`…). |
| `assets/` | Sistema de diseño "Noche": `tokens.css` (única fuente de colores, tipografía, espacios, radios y sombras, con un bloque por tema: oscuro y claro), `base.css` (base global y componentes `.btn`, `.campo`, `.input`, `.tarjeta`, `.etiqueta`, `.alerta`…) y un `.css` por vista o componente con clases BEM propias (`barra-cliente`, `barra-admin`, `toast`, `tienda`, `detalle`, `checkout`, `pedidos`, `tablero`, `segmentado`…). |
| `test/` | Pruebas con Vitest y Testing Library. |

- Un componente **nunca** llama a `fetch` directamente: usa una función de `services/`.
- Las páginas del panel `/admin` se cargan aparte (`React.lazy`, auditoría H-09) dentro de un `Suspense` de `AdminLayout`.
- Los mensajes de fallo técnico salen de `services/api.js` (sin conexión, 5xx) y están escritos para la persona usuaria; las pantallas no muestran textos técnicos (RNF-10).
- Las URLs del backend salen de `config/env.js` (`VITE_API_URL`); nunca se escriben a mano.
- Las respuestas se leen como `respuesta.data`. Los errores llegan como `ApiError` y se manejan por su `code` (ver contratos), nunca comparando textos.
- Las secciones privadas usan `components/ProtectedRoute.jsx` con roles: `/admin` solo `admin` y `/cuenta` solo `cliente`. Ocultar o proteger una pantalla no es seguridad: el backend valida el rol en cada petición.
- Dos estructuras de pantalla (rediseño): el cliente y el público usan la barra superior `BarraCliente` (`ClienteLayout`); el admin usa `AdminLayout` con la barra lateral `BarraAdmin` y solo ve su panel (`SinAdmin` lo redirige a `/admin` desde cualquier ruta del cliente).
- Ningún `.css` escribe colores a mano: todo sale de `var(--…)` en `tokens.css`.

## 6. Estado actual (deuda técnica conocida)

| Tema | Situación | Se resuelve en |
|------|-----------|----------------|
| Versiones mayores nuevas de dependencias, sin vulnerabilidades: Vite 8, `@vitejs/plugin-react` 6, `@testing-library/jest-dom` 8 (frontend) y `dotenv` 18 (backend) | `npm audit` en 0; se actualizan cuando haga falta, cada una en su propio PR porque pueden traer cambios incompatibles | Sin sprint fijo |
| Sin ejecutor automático de migraciones ni envío real de correos | Manual con `psql`; token por consola (D8) | Sprint 5 (despliegue) |
| Imágenes en `backend/uploads/` (H-10) | Se perderían en un hosting con disco efímero | Sprint 5 (despliegue) |
| Reglas del React Compiler de `eslint-plugin-react-hooks` | Apagadas; marcarían 15 lugares (H-11) | Por decidir ([ROADMAP](../ROADMAP.md#pendientes)) |

**Resuelto después del Sprint 1:**
- Imágenes de la semilla que no existen en disco: imagen de reemplazo (decisión L, F2.2).
- Bundle principal de 444 kB: las páginas del panel se cargan aparte (H-09).
- Sin lint: ESLint 10 en los dos paquetes, con `--max-warnings 0`.

**Resuelto en el Sprint 1:**
- Dos navbars y dos estilos aislados (`.lab` y `.tienda`): una sola navbar (F1.1) y el sistema de diseño "Montaña Clara" (F2.1). Se eliminaron `lab.css`, `LabLayout` y los estilos sin uso del CRUD de equipos.
- Claves de `localStorage` con prefijo `labcrud_`: ahora son `bikestore_token` y `bikestore_user` (F1.1).
- `ProtectedRoute` sin uso: ahora protege `/admin` y `/cuenta` por rol (F1.2).
