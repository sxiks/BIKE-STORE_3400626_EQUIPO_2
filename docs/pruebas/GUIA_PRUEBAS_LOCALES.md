# Guía de pruebas locales · Bike Store

> **Para qué sirve:** probar a mano los flujos de la API (con o sin pantalla) y resolver los problemas más comunes del entorno.
> **Cuándo usarla:** después de levantar el proyecto con la [guía de ejecución local](../GUIA_EJECUCION_LOCAL.md), al construir o revisar pantallas que usan estos flujos, o cuando algo falla.
> ← Volver a la [guía de pruebas](README.md) · Términos desconocidos: [GLOSARIO](../GLOSARIO.md)

**Requisito:** la API corriendo, como se explica en el [paso 6 de la guía de ejecución](../GUIA_EJECUCION_LOCAL.md#6-levantar-la-api-backend-express). Los contratos completos de cada endpoint están en [API_CONTRATOS](../diseno-tecnico/API_CONTRATOS.md).

| Sección | Útil para |
|---|---|
| [1. Recuperación de contraseña](#1-recuperación-de-contraseña-cu-11) | Ambos: desde las pantallas `/recuperar` y `/restablecer` (F1.3) o directo contra la API |
| [2. Pago simulado](#2-pago-simulado-cu-08) | Ambos (checkout, Sprint 3) |
| [3. Flujo de compra completo](#3-flujo-de-compra-completo-cliente) | Ambos (verificar la API de punta a punta) |
| [4. Problemas frecuentes](#4-problemas-frecuentes) | Ambos |
| [5. Navegadores de prueba (RNF-09)](#5-navegadores-de-prueba-rnf-09) | Ambos, antes de cada release |

---

## 1. Recuperación de contraseña (CU-11)

En local no hay servidor de correo. El backend entrega el [token de recuperación](../GLOSARIO.md#token-recuperacion) de dos formas:

1. **Siempre por la consola del backend**, en la terminal donde corre `npm run dev`:
   ```
   [recuperación] Token para ana@correo.com (vence 2026-11-17T23:23:29.174Z): 8581…a23a
   ```
2. **En la respuesta de la API, solo en desarrollo.** Se activa si en `backend/.env` están estas dos variables (vienen así en `.env.example`):
   ```
   NODE_ENV=development
   RESET_TOKEN_EN_RESPUESTA=true
   ```
   Entonces `POST /api/auth/recuperar` responde:
   ```json
   { "ok": true, "message": "Si el correo está registrado, se generó un enlace de recuperación",
     "data": { "token_desarrollo": "8581…a23a" } }
   ```
   Si el correo no existe o la cuenta está desactivada, la respuesta es la misma pero **sin `data`**. Así la API no revela qué correos están registrados.

**Probarlo**

Linux:
```bash
curl -s -X POST http://localhost:3000/api/auth/recuperar \
  -H "Content-Type: application/json" -d '{"email":"ana@correo.com"}'

curl -s -X POST http://localhost:3000/api/auth/restablecer \
  -H "Content-Type: application/json" \
  -d '{"token":"<el token de 64 caracteres>","password":"Nueva1234"}'
```

Windows (PowerShell):
```powershell
Invoke-RestMethod -Method Post http://localhost:3000/api/auth/recuperar `
  -ContentType "application/json" -Body '{"email":"ana@correo.com"}'

Invoke-RestMethod -Method Post http://localhost:3000/api/auth/restablecer `
  -ContentType "application/json" -Body '{"token":"<el token de 64 caracteres>","password":"Nueva1234"}'
```

**Cómo lo usan las pantallas (F1.3)**

Las pruebas con `curl` sirven para revisar la API sin el frontend. Las pantallas ya implementadas hacen lo siguiente:

- La pantalla `/recuperar` (enlace "¿Olvidaste tu contraseña?" del login) llama a `POST /auth/recuperar` y **siempre** muestra el `message` del backend.
- Si la respuesta trae `data.token_desarrollo`, muestra además un aviso visible **solo en desarrollo** con un enlace a `/restablecer?token=<token>`. Comprueba también `import.meta.env.DEV`, para que el aviso nunca aparezca en un [build](../GLOSARIO.md#build) de producción.
- La pantalla `/restablecer` lee `token` de la URL, pide la nueva contraseña dos veces, valida las reglas de contraseña (D7) en el formulario y llama a `POST /auth/restablecer`.
- Si el token no sirve, el error trae [`code`](../GLOSARIO.md#code-error) `"TOKEN_INVALIDO"`. Muestra el mensaje y un enlace para pedir uno nuevo.
- Reglas del token: vence en 30 minutos (`RESET_TOKEN_MINUTOS`), sirve una sola vez, y pedir uno nuevo invalida los anteriores.

En producción (`NODE_ENV=production`) el token **nunca** viaja en la respuesta, aunque `RESET_TOKEN_EN_RESPUESTA` esté en `true`. El envío por correo queda para el Sprint 5 del [ROADMAP](../ROADMAP.md#sprint-5--despliegue-pendiente).

---

## 2. Pago simulado (CU-08)

El [pago simulado](../GLOSARIO.md#pago-simulado) recibe el número completo del medio de pago. El backend lo valida y **solo guarda los últimos 4 dígitos**.

| Medio (`medio_pago`) | Dígitos aceptados | Ejemplo aprobado | Ejemplo rechazado |
|---|---|---|---|
| `tarjeta_credito` / `tarjeta_debito` | 13 a 19 (se ignoran espacios y guiones) | `4111 1111 1111 1111` | `4111 1111 1111 0000` |
| `cuenta_bancaria` | 6 a 20 | `12345678` | `12340000` |

**Regla:** si el número termina en `0000`, el pago se rechaza: HTTP 402, el pedido queda `fallido` y se puede volver a pagar. Cualquier otro número se aprueba.

Otras respuestas del pago que el frontend debe manejar están en [API_CONTRATOS · Pedidos y pago](../diseno-tecnico/API_CONTRATOS.md#pedidos-y-pago--cliente--sprint-3):
- `409 SIN_STOCK`: no se registra ningún pago;
- `409 PEDIDO_YA_PAGADO`.

---

## 3. Flujo de compra completo (cliente)

Necesitas un cliente registrado (ver los [usuarios de prueba](../GUIA_EJECUCION_LOCAL.md#usuarios-de-prueba)). El ejemplo usa `ana@correo.com` / `Nueva1234`.

**Linux**
```bash
API=http://localhost:3000/api
TOKEN=$(curl -s -X POST $API/auth/login -H "Content-Type: application/json" \
  -d '{"email":"ana@correo.com","password":"Nueva1234"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).data.token')

curl -s $API/productos                                                       # 1. catálogo
curl -s -X POST $API/carrito/items -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -d '{"id_producto":1,"cantidad":1}'   # 2. agregar al carrito
curl -s -X POST $API/pedidos -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"envio_nombre":"Ana","envio_telefono":"3001234567","envio_departamento":"Valle del Cauca","envio_ciudad":"Palmira","envio_direccion":"Calle 1 # 2-3"}'   # 3. confirmar el carrito
curl -s -X POST $API/pedidos/1/pagos -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"medio_pago":"tarjeta_debito","numero":"4111111111111111"}'           # 4. pagar
```

**Windows (PowerShell)**
```powershell
$API = "http://localhost:3000/api"
$login = Invoke-RestMethod -Method Post "$API/auth/login" -ContentType "application/json" `
  -Body '{"email":"ana@correo.com","password":"Nueva1234"}'
$H = @{ Authorization = "Bearer $($login.data.token)" }

Invoke-RestMethod "$API/productos"                                                        # 1. catálogo
Invoke-RestMethod -Method Post "$API/carrito/items" -Headers $H -ContentType "application/json" `
  -Body '{"id_producto":1,"cantidad":1}'                                                 # 2. agregar al carrito
Invoke-RestMethod -Method Post "$API/pedidos" -Headers $H -ContentType "application/json" `
  -Body '{"envio_nombre":"Ana","envio_telefono":"3001234567","envio_departamento":"Valle del Cauca","envio_ciudad":"Palmira","envio_direccion":"Calle 1 # 2-3"}'   # 3. confirmar el carrito
Invoke-RestMethod -Method Post "$API/pedidos/1/pagos" -Headers $H -ContentType "application/json" `
  -Body '{"medio_pago":"tarjeta_debito","numero":"4111111111111111"}'                    # 4. pagar
```

Cambia el `1` de `/pedidos/1/pagos` por el `id_pedido` que devolvió el paso 3.

Qué pasa en la base en cada paso (el carrito es un pedido en estado `carrito`, decisión D12):
- **Paso 2:** se crea (o se reutiliza) el pedido `carrito` del cliente, sin número ni fecha, y se agrega una línea en `detalle_pedido`.
- **Paso 3:** ese mismo pedido pasa a `pendiente`, recibe `numero_pedido` y `fecha_pedido`, y el carrito queda vacío. El precio de cada línea se actualiza al vigente.
- **Paso 4:** se descuenta el stock y el pedido pasa a `pagado`. Si pagas con un número terminado en `0000`, queda `fallido` y puedes repetir el paso 4.

---

## 4. Problemas frecuentes

| Síntoma | Causa | Solución |
|---|---|---|
| `Falta la variable de entorno: DB_PASSWORD` | No creaste `backend/.env` | Repite el [paso 6 de la guía de ejecución](../GUIA_EJECUCION_LOCAL.md#6-levantar-la-api-backend-express) (`cp` o `Copy-Item .env.example .env`) |
| `No se pudo iniciar la API: password authentication failed` | La contraseña de `.env` no coincide con la del rol | Con Docker, `DB_PASSWORD` de `backend/.env` debe ser la del rol: la de `DB_PASSWORD` del `.env` de la raíz cuando se creó la base (por defecto `cambia_esta_clave`), o la que pusiste después con `\password`. Puerto `5433`. Sin Docker, usa la del [anexo, paso A.2](../GUIA_EJECUCION_LOCAL.md#anexo-alternativa-sin-docker) y `DB_PORT=5432` |
| `No se pudo iniciar la API: ECONNREFUSED: no hay PostgreSQL escuchando en localhost:…` (o lo mismo en `npm run test:db`) | La base no está corriendo, o `DB_PORT` de `backend/.env` (o `.env.test`) no coincide con el puerto real | Con Docker: `docker compose up -d` desde la raíz (en WSL, con Docker corriendo dentro de Ubuntu; con Docker Desktop, abierto) y `DB_PORT=5433`. Sin Docker: Linux `sudo systemctl start postgresql` · Windows `Start-Service postgresql*`, y `DB_PORT=5432`. En Linux, `pg_lsclusters` muestra el puerto real y si está `online` |
| `docker compose up` falla con *port is already allocated* o *address already in use* | Otro programa ya usa el puerto 5433 | Cierra ese programa, o cambia `"5433:5432"` por otro puerto libre (ej. `"5434:5432"`) en `docker-compose.yml` **solo en tu PC, sin subirlo**, y pon el mismo número en `DB_PORT` |
| `docker compose` responde *required variable POSTGRES_PASSWORD is missing a value* | Falta el `.env` de la raíz o no tiene `POSTGRES_PASSWORD` | `cp .env.example .env` en la raíz y escribe una contraseña ([paso 4](../GUIA_EJECUCION_LOCAL.md#4-levantar-la-base-de-datos-con-docker)) |
| `permission denied while trying to connect to the Docker daemon socket` (Linux o WSL) | Tu usuario no está en el grupo `docker`, o no abriste una sesión nueva después de agregarlo | `sudo usermod -aG docker $USER` y abre una sesión nueva: en Linux, cierra sesión y vuelve a entrar ([paso 2.1](../GUIA_EJECUCION_LOCAL.md#21-linux-debian--ubuntu)); en WSL, `wsl --terminate Ubuntu` en PowerShell y abre Ubuntu otra vez ([paso 2.2.5](../GUIA_EJECUCION_LOCAL.md#225-instalar-docker-engine-ubuntu)) |
| WSL: *Sorry, user … may not run sudo* | Tu usuario de Ubuntu no está en el grupo `sudo` | Entra como `root` desde PowerShell (`wsl -d Ubuntu -u root`) y agrégalo con `usermod -aG sudo TU_USUARIO` ([paso 2.2.3](../GUIA_EJECUCION_LOCAL.md#223-si-no-puedes-usar-sudo-agregar-tu-usuario-al-grupo-sudo)) |
| WSL: *Cannot connect to the Docker daemon* después de reiniciar el PC | Docker no arrancó solo dentro de Ubuntu | `sudo systemctl start docker`. Si `systemctl` falla con *System has not been booted with systemd*, actívalo ([paso 2.2.4](../GUIA_EJECUCION_LOCAL.md#224-comprobar-systemd-ubuntu)) |
| WSL: `git clone` responde *Permission denied (publickey)* | Ubuntu no ve la llave SSH de Windows | Crea una llave dentro de Ubuntu y regístrala en GitHub ([paso 3](../GUIA_EJECUCION_LOCAL.md#3-obtener-el-código)) |
| *Cannot connect to the Docker daemon* / *error during connect* (Windows con Docker Desktop) | Docker Desktop está cerrado | Abre Docker Desktop y espera a que diga que está corriendo |
| La base de Docker arranca, pero `productos` no existe o da 0 | El volumen ya existía (o se creó con un error) y el script de inicio no volvió a correr | Revisa `docker compose logs db`. Para recrearla: `docker compose down -v` y `docker compose up -d` (**borra los datos**) |
| `type "rol_usuario" already exists` al aplicar la 002 | Ya la habías aplicado | Normal. Para empezar de cero, ver [database/README](../../database/README.md#con-docker) (con Docker) o su sección sin Docker |
| Windows: `psql` no se reconoce como comando | `psql` no está en el PATH | Con Docker no necesitas `psql` instalado: usa `docker compose exec db psql -U bike_store_app -d bike_store`. Sin Docker, agrégalo al PATH como indica el [anexo, paso A.1](../GUIA_EJECUCION_LOCAL.md#anexo-alternativa-sin-docker) y abre una terminal nueva |
| Windows: *la ejecución de scripts está deshabilitada* al usar `npm` | Política de ejecución de PowerShell | `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned` |
| Las imágenes de los productos de la semilla no cargan | La semilla no incluye imágenes reales (decisión L) | Esperado. El frontend muestra una imagen de reemplazo (Sprint 2) |
| [CORS](../GLOSARIO.md#cors) bloqueado en el navegador | El frontend no corre en `http://localhost:5173` | Ajusta `CORS_ORIGIN` en `backend/.env` |
| Un cliente recibe 403 *"Tu cuenta está desactivada"* con sesión abierta | Un admin desactivó la cuenta | Esperado: el estado y el rol se revisan en cada petición. El frontend cierra la sesión, muestra el mensaje y lleva a `/login` |
| `npm run test:db` o `npm test` (backend): *password authentication failed* | `DB_PASSWORD` de `backend/.env.test` no es la contraseña del rol | Pon en `.env.test` la misma `DB_PASSWORD` de tu `backend/.env` (`grep '^DB_PASSWORD=' .env .env.test` para compararlas) |
| Las pruebas del backend dicen *"Falta backend/.env.test"* o *"DB_NAME … debe terminar en _test"* | Falta el archivo, o apunta a una base que no es de pruebas | Es una protección: las pruebas borran datos. Crea `.env.test` desde `.env.test.example` con `DB_NAME=bike_store_test` ([backend/README](../../backend/README.md#pruebas-automatizadas)) |
| La API responde 500 en el carrito o en los pedidos con *invalid input value for enum estado_pedido: "carrito"* o *relation "carritos" does not exist* | Tu base no tiene las migraciones `004` y `005` (o tiene código anterior a ellas) | Con Docker: `docker compose down -v` y `docker compose up -d`. Sin Docker: aplica la `004` y luego la `005` ([anexo, paso A.3](../GUIA_EJECUCION_LOCAL.md#anexo-alternativa-sin-docker)). En los dos casos, actualiza tu rama con `git pull` |
| La API o las pruebas fallan con *relation "producto_imagenes" does not exist*, *column "password_cambiada_en" does not exist* o *column "token_recuperacion_hash" does not exist* | Después de un `git pull`, a tu base le faltan migraciones nuevas (`006`, `007` u `008`) | Base de desarrollo: aplica solo las que falten, en orden ([database/README](../../database/README.md#con-docker); `\dt` debe mostrar 7 tablas, sin `tokens_recuperacion`). Base de pruebas: `npm run test:db` en `backend/`, que la recrea con todas |
| `psql` pide la contraseña varias veces seguidas y falla en todas | Se pegaron varios comandos juntos y la contraseña del rol se escribió mal o es otra | Usa `PGPASSWORD` y ejecuta un comando a la vez ([anexo, paso A.3](../GUIA_EJECUCION_LOCAL.md#anexo-alternativa-sin-docker)). Con Docker no pasa: usa `docker compose exec db psql ...`, que no pide contraseña. Si sigue fallando, vuelve a fijar la contraseña: `ALTER ROLE bike_store_app WITH LOGIN PASSWORD '...'` como superusuario |
| Las pruebas del backend fallan con *database "bike_store_test" does not exist* | No se creó la base de pruebas | Con Docker ya existe: revisa que `DB_PORT=5433` en `.env.test`. Sin Docker, créala una vez como indica [backend/README](../../backend/README.md#pruebas-automatizadas) |
| Después de actualizar `develop`, la sesión aparece cerrada | Desde F1.1 las claves de sesión son `bikestore_*`; las antiguas `labcrud_*` se borran | Esperado, ocurre una sola vez: vuelve a iniciar sesión |
| Las tipografías se ven distintas a las del diseño | Sin internet no cargan Outfit y Nunito Sans (Google Fonts) | Se usa la fuente del sistema como respaldo; con internet se ven las del diseño |

## 5. Navegadores de prueba (RNF-09)

Los navegadores definidos para las pruebas son **Google Chrome, Microsoft Edge y Mozilla Firefox**, en su versión estable vigente, en computador (decisión S del [ROADMAP](../ROADMAP.md#resueltas)). Antes de cada release, con la API y el frontend corriendo, recorre esta lista en los tres y anota la versión de cada uno en el PR de la release (`chrome://version`, `edge://version`, `about:support` en Firefox).

| # | Qué probar | Resultado esperado |
|---|---|---|
| 1 | Abrir `http://localhost:5173`, filtrar por una categoría y ordenar por precio | El catálogo carga con imágenes y el filtro y el orden se aplican |
| 2 | Abrir el detalle de un producto y agregarlo al carrito | Aparece el aviso "«producto» se agregó al carrito." y el contador sube |
| 3 | Iniciar sesión como cliente, ir al checkout y pagar con una tarjeta que no termine en `0000` | "¡Pago aprobado!" y el detalle del pedido |
| 4 | Pagar otro pedido con una tarjeta terminada en `0000` y reintentar | El rechazo se informa y el reintento funciona |
| 5 | Cambiar entre tema oscuro y claro y recargar | El tema se conserva |
| 6 | Como admin: crear un producto con imagen y reordenar su galería arrastrando | El producto se guarda y el orden se conserva al recargar |
| 7 | Como admin: descargar el informe en Excel y en PDF | Los dos archivos se descargan y abren |
| 8 | Reducir la ventana a 375 px de ancho (modo responsive de las herramientas de desarrollo, F12) | No aparece barra de desplazamiento horizontal y el menú del admin abre con un clic |

Si un caso falla en un solo navegador, se registra como incidencia de compatibilidad con el nombre y la versión del navegador.

---

**Ver también:** [GUIA_EJECUCION_LOCAL](../GUIA_EJECUCION_LOCAL.md) · [API_CONTRATOS](../diseno-tecnico/API_CONTRATOS.md) · [ROADMAP](../ROADMAP.md)
