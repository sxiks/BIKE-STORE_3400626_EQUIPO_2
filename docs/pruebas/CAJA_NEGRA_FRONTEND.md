# Pruebas de caja negra · Frontend (interfaz)

> **Para qué sirve:** comprobar, como lo haría un usuario, que cada pantalla hace lo que piden los casos de uso: se hace clic, se escribe y se mira el resultado, sin leer el código.
> **Cuándo usarla:** al terminar un cambio en el frontend, al revisar un PR que toca pantallas y antes de cada release.
> ← Volver a la [guía de pruebas](README.md) · Términos desconocidos: [GLOSARIO](../GLOSARIO.md)

**Requisitos:** la base, la API (`npm run dev` en `backend/`) y el frontend (`npm run dev` en `frontend/`) corriendo, como en la [guía de ejecución](../GUIA_EJECUCION_LOCAL.md). Abre `http://localhost:5173` en una ventana privada (así empiezas sin sesión ni carrito guardado).

**Cómo usarla:** sigue las secciones en orden, porque algunas usan lo que creó la anterior (el cliente de la sección 2 compra en la 3). Cada caso tiene los pasos y lo que debe pasar; marca la casilla si coincide. No hace falta hacer todo en cada cambio: el [README](README.md#qué-probar-según-lo-que-cambiaste) dice qué secciones tocan a cada parte.

**Datos que vas a usar:**

| Qué | Valor |
|---|---|
| Admin | `admin@bikestore.local` / `CambiaEsta123` (o la `ADMIN_PASSWORD` de tu `backend/.env`) |
| Cliente nuevo | Un correo que no exista, por ejemplo `prueba.<fecha>@correo.com`, contraseña `Segura123` |
| Tarjeta aprobada | `4111 1111 1111 1111` |
| Tarjeta rechazada | `4111 1111 1111 0000` (termina en `0000`) |

---

## 1. Tienda sin sesión (CU-01 a CU-06)

**FN-01 · Ver el catálogo (CU-01)**
1. Abre `http://localhost:5173`.
- [ ] Se ven las tarjetas de los productos activos con imagen, nombre, precio y "Stock disponible: N".
- [ ] Si hay un producto agotado, dice "Agotado" y "Sin unidades disponibles", y su botón de agregar está desactivado.

**FN-02 · Filtrar y ordenar (CU-02)**
1. Elige una categoría en el filtro de categorías.
2. En "Ordenar por", elige "Precio: menor a mayor" y luego "Precio: mayor a menor".
- [ ] Solo quedan productos de esa categoría y la dirección de la página cambia (`?categoria=…`).
- [ ] El orden de los precios cambia en cada opción.
- [ ] Al recargar la página, el filtro y el orden se conservan.

**FN-03 · Buscar sin resultados**
1. Escribe en "Buscar productos…" una palabra que no exista, por ejemplo `zzzz`.
- [ ] Aparece "Ningún producto coincide con tu búsqueda. Prueba con otra palabra."

**FN-04 · Detalle del producto**
1. Haz clic en el nombre de un producto.
- [ ] Se abre su página con galería, categoría, precio, existencias y descripción, y un enlace para volver a la tienda.

**FN-05 · Carrito vacío (CU-04 2.1)**
1. Abre el carrito (botón "Abrir carrito" de la barra).
- [ ] Dice "Tu carrito está vacío." y ofrece "Ver el catálogo"; el enlace cierra el panel.

**FN-06 · Agregar al carrito (CU-03)**
1. Agrega un producto desde su tarjeta y otro desde su página de detalle.
- [ ] Cada vez aparece el aviso "«nombre del producto» se agregó al carrito."
- [ ] El contador del carrito suma las unidades.

**FN-07 · Cambiar cantidades (CU-05, decisión P)**
1. Abre el carrito y usa los botones + y − de una línea.
2. Escribe en la cantidad un número mayor que las existencias del producto.
3. Baja la cantidad a 1 y pulsa − otra vez.
- [ ] Los subtotales y el total se actualizan solos.
- [ ] Con una cantidad mayor que el stock, la cantidad se corrige al máximo y aparece "Este es el máximo de producto disponible en stock".
- [ ] En 1, aparece "Esta es la cantidad mínima (1). ¿Deseas eliminar «…» del carrito?" con el botón "Sí, eliminar".

**FN-08 · Casos del instructor**
- [ ] Recorre los casos 1 a 12 de [CHECKLIST_CARRITO_INSTRUCTOR](CHECKLIST_CARRITO_INSTRUCTOR.md) con productos de Bike Store (la nota del inicio explica cómo).

**FN-09 · El carrito del visitante se conserva (CU-06, decisión D1)**
1. Con productos en el carrito, recarga la página.
- [ ] El carrito sigue igual.

---

## 2. Cuenta: registro, sesión y recuperación (CU-09, CU-10, CU-11)

**FN-10 · Registro con errores (CU-09 4.1)**
1. Ve a `/registro` y pulsa "Registrarme" sin llenar nada.
2. Escribe una contraseña de 7 caracteres y luego una sin mayúscula.
- [ ] Aparece un error junto a cada campo vacío.
- [ ] La lista de reglas de la contraseña marca qué falta (8 caracteres, mayúscula, minúscula, número).

**FN-11 · Registro correcto (CU-09)**
1. Regístrate con el cliente nuevo de la tabla de datos.
- [ ] Te lleva al inicio de sesión con el aviso "Cuenta creada. Ya puedes iniciar sesión".
- [ ] Registrarte otra vez con el mismo correo, en mayúsculas, muestra que el correo ya está registrado.

**FN-12 · Inicio de sesión (CU-10)**
1. Intenta entrar con una contraseña incorrecta.
2. Entra con la correcta, con productos en el carrito de visitante (de la sección 1).
- [ ] Con la incorrecta: "Credenciales incorrectas".
- [ ] Con la correcta: aparece "Pasamos a tu cuenta los productos que agregaste antes de iniciar sesión." y el carrito conserva las unidades (D1).

**FN-13 · Recuperar la contraseña (CU-11, decisión O)**
1. Cierra sesión. En el inicio de sesión, pulsa "¿Olvidaste tu contraseña?".
2. Pide la recuperación con un correo que no exista; luego con el del cliente.
3. En modo desarrollo aparece "Modo desarrollo." con el enlace "Restablecer contraseña": ábrelo y pon `Nueva1234` dos veces.
4. Entra con la contraseña nueva.
- [ ] Los dos correos reciben **el mismo mensaje** (no revela qué cuentas existen).
- [ ] Solo el correo registrado muestra el enlace de desarrollo.
- [ ] La contraseña nueva funciona y la anterior ya no.

Detalles del token y cómo probarlo sin pantalla: [guía de pruebas locales, sección 1](GUIA_PRUEBAS_LOCALES.md#1-recuperación-de-contraseña-cu-11).

---

## 3. Compra con pago simulado (CU-07, CU-08)

Con sesión de cliente y productos en el carrito.

**FN-14 · Resumen (CU-07)**
1. En el carrito, pulsa "Comprar".
- [ ] Se abre "Finalizar compra" en el paso 1 (Resumen), con las líneas, el total de unidades y el total de la compra.

**FN-15 · Datos de envío (CU-08 4.2)**
1. Pulsa "Continuar con el envío" y luego "Continuar al pago" sin llenar nada.
2. Llena todos los campos y continúa.
- [ ] Sin datos: un error junto a cada campo y no avanza.
- [ ] Con datos: se crea el pedido con un número `BS-AAAA-NNNNNN` y el carrito queda vacío.

**FN-16 · Pago rechazado y reintento (CU-08 4.4, decisión F)**
1. Paga con la tarjeta rechazada.
- [ ] Aparece "El pago fue rechazado." con la explicación de que puedes intentarlo de nuevo sobre el mismo pedido, y el formulario de pago sigue disponible.

**FN-17 · Pago aprobado (CU-08)**
1. Paga con la tarjeta aprobada.
- [ ] Aparece "¡Pago aprobado! Tu pedido BS-… está pagado." y la página del pedido.
- [ ] En los pagos del pedido solo se ven los últimos 4 dígitos.

**FN-18 · Mis pedidos**
1. Ve a "Mis pedidos".
- [ ] El pedido aparece en la lista, de primero, con su estado; el detalle muestra los dos pagos (rechazado y aprobado).

Las reglas completas del pago simulado están en la [guía de pruebas locales, sección 2](GUIA_PRUEBAS_LOCALES.md#2-pago-simulado-cu-08).

---

## 4. Panel de administración (CU-12 a CU-21)

Cierra la sesión del cliente y entra como admin.

**FN-19 · El admin solo ve su panel**
1. Entra como admin y luego intenta abrir `http://localhost:5173/`.
- [ ] Llegas a `/admin` en los dos casos; el admin no ve la tienda ni el carrito (decisión K).

**FN-20 · Productos: listar, buscar y crear (CU-12, CU-15)**
1. Abre "Productos". Busca por nombre y filtra por categoría y estado.
2. Pulsa "Nuevo producto", llena los datos con una imagen jpg, png o webp y pulsa "Crear producto".
3. Repite con el mismo nombre en la misma categoría.
- [ ] La búsqueda filtra mientras escribes; una búsqueda sin coincidencias lo explica.
- [ ] Al crear: "Se creó … Ahora puedes agregar más imágenes a su galería."
- [ ] Con el nombre repetido, el formulario marca el campo nombre.

**FN-21 · Productos: editar, galería e inactivar (CU-13, CU-14)**
1. Edita el producto creado, cambia el precio y pulsa "Guardar cambios".
2. Agrega dos imágenes a la galería, cámbialas de orden y elige una como portada.
3. En el listado, inactívalo y confirma con "Sí, inactivar".
- [ ] "Se guardaron los cambios de …" y el precio nuevo se ve en el listado.
- [ ] El orden y la portada se conservan al recargar.
- [ ] "… quedó inactivo: ya no se ve en la tienda." y en la tienda ya no aparece.

**FN-22 · Categorías (decisión M)**
1. Abre "Categorías", crea una y renómbrala.
2. Mira una categoría que tenga productos y elimina la que creaste.
- [ ] "Se creó la categoría …" y "La categoría ahora se llama …".
- [ ] Una categoría con productos muestra cuántos tiene y su botón de eliminar está desactivado.
- [ ] La categoría vacía se elimina tras confirmar con "Sí, eliminar".

**FN-23 · Usuarios (CU-19, CU-20, CU-21)**
1. Abre "Usuarios" y busca al cliente de la sección 2 por nombre o correo.
2. Desactívalo y confirma con "Sí, desactivar".
3. En otra ventana privada, entra como ese cliente; luego reactívalo desde el admin.
4. Intenta cambiarte el rol o el estado a ti mismo.
- [ ] El cliente desactivado no puede entrar y ve que su cuenta está desactivada; reactivado, entra de nuevo.
- [ ] El admin no puede cambiar su propio rol ni su estado.

**FN-24 · Pedidos (decisión N)**
1. Abre "Pedidos", busca el pedido de la sección 3 por número o por correo, y filtra por estado.
2. Abre su detalle.
- [ ] El pedido aparece con su cliente y estado; el detalle muestra líneas, envío y pagos.

**FN-25 · Tablero e informes (CU-16, CU-17, CU-18)**
1. Abre "Tablero". Aplica un filtro de fechas y una categoría.
2. Aplica un rango sin ventas, por ejemplo enero de 2020.
3. Descarga el informe en Excel y en PDF.
- [ ] Se ven ventas totales, pedidos pagados, unidades vendidas, los 5 más vendidos y las alertas de stock.
- [ ] Los filtros aplicados se ven en la pantalla; sin ventas aparece "Sin ventas en el periodo."
- [ ] "Informe descargado: bike-store-informe-AAAA-MM-DD.xlsx" (y `.pdf`), y los dos archivos abren.

---

## 5. Seguridad y acceso (CU-22, RNF-04)

**FN-26 · Rutas protegidas**
1. Sin sesión, abre `http://localhost:5173/admin`.
2. Como cliente, abre `http://localhost:5173/admin`.
- [ ] Sin sesión te lleva al inicio de sesión y, al entrar como admin, vuelve a `/admin`.
- [ ] El cliente ve "No autorizado" y "Tu cuenta no tiene permisos para ver esta sección."

---

## 6. Mensajes de fallo (RNF-10)

**FN-27 · La API no responde**
1. Con la tienda abierta, detén la API (`Ctrl+C` en su terminal) y recarga la página.
2. Vuelve a encender la API y pulsa "Reintentar".
- [ ] Aparece "No pudimos conectar con la tienda. Revisa tu conexión e inténtalo de nuevo." con "Reintentar", sin textos técnicos.
- [ ] Al reintentar con la API encendida, el catálogo carga.

---

## 7. Pantallas pequeñas, teclado y tema (RNF-01, RNF-02)

**FN-28 · Responsive**
1. Abre las herramientas de desarrollo (F12), activa el modo responsive y pon 375 px de ancho.
2. Recorre la tienda, el detalle, el checkout y las pantallas del panel.
- [ ] No aparece barra de desplazamiento horizontal en ninguna.
- [ ] En el panel, el menú abre y cierra con un clic y se cierra al cambiar de página.

**FN-29 · Teclado**
1. Recorre una pantalla solo con `Tab`, `Shift+Tab` y `Enter`.
- [ ] Siempre se ve dónde está el foco y se llega a todos los botones y campos.

**FN-30 · Tema**
1. Cambia entre tema oscuro y claro y recarga.
- [ ] El tema elegido se conserva.

---

## 8. Navegadores (RNF-09)

- [ ] Antes de una release, repite la lista de la [guía de pruebas locales, sección 5](GUIA_PRUEBAS_LOCALES.md#5-navegadores-de-prueba-rnf-09) en Chrome, Edge y Firefox.

---

## Si un caso falla

1. Repite el caso en una ventana privada nueva, para descartar datos guardados de antes.
2. Abre la consola del navegador (F12 → Consola) y la terminal de la API: copia cualquier error rojo.
3. Reporta en el PR o en el grupo: el ID del caso, los pasos, lo que esperabas, lo que pasó y una captura.

Para saber si el problema está en la pantalla o en la API, repite el caso equivalente en las [pruebas de caja negra del backend](CAJA_NEGRA_BACKEND.md). Para encontrar la causa en el código, sigue con las [pruebas de caja blanca](CAJA_BLANCA.md).
