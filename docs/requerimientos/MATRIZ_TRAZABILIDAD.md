# Matriz de trazabilidad · Bike Store

> **Para qué sirve:** une cada requisito (RF y RNF) con su caso de uso, el código que lo implementa, las pruebas que lo comprueban y su estado.
> **Cuándo usarla:** al revisar si un requisito está cumplido, al cambiar código que toca un requisito y antes de cada release.
> ← Volver al [índice de la documentación](../README.md) · Términos desconocidos: [GLOSARIO](../GLOSARIO.md)

**Fuentes:** [RF-Requerimientos_funcionales.docx](RF-Requerimientos_funcionales.docx) (RF-01 a RF-31) y [RNF-Requerimientos_no_funcionales.docx](RNF-Requerimientos_no_funcionales.docx) (RNF-01 a RNF-12), de Isabella Montoya Vasquez y Jean Pierre Cardona Galeano; los casos de uso CU-01 a CU-22 están en los PDF de esta carpeta. Las decisiones que concretan o modifican un CU están en el [ROADMAP](../ROADMAP.md#resueltas).

**Estados:** *Cumplido* (implementado y con prueba automática o verificación registrada), *Parcial* (falta una parte, con el motivo), *Pendiente de verificación* (implementado, falta la comprobación que pide el requisito) y *No verificable* (el requisito remite a un criterio que no está definido).

Estado a la fecha de la auditoría de aceptación de la v0.4.3, con las correcciones de mensajes de los CU (H2-02 a H2-05, H2-08, H2-12 y H2-13) integradas.

## Requisitos funcionales

Rutas de pruebas: backend en `backend/tests/`, frontend en `frontend/src/test/`.

| RF | Requisito | CU | Implementación | Pruebas | Estado |
|----|-----------|----|----------------|---------|--------|
| RF-01 | Consultar el catálogo sin iniciar sesión | CU-01 | `TiendaPage`, `Catalogo` · `GET /productos` (público) · `productos.services` | `productos.test.js`, `catalogo.test.jsx` | Cumplido |
| RF-02 | Imagen, nombre, precio y disponibilidad de cada producto | CU-01 | `ProductCard` · imagen de reemplazo (L) | `catalogo.test.jsx`, `productos.test.js` | Cumplido |
| RF-03 | Filtrar por categoría | CU-02 | `FiltrosCatalogo` · `?categoria=`; aviso de categoría vacía | `productos.test.js`, `catalogo.test.jsx` | Cumplido |
| RF-04 | Ordenar por precio ascendente o descendente | CU-02 | `FiltrosCatalogo` · `?orden=precio_asc\|precio_desc` | `productos.test.js` | Cumplido |
| RF-05 | Agregar al carrito desde el catálogo o el detalle | CU-03 | `ProductCard`, `ProductoPage` · `POST /carrito/items` o carrito del navegador (D1); aviso de confirmación | `carrito.test.js`, `carrito.test.jsx`, `carrito-api.test.jsx`, `detalle.test.jsx` | Cumplido |
| RF-06 | Ver productos, cantidades, subtotales y total del carrito | CU-04 | `CarritoPanel` · `GET /carrito` (totales del backend); invitación al catálogo si está vacío | `carrito.test.js`, `carrito.test.jsx` | Cumplido |
| RF-07 | Modificar cantidades del carrito | CU-05 | `CantidadInput` · `PUT /carrito/items/:id` (D2, decisión P) | `carrito.test.js`, `carrito.test.jsx` | Cumplido |
| RF-08 | Conservar el carrito del cliente | CU-06 | Pedido en estado `carrito` (D3, D12) | `carrito.test.js`, `carrito-pedido.test.js`, `carrito-api.test.jsx` | Cumplido |
| RF-09 | Resumen del pedido antes de pagar | CU-07 | `CheckoutPage`, paso 1 | `checkout.test.jsx` | Cumplido |
| RF-10 | Número único por pedido | CU-08 | Trigger `trg_pedidos_numero`, `UNIQUE (numero_pedido)`, formato `BS-AAAA-NNNNNN` | `pedidos.test.js` | Cumplido |
| RF-11 | Pago simulado con datos de pago y dirección de envío | CU-07, CU-08 | `CheckoutPage`, `FormularioPago` · `POST /pedidos`, `POST /pedidos/:id/pagos` (D, E, F; solo 4 dígitos) | `pedidos.test.js`, `checkout.test.jsx` | Cumplido |
| RF-12 | Confirmación del pago exitoso | CU-08 | Aviso "¡Pago aprobado!" y detalle del pedido | `checkout.test.jsx` | Cumplido |
| RF-13 | Registro con nombre, correo y contraseña | CU-09 | `RegisterPage` · `POST /auth/register` | `auth.test.js`, `recuperacion.test.jsx` | Cumplido |
| RF-14 | Validar el correo al registrarse | CU-09 | Formato (frontend y `validators.js`) y correo único sin distinguir mayúsculas | `auth.test.js`, `validaciones.test.js` | Cumplido |
| RF-15 | Iniciar sesión con correo y contraseña | CU-10 | `LoginPage` · `POST /auth/login` (JWT) | `auth.test.js`, `sesion.test.jsx` | Cumplido |
| RF-16 | Recuperar la contraseña | CU-11 | `RecuperarPage`, `RestablecerPage` · `POST /auth/recuperar` y `/auth/restablecer`; token en `usuarios` (D7, D8, decisiones O y T) | `auth.test.js`, `recuperacion.test.jsx` | **Parcial**: en desarrollo funciona completo; en producción el token solo queda en la consola del servidor hasta que exista el envío por correo (Sprint 5) |
| RF-17 | El admin registra productos | CU-12 | `ProductoFormPage` · `POST /productos` | `productos.test.js`, `productos-admin.test.jsx` | Cumplido |
| RF-18 | El admin actualiza productos | CU-13 | `ProductoFormPage` · `PUT /productos/:id` | `productos.test.js`, `productos-admin.test.jsx` | Cumplido |
| RF-19 | El admin inactiva productos | CU-14 | `ProductosPage` · `PATCH /productos/:id/estado` | `productos.test.js`, `seguridad.test.js` | Cumplido |
| RF-20 | El admin consulta, busca y filtra productos | CU-15 | `ProductosPage`, `ProductosFiltros` · `GET /productos/admin` | `productos.test.js`, `productos-admin.test.jsx` | Cumplido |
| RF-21 | Tablero con métricas y alertas | CU-16 | `DashboardPage` · `GET /dashboard/metricas`, `/dashboard/alertas` | `dashboard.test.js`, `tablero.test.jsx` | Cumplido |
| RF-22 | Ventas totales | CU-16 | `ventas_totales` (solo pedidos pagados) | `dashboard.test.js` | Cumplido |
| RF-23 | Productos más vendidos | CU-16 | `mas_vendidos` y `GraficaMasVendidos` | `dashboard.test.js`, `tablero.test.jsx` | Cumplido |
| RF-24 | Cantidad de pedidos | CU-16 | `cantidad_pedidos` | `dashboard.test.js`, `tablero.test.jsx` | Cumplido |
| RF-25 | Filtrar por fechas y categorías | CU-17 | `FiltrosTablero` · `?desde=&hasta=&categoria=` (J) | `dashboard.test.js`, `tablero.test.jsx` | Cumplido |
| RF-26 | Exportar informes en Excel o PDF | CU-18 | `GET /dashboard/exportar` (D11, decisión Q) · `utils/informe/` | `dashboard-export.test.js`, `tablero.test.jsx`, `servicios-tablero.test.js` | Cumplido |
| RF-27 | El admin consulta los usuarios | CU-19 | `UsuariosPage` · `GET /usuarios` | `usuarios.test.js`, `usuarios.test.jsx` | Cumplido |
| RF-28 | El admin asigna roles | CU-20 | `PATCH /usuarios/:id/rol` (D5) | `usuarios.test.js`, `usuarios.test.jsx` | Cumplido |
| RF-29 | Activar o desactivar cuentas | CU-21 | `PATCH /usuarios/:id/estado` (D6, G) | `usuarios.test.js`, `usuarios.test.jsx` | Cumplido |
| RF-30 | Control de acceso por rol | CU-22 | `ProtectedRoute`, `SinAdmin` · `authenticate`, `authorize` (G, K) | `usuarios.test.js`, `rutas.test.jsx`, `carrito.test.js` | Cumplido |
| RF-31 | Buscar usuarios en el panel | CU-19 | `UsuariosFiltros` · `GET /usuarios?q=` | `usuarios.test.js`, `usuarios.test.jsx` | Cumplido |

Funcionalidades sin RF propio, respaldadas por decisiones del equipo: categorías, eliminar productos y galería (decisión M) y pedidos en el panel del admin (decisión N).

## Requisitos no funcionales

| RNF | Requisito | Criterio usado | Evidencia | Estado |
|-----|-----------|----------------|-----------|--------|
| RNF-01 | Usabilidad: interfaz clara, consistente e intuitiva | Sistema de diseño único y los avisos que piden los CU | `tokens.css` y componentes comunes; avisos de CU-01 a CU-06 y CU-18 con pruebas | Cumplido |
| RNF-02 | Responsive: computador, tableta y móvil | Sin desborde horizontal a 375, 768, 1024 y 1280 px | Medición en las pantallas de la tienda y del panel; `segmentado.css` | Cumplido |
| RNF-03 | Rendimiento del catálogo bajo las condiciones de carga definidas | Las condiciones de carga y el tiempo aceptable no están definidos | Referencia sin carga concurrente: mediana 2,1 ms, p95 3,6 ms en local | No verificable ([pendiente](../ROADMAP.md#pendientes)) |
| RNF-04 | Seguridad: solo usuarios autorizados entran al panel | Rechazo de quien no tiene sesión, rol o cuenta activa | `authenticate`, `authorize`, `ProtectedRoute`; `usuarios.test.js`, `rutas.test.jsx` | Cumplido |
| RNF-05 | Seguridad: contraseñas con hash | Ninguna contraseña en texto plano | bcrypt en registro y restablecimiento (`auth.services.js`) | Cumplido |
| RNF-06 | Integridad de productos, usuarios, pedidos y detalles | Restricciones en la base y transacciones | Claves foráneas, `CHECK`, únicos, `withTransaction` con bloqueo ordenado ([MODELO_DATOS](../diseno-tecnico/MODELO_DATOS.md)) | Cumplido |
| RNF-07 | Disponibilidad en los periodos de pruebas y demostraciones | Los periodos y el despliegue no están definidos | No hay despliegue todavía | No verificable (Sprint 5) |
| RNF-08 | Mantenibilidad: código modular | Capas sin violaciones y lint sin problemas | [ARQUITECTURA](../diseno-tecnico/ARQUITECTURA.md); `npm run lint` en los dos paquetes | Cumplido |
| RNF-09 | Compatibilidad con los navegadores definidos | Chrome, Edge y Firefox estables (decisión S) | Chrome verificado de punta a punta; Edge y Firefox con la [lista de comprobación](../pruebas/GUIA_PRUEBAS_LOCALES.md#5-navegadores-de-prueba-rnf-09) | Pendiente de verificación en Edge y Firefox |
| RNF-10 | Mensajes de error y confirmación comprensibles | Textos en español, sin detalles técnicos, que dicen qué hacer | `services/api.js`, `error.middleware.js`, avisos de los CU; pruebas en `sesion.test.jsx`, `error-middleware.test.js` | Cumplido |
| RNF-11 | Escalabilidad: agregar funciones sin rehacer la solución | Módulos nuevos sin reescribir los existentes | Categorías y galería (M), pedidos del admin (N) y exportación (D11) | Cumplido |
| RNF-12 | Despliegue en un servidor local | La aplicación corre en un servidor local | Funciona en local en modo desarrollo ([GUIA_EJECUCION_LOCAL](../GUIA_EJECUCION_LOCAL.md)); falta el procedimiento en modo producción | **Parcial** (Sprint 5) |

## Cómo mantenerla

- Un PR que cambie el comportamiento de un requisito actualiza su fila (implementación, pruebas o estado).
- Un requisito pasa a *Cumplido* solo con una prueba automática o una verificación registrada, no por revisión del código.
- Si un CU y otra fuente aprobada se contradicen, la regla que manda se registra como decisión en el ROADMAP y se cita aquí.
