# Pruebas de caja negra · Backend (API)

> **Para qué sirve:** comprobar que la API responde lo que promete el [contrato](../diseno-tecnico/API_CONTRATOS.md), mirando solo lo que entra (método, ruta, cuerpo, token) y lo que sale (código HTTP y respuesta), sin leer el código.
> **Cuándo usarla:** al terminar un cambio en el backend, al revisar un PR que toca la API y antes de cada release.
> ← Volver a la [guía de pruebas](README.md) · Términos desconocidos: [GLOSARIO](../GLOSARIO.md)

**Requisitos:** la base y la API corriendo ([guía de ejecución, pasos 4 a 6](../GUIA_EJECUCION_LOCAL.md#4-levantar-la-base-de-datos-con-docker)), `curl` y `node`. En Windows, usa **Git Bash** (viene con Git) para que los comandos funcionen igual; también puedes repetir cada caso en Thunder Client o Postman con el mismo método, ruta y cuerpo.

**Cómo leer cada caso:** cada línea de comando es un caso (`BN-01`, `BN-02`…). Al final de la línea está el código HTTP esperado. La función `probar` imprime el código que llegó y la respuesta. Si el código y el mensaje coinciden, marca la casilla.

**Técnicas que usa esta lista:**

| Técnica | Qué significa | Ejemplo aquí |
|---|---|---|
| Clases de equivalencia | Un caso válido y uno por cada forma de dato inválido | Correo válido, correo sin `@`, correo repetido |
| Valores límite | Probar justo en el borde de una regla | Contraseña de 7 y de 8 caracteres; cantidad igual al stock y una más |
| Control de acceso | La misma petición sin sesión, como cliente y como admin | `GET /usuarios` → 401, 403 y 200 |
| Transiciones de estado | Repetir una acción sobre algo que ya cambió | Pagar dos veces el mismo pedido → 409 |

> **Ojo:** esta lista crea datos en tu base de desarrollo: un cliente nuevo, un pedido pagado (descuenta 1 unidad de stock) y una categoría con un producto que se borran al final. No la corras contra una base que no sea la tuya.

---

## 0. Preparación

Pega este bloque una vez, en la misma terminal donde vas a correr los casos. Cambia `ADMIN_CLAVE` si en `backend/.env` cambiaste `ADMIN_PASSWORD`.

```bash
API=http://localhost:3000/api
ADMIN_CORREO=admin@bikestore.local
ADMIN_CLAVE=CambiaEsta123
SUFIJO=$(date +%s)
CORREO="caja.negra.$SUFIJO@correo.com"

# probar MÉTODO RUTA [JSON] [TOKEN]: imprime "código respuesta"
probar() {
  curl -s -o /tmp/bike-respuesta.json -w "%{http_code} " -X "$1" "$API$2" \
    -H "Content-Type: application/json" ${4:+-H "Authorization: Bearer $4"} ${3:+-d "$3"}
  cat /tmp/bike-respuesta.json; echo
}
# probar_form MÉTODO RUTA TOKEN campos...: lo mismo, con multipart (productos con imagen)
probar_form() {
  local metodo=$1 ruta=$2 token=$3; shift 3
  curl -s -o /tmp/bike-respuesta.json -w "%{http_code} " -X "$metodo" "$API$ruta" \
    -H "Authorization: Bearer $token" "$@"
  cat /tmp/bike-respuesta.json; echo
}
# dato 'expresión': lee un valor de la última respuesta (r es la respuesta)
dato() { node -e "const r=JSON.parse(require('fs').readFileSync('/tmp/bike-respuesta.json','utf8')); console.log($1)"; }

# Imágenes para las pruebas de productos: un PNG real de 1x1 y un texto disfrazado de PNG
echo 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==' | base64 -d > /tmp/bike-prueba.png
echo 'esto no es una imagen' > /tmp/bike-falsa.png

probar GET /health                                                   # BN-00 → 200
```

- [ ] BN-00 · `200` con `"Bike Store API funciona"`

Si `BN-00` no responde, la API no está corriendo: revisa los [problemas frecuentes](GUIA_PRUEBAS_LOCALES.md#4-problemas-frecuentes).

---

## 1. Registro, inicio de sesión y recuperación (CU-09, CU-10, CU-11, CU-22)

```bash
probar POST /auth/register '{"nombre":"Cliente Caja Negra","email":"'$CORREO'","password":"Segura123"}'        # BN-01 → 201
ID_CLIENTE=$(dato 'r.data.id_usuario')
probar POST /auth/register '{"nombre":"Repetido","email":"'${CORREO^^}'","password":"Segura123"}'             # BN-02 → 409
probar POST /auth/register '{"nombre":"Corta","email":"corta.'$SUFIJO'@correo.com","password":"Abc1234"}'     # BN-03 → 400
probar POST /auth/register '{"nombre":"Sin mayuscula","email":"min.'$SUFIJO'@correo.com","password":"abcd1234"}' # BN-04 → 400
probar POST /auth/register '{"nombre":"Correo malo","email":"sin-arroba.correo.com","password":"Segura123"}'   # BN-05 → 400
probar POST /auth/login '{"email":"'$CORREO'","password":"Segura123"}'                                        # BN-06 → 200
CLIENTE=$(dato 'r.data.token')
probar POST /auth/login '{"email":"'$CORREO'","password":"Otra1234"}'                                         # BN-07 → 401
probar POST /auth/login '{}'                                                                                  # BN-08 → 400
probar GET /auth/me "" "$CLIENTE"                                                                             # BN-09 → 200
probar GET /auth/me                                                                                           # BN-10 → 401
probar GET /auth/me "" "token.que.no.sirve"                                                                   # BN-11 → 401
probar POST /auth/login '{"email":"'$ADMIN_CORREO'","password":"'$ADMIN_CLAVE'"}'                             # BN-12 → 200
ADMIN=$(dato 'r.data.token'); ID_ADMIN=$(dato 'r.data.user.id_usuario')
probar POST /auth/recuperar '{"email":"'$CORREO'"}'                                                           # BN-13 → 200
probar POST /auth/recuperar '{"email":"nadie.'$SUFIJO'@correo.com"}'                                          # BN-14 → 200
probar POST /auth/restablecer '{"token":"'$(printf '0%.0s' {1..64})'","password":"Nueva1234"}'                # BN-15 → 400
```

- [ ] BN-01 · `201`, `"Usuario registrado"` y un `id_usuario`
- [ ] BN-02 · `409`: el mismo correo en mayúsculas cuenta como repetido
- [ ] BN-03 · `400`: 7 caracteres, uno menos que el mínimo (D7)
- [ ] BN-04 · `400`: 8 caracteres pero sin mayúscula
- [ ] BN-05 · `400`: correo sin `@`
- [ ] BN-06 · `200` con `token` y `user.rol` igual a `cliente`
- [ ] BN-07 · `401` `"Credenciales incorrectas"` (no dice si el correo existe)
- [ ] BN-08 · `400` `"El correo y la contraseña son obligatorios"`
- [ ] BN-09 · `200` con los datos del cliente y **sin** `password`
- [ ] BN-10 · `401` sin token · BN-11 · `401` con un token inválido
- [ ] BN-12 · `200` con `user.rol` igual a `admin`
- [ ] BN-13 y BN-14 · los dos `200` con **el mismo mensaje** (decisión O). En desarrollo, solo BN-13 trae `data.token_desarrollo`
- [ ] BN-15 · `400` `TOKEN_INVALIDO`

> El límite de intentos de `/auth` es de 30 por IP cada 15 minutos. Si repites esta sección muchas veces y recibes `429` `DEMASIADOS_INTENTOS`, reinicia la API (el contador vive en memoria).

---

## 2. Catálogo público (CU-01, CU-02)

```bash
probar GET /productos                                         # BN-16 → 200
ID_PRODUCTO=$(dato 'r.data.find(p => p.existencias >= 3).id_producto')
STOCK=$(dato 'r.data.find(p => p.existencias >= 3).existencias')
echo "Producto de prueba: $ID_PRODUCTO con $STOCK unidades"
probar GET "/productos?orden=precio_asc"                      # BN-17 → 200
probar GET "/productos?orden=barato"                          # BN-18 → 400
probar GET "/productos?categoria=abc"                         # BN-19 → 400
probar GET "/productos?categoria=999999"                      # BN-20 → 200
probar GET /productos/999999                                  # BN-21 → 404
probar GET /productos/99999999999                             # BN-22 → 400
probar GET /categorias                                        # BN-23 → 200
```

- [ ] BN-16 · `200` solo con productos `activo`; los agotados vienen con `disponible: false`
- [ ] BN-17 · `200` con los precios de menor a mayor
- [ ] BN-18 · `400`: valor de `orden` que no existe
- [ ] BN-19 · `400` `"El campo categoria debe ser un número entero mayor o igual a 1"`
- [ ] BN-20 · `200` con `data: []` (categoría que no existe: lista vacía, no error)
- [ ] BN-21 · `404` · BN-22 · `400` `"El campo id admite como máximo 2147483647"` (nunca `500`)
- [ ] BN-23 · `200` con las categorías

---

## 3. Control de acceso (CU-22, RNF-04, decisión K)

```bash
probar GET /usuarios                                          # BN-24 → 401
probar GET /usuarios "" "$CLIENTE"                            # BN-25 → 403
probar GET /usuarios "" "$ADMIN"                              # BN-26 → 200
probar GET /productos/admin "" "$CLIENTE"                     # BN-27 → 403
probar GET /carrito "" "$ADMIN"                               # BN-28 → 403
probar GET /dashboard/metricas "" "$CLIENTE"                  # BN-29 → 403
```

- [ ] BN-24 · `401` sin sesión
- [ ] BN-25 · `403` para un cliente · BN-26 · `200` para el admin, sin contraseñas en la lista
- [ ] BN-27 y BN-29 · `403`: un cliente no entra a nada del panel
- [ ] BN-28 · `403`: el admin no tiene carrito (K)

---

## 4. Carrito (CU-03 a CU-06)

```bash
probar GET /carrito "" "$CLIENTE"                                                       # BN-30 → 200
probar POST /carrito/items '{"id_producto":'$ID_PRODUCTO',"cantidad":1}' "$CLIENTE"     # BN-31 → 200
probar POST /carrito/items '{"id_producto":'$ID_PRODUCTO',"cantidad":1}' "$CLIENTE"     # BN-32 → 200
probar PUT /carrito/items/$ID_PRODUCTO '{"cantidad":'$STOCK'}' "$CLIENTE"               # BN-33 → 200
probar PUT /carrito/items/$ID_PRODUCTO '{"cantidad":'$((STOCK + 1))'}' "$CLIENTE"       # BN-34 → 400
probar PUT /carrito/items/$ID_PRODUCTO '{"cantidad":0}' "$CLIENTE"                      # BN-35 → 400
probar PUT /carrito/items/$ID_PRODUCTO '{"cantidad":1.5}' "$CLIENTE"                    # BN-36 → 400
probar PUT /carrito/items/$ID_PRODUCTO '{"cantidad":-1}' "$CLIENTE"                     # BN-37 → 400
probar POST /carrito/items '{"id_producto":999999,"cantidad":1}' "$CLIENTE"             # BN-38 → 404
probar DELETE /carrito/items/$ID_PRODUCTO "" "$CLIENTE"                                 # BN-39 → 200
probar DELETE /carrito/items/$ID_PRODUCTO "" "$CLIENTE"                                 # BN-40 → 404
```

- [ ] BN-30 · `200` con un carrito vacío (`id_pedido: null`): consultarlo no lo crea
- [ ] BN-31 · `200` con 1 unidad · BN-32 · `200` con **2**: agregar lo mismo suma (R2)
- [ ] BN-33 · `200`: la cantidad igual al stock es válida (límite)
- [ ] BN-34 · `400` `STOCK_MAXIMO` con `data.maximo` igual al stock (una más que el límite)
- [ ] BN-35 · `400` `CANTIDAD_MINIMA` · BN-36 y BN-37 · `400`: decimal y negativo
- [ ] BN-38 · `404`: producto que no existe
- [ ] BN-39 · `200` y el carrito queda vacío · BN-40 · `404`: ya no está

---

## 5. Pedido y pago simulado (CU-07, CU-08)

Las reglas del pago (dígitos aceptados, `0000` se rechaza) están en la [guía de pruebas locales, sección 2](GUIA_PRUEBAS_LOCALES.md#2-pago-simulado-cu-08).

```bash
ENVIO='{"envio_nombre":"Cliente Caja Negra","envio_telefono":"3001234567","envio_departamento":"Valle del Cauca","envio_ciudad":"Palmira","envio_direccion":"Calle 1 # 2-3"}'
probar POST /pedidos "$ENVIO" "$CLIENTE"                                                    # BN-41 → 400
probar POST /carrito/items '{"id_producto":'$ID_PRODUCTO',"cantidad":1}' "$CLIENTE"         # BN-42 → 200
probar POST /pedidos '{"envio_nombre":"Solo nombre"}' "$CLIENTE"                            # BN-43 → 400
probar POST /pedidos "$ENVIO" "$CLIENTE"                                                    # BN-44 → 201
ID_PEDIDO=$(dato 'r.data.id_pedido'); NUMERO=$(dato 'r.data.numero_pedido')
probar GET /carrito "" "$CLIENTE"                                                           # BN-45 → 200
probar POST /pedidos/$ID_PEDIDO/pagos '{"medio_pago":"tarjeta_debito","numero":"411111111111"}' "$CLIENTE"      # BN-46 → 400
probar POST /pedidos/$ID_PEDIDO/pagos '{"medio_pago":"tarjeta_debito","numero":"4111111111110000"}' "$CLIENTE"  # BN-47 → 402
probar POST /pedidos/$ID_PEDIDO/pagos '{"medio_pago":"tarjeta_debito","numero":"4111 1111 1111 1111"}' "$CLIENTE" # BN-48 → 201
probar POST /pedidos/$ID_PEDIDO/pagos '{"medio_pago":"tarjeta_debito","numero":"4111111111111111"}' "$CLIENTE"  # BN-49 → 409
probar GET /pedidos/$NUMERO "" "$CLIENTE"                                                   # BN-50 → 200
probar GET /pedidos/$NUMERO "" "$ADMIN"                                                     # BN-51 → 200
probar POST /pedidos/$ID_PEDIDO/pagos '{"medio_pago":"tarjeta_debito","numero":"4111111111111111"}' "$ADMIN"    # BN-52 → 403
probar GET /productos/$ID_PRODUCTO                                                          # BN-53 → 200
```

- [ ] BN-41 · `400` `CARRITO_VACIO`
- [ ] BN-43 · `400`: faltan datos de envío, y el carrito sigue igual
- [ ] BN-44 · `201`, estado `pendiente` y `numero_pedido` con formato `BS-AAAA-NNNNNN`
- [ ] BN-45 · `200` con el carrito vacío: se vació al confirmar, no al pagar
- [ ] BN-46 · `400`: tarjeta de 12 dígitos (el mínimo es 13)
- [ ] BN-47 · `402` `PAGO_RECHAZADO`, el pedido queda `fallido` y se puede reintentar (F)
- [ ] BN-48 · `201` `"Pago aprobado"`, estado `pagado` (los espacios del número se ignoran)
- [ ] BN-49 · `409` `PEDIDO_YA_PAGADO`
- [ ] BN-50 · `200`: en `pagos` solo aparece `ultimos4` (`0000` y `1111`), nunca el número completo (R5)
- [ ] BN-51 · `200`: el admin ve cualquier pedido · BN-52 · `403`: el admin no paga (K)
- [ ] BN-53 · `existencias` es una menos que `$STOCK`: el stock se descuenta al pagar

---

## 6. Usuarios desde el panel (CU-19, CU-20, CU-21)

```bash
probar GET "/usuarios?q=caja.negra.$SUFIJO" "" "$ADMIN"                                      # BN-54 → 200
probar PATCH /usuarios/$ID_ADMIN/rol '{"rol":"cliente"}' "$ADMIN"                            # BN-55 → 400
probar PATCH /usuarios/$ID_CLIENTE/rol '{"rol":"cliente"}' "$ADMIN"                          # BN-56 → 409
probar PATCH /usuarios/$ID_CLIENTE/estado '{"estado":"inactivo"}' "$ADMIN"                   # BN-57 → 200
probar GET /auth/me "" "$CLIENTE"                                                            # BN-58 → 403
probar PATCH /usuarios/$ID_CLIENTE/estado '{"estado":"inactivo"}' "$ADMIN"                   # BN-59 → 409
probar PATCH /usuarios/$ID_CLIENTE/estado '{"estado":"activo"}' "$ADMIN"                     # BN-60 → 200
probar GET /auth/me "" "$CLIENTE"                                                            # BN-61 → 200
```

- [ ] BN-54 · `200` con exactamente el cliente creado en BN-01
- [ ] BN-55 · `400` `ACCION_SOBRE_SI_MISMO` (D5)
- [ ] BN-56 · `409` `SIN_CAMBIOS` `"El usuario ya tiene el rol cliente"`
- [ ] BN-57 · `200` y BN-58 · `403` `CUENTA_DESACTIVADA` con el **mismo token** de antes (G)
- [ ] BN-59 · `409` `SIN_CAMBIOS` `"La cuenta ya se encuentra desactivada"`
- [ ] BN-60 · `200` y BN-61 · `200`: al reactivarla, el token vuelve a servir

---

## 7. Categorías y productos desde el panel (CU-12 a CU-15, decisión M)

```bash
probar POST /categorias '{"nombre":"Caja negra '$SUFIJO'"}' "$ADMIN"                            # BN-62 → 201
ID_CAT=$(dato 'r.data.id_categoria')
probar POST /categorias '{"nombre":"CAJA NEGRA '$SUFIJO'"}' "$ADMIN"                            # BN-63 → 409
probar_form POST /productos "$ADMIN" -F "nombre=Bici caja negra $SUFIJO" -F precio=150000 -F existencias=3 -F id_categoria=$ID_CAT -F "imagen=@/tmp/bike-prueba.png;type=image/png"   # BN-64 → 201
ID_NUEVO=$(dato 'r.data.id_producto')
probar_form POST /productos "$ADMIN" -F "nombre=BICI CAJA NEGRA $SUFIJO" -F precio=150000 -F existencias=3 -F id_categoria=$ID_CAT -F "imagen=@/tmp/bike-prueba.png;type=image/png"   # BN-65 → 409
probar_form POST /productos "$ADMIN" -F "nombre=Imagen falsa $SUFIJO" -F precio=150000 -F existencias=3 -F id_categoria=$ID_CAT -F "imagen=@/tmp/bike-falsa.png;type=image/png"    # BN-66 → 400
probar_form POST /productos "$ADMIN" -F "nombre=Precio cero $SUFIJO" -F precio=0 -F existencias=3 -F id_categoria=$ID_CAT -F "imagen=@/tmp/bike-prueba.png;type=image/png"          # BN-67 → 400
probar GET "/productos/admin?q=caja%20negra%20$SUFIJO" "" "$ADMIN"                               # BN-68 → 200
probar PATCH /productos/$ID_NUEVO/estado '{"estado":"inactivo"}' "$ADMIN"                        # BN-69 → 200
probar PATCH /productos/$ID_NUEVO/estado '{"estado":"inactivo"}' "$ADMIN"                        # BN-70 → 409
probar GET /productos/$ID_NUEVO                                                                  # BN-71 → 404
probar DELETE /categorias/$ID_CAT "" "$ADMIN"                                                    # BN-72 → 409
probar DELETE /productos/$ID_PRODUCTO "" "$ADMIN"                                                # BN-73 → 409
probar DELETE /productos/$ID_NUEVO "" "$ADMIN"                                                   # BN-74 → 200
probar DELETE /categorias/$ID_CAT "" "$ADMIN"                                                    # BN-75 → 200
```

- [ ] BN-62 · `201` · BN-63 · `409` `CATEGORIA_DUPLICADA` (sin distinguir mayúsculas)
- [ ] BN-64 · `201` con el producto creado y su `imagen`
- [ ] BN-65 · `409` `PRODUCTO_DUPLICADO` (mismo nombre en la misma categoría)
- [ ] BN-66 · `400` `"El archivo no es una imagen válida…"`: se revisa el contenido, no solo el tipo
- [ ] BN-67 · `400`: el precio debe ser mayor que 0
- [ ] BN-68 · `200` con el producto nuevo
- [ ] BN-69 · `200` · BN-70 · `409` `SIN_CAMBIOS` · BN-71 · `404`: inactivo no se ve en la tienda
- [ ] BN-72 · `409` `CATEGORIA_CON_PRODUCTOS` con `data.total_productos: 1`
- [ ] BN-73 · `409` `PRODUCTO_CON_PEDIDOS`: el de la sección 5 ya está en un pedido; se inactiva, no se borra
- [ ] BN-74 y BN-75 · `200`: el producto nuevo nunca estuvo en un carrito, así que se borra, y luego su categoría (limpieza)

---

## 8. Tablero e informes (CU-16, CU-17, CU-18)

```bash
probar GET /dashboard/metricas "" "$ADMIN"                                              # BN-76 → 200
probar GET "/dashboard/metricas?desde=2026-12-31&hasta=2026-01-01" "" "$ADMIN"          # BN-77 → 400
probar GET "/dashboard/metricas?desde=2026-02-30" "" "$ADMIN"                           # BN-78 → 400
probar GET /dashboard/alertas "" "$ADMIN"                                               # BN-79 → 200
curl -s -o /tmp/bike-informe.xlsx -D - -w "%{http_code}\n" -H "Authorization: Bearer $ADMIN" "$API/dashboard/exportar?formato=xlsx" | grep -iE "^content-disposition|^[0-9]{3}$"   # BN-80 → 200
probar GET "/dashboard/exportar?formato=doc" "" "$ADMIN"                                # BN-81 → 400
```

- [ ] BN-76 · `200` con `ventas_totales`, `cantidad_pedidos` y `mas_vendidos`; incluye el pedido pagado en BN-48
- [ ] BN-77 · `400`: `desde` posterior a `hasta` · BN-78 · `400`: fecha que no existe
- [ ] BN-79 · `200` con `stock_bajo`, `agotados` y los pedidos pendientes y fallidos
- [ ] BN-80 · `200` y `Content-Disposition: attachment; filename="bike-store-informe-AAAA-MM-DD.xlsx"`; `/tmp/bike-informe.xlsx` abre en una hoja de cálculo
- [ ] BN-81 · `400`: formato no permitido

---

## 9. Robustez

```bash
curl -s -w " %{http_code}\n" -X POST "$API/auth/login" -H "Content-Type: application/json" -d '{"email":'    # BN-82 → 400
probar GET /ruta-que-no-existe                                                                               # BN-83 → 404
curl -s -I "$API/health" | grep -iE "^x-content-type-options|^x-frame-options|^x-powered-by"                  # BN-84 → 200
```

- [ ] BN-82 · `400` `"El cuerpo de la solicitud no es JSON válido"` (no `500`)
- [ ] BN-83 · `404` `"Ruta no encontrada"`
- [ ] BN-84 · aparecen `X-Content-Type-Options: nosniff` y `X-Frame-Options: DENY`, y **no** aparece `X-Powered-By`

Un `500` en cualquier caso es un defecto: su mensaje siempre es *"No pudimos completar la operación. Inténtalo de nuevo en unos minutos."* y el detalle queda en la terminal de la API. Cópialo en el reporte.

---

## Si un caso falla

1. Repite solo ese caso; si dependía de un caso anterior (por ejemplo, un token o un id), repite desde la sección donde se creó.
2. Compara con el [contrato del endpoint](../diseno-tecnico/API_CONTRATOS.md).
3. Reporta en el PR o en el grupo: el ID del caso, el comando, el código y la respuesta que llegaron, y lo que esperabas.

Para encontrar la causa en el código, sigue con las [pruebas de caja blanca](CAJA_BLANCA.md).
