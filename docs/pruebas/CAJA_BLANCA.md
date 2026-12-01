# Pruebas de caja blanca · Validar un cambio desde el código

> **Para qué sirve:** comprobar un cambio **mirando el código**: qué se modificó, qué caminos tiene (cada `if`, cada error) y si hay una prueba automática que recorra cada uno. Sirve igual para el frontend y para el backend.
> **Cuándo usarla:** en cada cambio, antes de abrir el PR; y al revisar el PR del otro integrante.
> ← Volver a la [guía de pruebas](README.md) · Términos desconocidos: [GLOSARIO](../GLOSARIO.md)

**Caja blanca frente a caja negra:** en caja negra solo importa lo que entra y lo que sale ([backend](CAJA_NEGRA_BACKEND.md), [frontend](CAJA_NEGRA_FRONTEND.md)). En caja blanca se abre el código y se diseña una prueba por cada camino. Se complementan: la caja negra encuentra que algo falla; la caja blanca dice por qué y deja una prueba para que no vuelva a pasar.

**Requisitos:** el proyecto instalado con `npm ci` en cada paquete y, para el backend, la base de pruebas lista (`npm run test:db`, ver [backend/README](../../backend/README.md#pruebas-automatizadas)).

---

## El proceso en 8 pasos

Copia esta lista en la descripción del PR o tenla abierta mientras trabajas.

- [ ] 1. Ver qué cambió
- [ ] 2. Revisar el código con las reglas del proyecto
- [ ] 3. Listar los caminos del código cambiado
- [ ] 4. Pasar el lint
- [ ] 5. Correr las pruebas del área que tocaste
- [ ] 6. Escribir o ajustar una prueba por cada camino nuevo
- [ ] 7. Comprobar que la prueba nueva falla sin tu cambio
- [ ] 8. Correr todo y construir

### 1. Ver qué cambió

Desde la raíz del repositorio, en tu rama:

```bash
git fetch origin
git status                                   # archivos sin guardar en un commit
git diff --stat origin/develop...HEAD        # qué archivos cambió tu rama frente a develop
git diff origin/develop...HEAD -- frontend/  # el detalle, solo del frontend (o backend/)
```

- [ ] Todo lo que aparece es parte de la tarea; no hay archivos que cambiaste por error ni reformateos de archivos ajenos.
- [ ] No aparece ningún `.env`, `node_modules/`, `uploads/` ni `dist/`.

### 2. Revisar el código con las reglas del proyecto

Lee tu propio diff como si fuera de otra persona. Las reglas completas están en [ARQUITECTURA](../diseno-tecnico/ARQUITECTURA.md) y [CONTRIBUTING](../../CONTRIBUTING.md).

**Backend**
- [ ] Las capas se respetan: `routes` → `controllers` → `services` → `repositories`. El SQL solo está en `repositories/`; las reglas de negocio, solo en `services/`.
- [ ] Todo dato que llega del usuario se valida con `utils/validators.js` y un dato inválido responde `400` con `AppError`, nunca `500`.
- [ ] El SQL es parametrizado (`$1, $2…`), nunca texto del usuario concatenado.
- [ ] Una operación que cambia varias tablas va dentro de `withTransaction`.
- [ ] Un error que el frontend debe distinguir lleva `code` y está en el [contrato](../diseno-tecnico/API_CONTRATOS.md).
- [ ] Nada guarda ni registra el número completo de un medio de pago (R5).

**Frontend**
- [ ] Ningún componente llama a `fetch`: usa una función de `services/`.
- [ ] Los errores se manejan por su `code` (`error.code === 'SIN_STOCK'`), no comparando textos.
- [ ] Los textos que ve el usuario están en español claro, sin detalles técnicos (RNF-10).
- [ ] El número de tarjeta solo vive en el estado del formulario; no va a `localStorage` ni al contexto (R5).
- [ ] Los hooks (`useState`, `useEffect`…) se llaman siempre en el mismo orden, nunca dentro de un `if` (el lint lo revisa).

### 3. Listar los caminos del código cambiado

Por cada función que tocaste, cuenta sus caminos: cada `if`/`else`, cada `?:`, cada `try`/`catch` y cada `throw` abre uno. El objetivo es una prueba por camino (**cobertura de ramas**), con los valores justo en el borde de cada condición (**valores límite**).

**Ejemplo real.** Las pruebas de caja negra del backend encontraron que `GET /dashboard/metricas?desde=2026-02-30` respondía `500`. La función responsable, `fechaOpcional` en `backend/src/utils/validators.js`, quedó así:

```js
function fechaOpcional(valor, campo) {
  if (valor === undefined || valor === '') return null;                                  // camino A
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(valor) ? new Date(`${valor}T00:00:00Z`) : null;
  if (!fecha || Number.isNaN(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== valor) {
    throw new AppError(`El campo ${campo} debe tener formato AAAA-MM-DD`, 400);         // caminos B, C, D
  }
  return valor;                                                                          // camino E
}
```

| Camino | Entrada de prueba | Resultado esperado | Dónde está la prueba |
|---|---|---|---|
| A · sin fecha | sin `desde` | sin filtro (`null`) | `dashboard.test.js` (filtros por defecto) |
| B · formato distinto | `15-03-2026`, `2026/03/01` | `400` | `dashboard.test.js`, `pedidos-admin.test.js` |
| C · mes imposible | `2026-13-01` | `400` | `dashboard-export.test.js` |
| D · día que no existe en ese mes | `2026-02-30`, `2026-04-31`, `2027-02-29` | `400` (antes del arreglo: `500`) | `dashboard.test.js`, `dashboard-export.test.js`, `pedidos-admin.test.js` |
| E · fecha válida, incluido el borde | `2026-03-15`; `2028-02-29` (bisiesto) | `200` | `dashboard.test.js` |

El camino D era el que faltaba: ninguna prueba usaba un día inexistente, por eso el defecto pasó.

### 4. Pasar el lint

```bash
cd frontend && npm run lint     # o: cd backend && npm run lint
```

- [ ] Termina sin errores ni advertencias (el proyecto usa `--max-warnings 0`).

### 5. Correr las pruebas del área que tocaste

Mientras trabajas no hace falta correr todo: corre el archivo de pruebas del área.

```bash
# Frontend (desde frontend/)
npx vitest run src/test/carrito.test.jsx              # un archivo
npx vitest run src/test/carrito.test.jsx -t "mínimo"  # solo las pruebas cuyo nombre contiene "mínimo"
npm run test:watch                                    # repite las pruebas al guardar

# Backend (desde backend/, con la base de pruebas lista)
npx vitest run tests/dashboard.test.js
npx vitest run tests/dashboard.test.js -t "día que no existe"
```

**Qué archivo prueba cada área**

| Área | Frontend (`frontend/src/test/`) | Backend (`backend/tests/`) |
|---|---|---|
| Catálogo, filtros y detalle | `catalogo.test.jsx`, `detalle.test.jsx` | `productos.test.js` |
| Carrito | `carrito.test.jsx` (casos del instructor), `carrito-api.test.jsx` | `carrito.test.js`, `carrito-pedido.test.js` |
| Checkout y pago | `checkout.test.jsx` | `pedidos.test.js` |
| Mis pedidos | `pedidos.test.jsx` | `pedidos.test.js` |
| Registro, sesión y recuperación | `sesion.test.jsx`, `recuperacion.test.jsx`, `validaciones.test.js` | `auth.test.js`, `seguridad.test.js` |
| Rutas protegidas | `rutas.test.jsx` | `usuarios.test.js` (401 y 403) |
| Usuarios del panel | `usuarios.test.jsx` | `usuarios.test.js` |
| Productos, galería y categorías del panel | `productos-admin.test.jsx`, `galeria.test.jsx`, `categorias-admin.test.jsx` | `productos.test.js`, `categorias.test.js` |
| Pedidos del panel | `pedidos-admin.test.jsx` | `pedidos-admin.test.js` |
| Tablero e informes | `tablero.test.jsx`, `servicios-tablero.test.js` | `dashboard.test.js`, `dashboard-export.test.js` |
| Mensajes de error de la API | `sesion.test.jsx` (bloque de `api`) | `error-middleware.test.js` |
| Barra, tema y diseño | `barra-admin.test.jsx`, `tema.test.jsx`, `rediseno.test.jsx` | — |
| Arranque sin base de datos | — | `arranque.test.js` |

### 6. Escribir o ajustar una prueba por cada camino nuevo

Copia la forma de una prueba vecina del mismo archivo. Las dos formas del proyecto son estas.

**Frontend:** se simula el servicio (no hay API real), se dibuja la app en una ruta y se busca lo que vería el usuario.

```jsx
import { vi, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import { renderApp } from "./utils";
import { listarProductos } from "../services/productos.service";

vi.mock("../services/productos.service", async () => (await import("./fixtures/catalogo")).servicioSimulado());

it("con el catálogo vacío lo informa", async () => {
  listarProductos.mockResolvedValue({ ok: true, data: [] });   // la entrada: la API responde una lista vacía
  renderApp("/");
  expect(await screen.findByText("Por el momento el catálogo no tiene productos. Vuelve pronto.")).toBeInTheDocument();
});
```

**Backend:** se llama a la API real con Supertest contra la base `bike_store_test`, con usuarios creados por la prueba.

```js
import { createRequire } from 'node:module';
import { beforeEach, expect, it } from 'vitest';
const require = createRequire(import.meta.url);
const db = require('./helpers/db.js');
const { registrarYEntrar, conToken } = require('./helpers/sesion.js');

let admin;
beforeEach(async () => {
  await db.limpiarUsuarios();
  admin = conToken(await registrarYEntrar({ nombre: 'Admin', email: 'admin@prueba.local' }, 'admin'));
});

it('400 con un día que no existe', async () => {
  const res = await admin.get('/api/dashboard/metricas?desde=2026-02-30');
  expect(res.status).toBe(400);
  expect(res.body.ok).toBe(false);
});
```

Reglas para que la prueba sirva:
- [ ] El nombre dice qué comportamiento se espera, en español (`"400 con un día que no existe"`), no cómo está hecho.
- [ ] Busca lo que ve el usuario (texto, rol, etiqueta), no clases CSS ni detalles internos.
- [ ] Deja la base como estaba: usa los ayudantes de `tests/helpers/db.js` (`limpiarUsuarios`, `restaurarProductos`…), como las pruebas vecinas.
- [ ] Un camino de error comprueba el código HTTP y, si lo hay, el `code`.

### 7. Comprobar que la prueba nueva falla sin tu cambio

Una prueba que pasa con y sin el arreglo no prueba nada. Aparta tu cambio un momento y córrela:

```bash
git stash push backend/src/utils/validators.js   # aparta solo el archivo del arreglo
npx vitest run tests/dashboard.test.js           # la prueba nueva debe FALLAR
git stash pop                                    # devuelve el arreglo
npx vitest run tests/dashboard.test.js           # ahora debe PASAR
```

- [ ] Sin el cambio, la prueba nueva falla; con el cambio, pasa.

### 8. Correr todo y construir

```bash
cd backend && npm run lint && npm run test:db && npm test
cd ../frontend && npm run lint && npm test && npm run build
```

- [ ] Todas las pruebas pasan y el build termina. Los números esperados están en la [guía de ejecución, paso 8](../GUIA_EJECUCION_LOCAL.md#8-comprobar-que-todo-funciona); si agregaste pruebas, actualiza ese número en el mismo PR.

---

## Al revisar el PR del otro integrante

- [ ] Leí el diff completo (pasos 1 y 2).
- [ ] Cada camino nuevo tiene su prueba (paso 3), o el PR explica por qué no.
- [ ] Bajé la rama y corrí el paso 8 en mi PC.
- [ ] Si el cambio se ve en pantalla o cambia la API, repetí los casos de caja negra de esa área.

## Cobertura medida (opcional)

Vitest puede medir qué líneas y ramas recorrieron las pruebas (`vitest run --coverage`), pero necesita la dependencia `@vitest/coverage-v8`, que el proyecto no tiene instalada. Agregarla es una decisión del equipo y va en su propio PR (`chore(deps): ...`). Mientras tanto, la tabla del paso 3 es la forma de comprobar los caminos a mano.
