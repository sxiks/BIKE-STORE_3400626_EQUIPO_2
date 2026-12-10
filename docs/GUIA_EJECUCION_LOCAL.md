# Guía de ejecución local · Bike Store

> **Para qué sirve:** dejar el proyecto corriendo en tu PC, desde verificar los requisitos hasta ver la tienda en el navegador.
> **Cuándo usarla:** al montar el entorno por primera vez, al cambiar de PC o si necesitas empezar de cero.
> ← Volver al [índice de la documentación](README.md) · Términos desconocidos: [GLOSARIO](GLOSARIO.md)

Cuando el proyecto ya esté corriendo, la [guía de pruebas](pruebas/README.md) explica qué probar después de cada cambio, y la [guía de pruebas locales](pruebas/GUIA_PRUEBAS_LOCALES.md), cómo probar por API la recuperación de contraseña, el pago simulado y la compra completa.

## Quién hace cada paso

Los **dos** integrantes necesitan la base de datos y la API corriendo en su PC, aunque solo el [Dev Backend](GLOSARIO.md#dev-back-front) modifica `backend/` y `database/`.

| Paso | Dev Backend | Dev Frontend |
|---|---|---|
| [1. Verificar los requisitos](#1-verificar-los-requisitos) | ✅ | ✅ |
| [2. Instalar lo que falte](#2-instalar-lo-que-falte) | Solo si falta algo | Solo si falta algo |
| [3. Obtener el código](#3-obtener-el-código) | Ya lo tiene | ✅ |
| [4. Levantar la base de datos con Docker](#4-levantar-la-base-de-datos-con-docker) | ✅ | ✅ |
| [5. Comprobar la base de datos](#5-comprobar-la-base-de-datos) | ✅ | ✅ |
| [6. Levantar la API (backend Express)](#6-levantar-la-api-backend-express) | ✅ | ✅ |
| [7. Levantar la interfaz web (frontend React + Vite)](#7-levantar-la-interfaz-web-frontend-react--vite) | Opcional | ✅ |
| [8. Comprobar que todo funciona](#8-comprobar-que-todo-funciona) | ✅ | ✅ |

En **Linux**, los comandos se ejecutan en la terminal (bash). En **Windows**, el proyecto se trabaja **dentro de Ubuntu, con [WSL](GLOSARIO.md#wsl)**: se instala una sola vez ([paso 2.2](#22-windows-ubuntu-con-wsl)) y desde ahí todos los comandos son los mismos de Linux, escritos en la terminal de Ubuntu. Solo unos pocos pasos de instalación se escriben en **PowerShell** de Windows, y la guía lo indica en cada uno.

La base de datos corre en [Docker](GLOSARIO.md#docker) (decisión D13 del [ROADMAP](ROADMAP.md#resueltas)): no hace falta instalar PostgreSQL, crear el rol ni aplicar las migraciones a mano. Si en tu PC no se puede instalar Docker, usa el [anexo: alternativa sin Docker](#anexo-alternativa-sin-docker) en lugar de los pasos 4 y 5.

---

## 1. Verificar los requisitos

**Quién:** Dev Backend y Dev Frontend.

| Herramienta | Versión mínima | Recomendada |
|---|---|---|
| [Node.js](GLOSARIO.md#nodejs) (incluye [npm](GLOSARIO.md#npm)) | **22.13** | **26 LTS** |
| [Git](GLOSARIO.md#git) | cualquier versión reciente | — |
| [Docker](GLOSARIO.md#docker) con [Docker Compose](GLOSARIO.md#docker-compose) | Docker Engine 24 o Docker Desktop 4.x, con `docker compose` (v2) | La última versión estable |

> El mínimo es 22.13 porque lo exige ESLint 10, el revisor de código (Vitest 5, la herramienta de pruebas, pide 22.12); además, Node.js 20 dejó de recibir parches de seguridad el 30 de abril de 2026. Si ya tienes Node 24, sigue funcionando y no hace falta cambiarlo.

**Linux**
```bash
node -v                    # v22.13 o superior (ideal v26.x)
npm -v
git --version
docker --version
docker compose version     # debe responder "Docker Compose version v2..."
docker run --rm hello-world    # comprueba que Docker funciona sin sudo
```

**Windows:** primero comprueba en **PowerShell** si ya tienes WSL con Ubuntu:
```powershell
wsl -l -v      # debe aparecer Ubuntu con VERSION 2
```
- Si no aparece o el comando no existe, ve al [paso 2.2](#22-windows-ubuntu-con-wsl) desde el principio.
- Si aparece, abre la terminal de **Ubuntu** y ejecuta ahí los mismos comandos de Linux de arriba.
- Si usas la [alternativa con Docker Desktop](#227-alternativa-docker-desktop), ejecuta en PowerShell `node -v`, `npm -v`, `git --version`, `docker --version`, `docker compose version` y `docker run --rm hello-world`, con Docker Desktop abierto.

**Cómo leer el resultado:**
- Si **todo** cumple, salta al [paso 3](#3-obtener-el-código).
- Si un comando responde `command not found`, `no se reconoce como nombre de un cmdlet` o una versión menor a la mínima, instala o actualiza esa herramienta en el [paso 2](#2-instalar-lo-que-falte).

---

## 2. Instalar lo que falte

**Quién:** cada integrante, solo para las herramientas que no pasaron el [paso 1](#1-verificar-los-requisitos). Después de instalar, **cierra y vuelve a abrir la terminal** y repite el paso 1.

### 2.1 Linux (Debian / Ubuntu)

**Git**
```bash
sudo apt update
sudo apt install -y git
```

**Node.js 26 LTS.** Los repositorios de Debian y Ubuntu traen versiones viejas (Debian 13 trae la 20), así que se instala desde NodeSource:
```bash
sudo apt install -y curl
curl -fsSL https://deb.nodesource.com/setup_26.x -o nodesource_setup.sh
sudo -E bash nodesource_setup.sh
sudo apt install -y nodejs
node -v      # v26.x
```

**Docker Engine.** En **Debian 13** basta con los paquetes de la distribución, que traen Docker 26 y Compose 2:
```bash
sudo apt install -y docker.io docker-compose
```
Si prefieres la versión más reciente, o tu distribución trae una sin `docker compose`, usa el repositorio oficial de Docker:
```bash
sudo apt install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/debian/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
sudo tee /etc/apt/sources.list.d/docker.sources <<EOF
Types: deb
URIs: https://download.docker.com/linux/debian
Suites: $(. /etc/os-release && echo "$VERSION_CODENAME")
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
```
En **Ubuntu**, cambia `debian` por `ubuntu` en las dos direcciones (`.../linux/ubuntu/gpg` y `URIs: https://download.docker.com/linux/ubuntu`) y usa `UBUNTU_CODENAME` en lugar de `VERSION_CODENAME`.

Para usar Docker **sin `sudo`**, agrega tu usuario al grupo `docker` y **cierra sesión y vuelve a entrar** (o reinicia):
```bash
sudo usermod -aG docker $USER
```

### 2.2 Windows: Ubuntu con WSL

En Windows no se instala nada del proyecto directamente en Windows: se instala **Ubuntu dentro de [WSL](GLOSARIO.md#wsl)**, y dentro de Ubuntu van Docker Engine, Git y Node.js. Así todos trabajamos con los mismos comandos de Linux. Haz los pasos en orden; cada uno dice si va en **PowerShell** o en **Ubuntu**.

#### 2.2.1 Instalar WSL y Ubuntu (PowerShell como administrador)

Clic derecho en *Inicio* → *Terminal (administrador)* o *Windows PowerShell (administrador)*:
```powershell
wsl --install          # instala WSL 2 y Ubuntu
```
Reinicia el PC. Al volver, abre **Ubuntu** desde el menú Inicio: la primera vez pide crear un **usuario** y una **contraseña** de Linux (no tienen que ser los de Windows). Anótalos: la contraseña se pide con `sudo`.

Comprueba en PowerShell que quedó en la versión 2 y anota el **nombre** de la distribución (columna `NAME`, por ejemplo `Ubuntu` o `Ubuntu-24.04`):
```powershell
wsl -l -v
```

#### 2.2.2 Comprobar si tu usuario puede usar `sudo` (Ubuntu)

En la terminal de Ubuntu:
```bash
whoami          # tu usuario de Linux
groups          # debe aparecer "sudo" en la lista
sudo -v         # pide tu contraseña; si no muestra nada, todo está bien
```
- Si `groups` muestra `sudo` y `sudo -v` no da error, salta al [paso 2.2.4](#224-comprobar-systemd-ubuntu).
- Si `sudo -v` responde *"Sorry, user … may not run sudo"*, tu usuario no es administrador de Ubuntu: sigue con el 2.2.3.

#### 2.2.3 Si no puedes usar `sudo`: agregar tu usuario al grupo `sudo`

Sin `sudo` no te puedes dar permisos desde tu usuario, así que se entra a Ubuntu como `root` desde **PowerShell** (en WSL, `root` no tiene contraseña). Cambia `Ubuntu` por el nombre que viste en el 2.2.1:
```powershell
wsl -d Ubuntu -u root
```
Ya dentro, como `root`:
```bash
getent group sudo                                   # quiénes están hoy en el grupo sudo
awk -F: '$6 ~ "^/home/" {print $1}' /etc/passwd     # los usuarios de Ubuntu: identifica el tuyo (el de whoami)
usermod -aG sudo TU_USUARIO                         # cambia TU_USUARIO por el tuyo
getent group sudo                                   # ahora debe aparecer tu usuario
exit
```
De vuelta en PowerShell, reinicia Ubuntu para que el cambio aplique:
```powershell
wsl --terminate Ubuntu
```
Abre Ubuntu de nuevo y repite el 2.2.2: `groups` ya debe mostrar `sudo` y `sudo -v` debe funcionar con tu contraseña.

#### 2.2.4 Comprobar systemd (Ubuntu)

Docker Engine se inicia con systemd, que viene activo en el Ubuntu que instala `wsl --install`. Compruébalo:
```bash
ps -p 1 -o comm=       # debe responder: systemd
```
Si responde otra cosa (por ejemplo `init`), actívalo. Primero mira si el archivo ya tiene una sección `[boot]`:
```bash
cat /etc/wsl.conf
```
Si no la tiene, agrégala al final (sin borrar lo que ya hay):
```bash
printf '\n[boot]\nsystemd=true\n' | sudo tee -a /etc/wsl.conf
```
Si ya tiene `[boot]`, ábrelo con `sudo nano /etc/wsl.conf` y deja `systemd=true` debajo de `[boot]`. Luego, en **PowerShell**, `wsl --shutdown`, abre Ubuntu otra vez y repite `ps -p 1 -o comm=`.

#### 2.2.5 Instalar Docker Engine (Ubuntu)

Se instala desde el repositorio oficial de Docker para Ubuntu. Primero se quitan los paquetes no oficiales, si los hubiera (apt puede responder que no hay ninguno instalado):
```bash
sudo apt remove -y $(dpkg --get-selections docker.io docker-compose docker-compose-v2 docker-doc podman-docker containerd runc 2>/dev/null | cut -f1)
```
Después, el repositorio y los paquetes:
```bash
sudo apt update
sudo apt install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
sudo tee /etc/apt/sources.list.d/docker.sources <<EOF
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}")
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker     # arranca Docker ahora y cada vez que abras Ubuntu
```
Para usar Docker **sin `sudo`**, agrega tu usuario al grupo `docker`:
```bash
sudo usermod -aG docker $USER
```
El grupo nuevo solo aplica en una sesión nueva: en **PowerShell**, `wsl --terminate Ubuntu`, y abre Ubuntu otra vez. Comprueba:
```bash
groups                       # deben aparecer "sudo" y "docker"
docker run --rm hello-world  # descarga una imagen de prueba e imprime "Hello from Docker!"
docker compose version       # "Docker Compose version v2..." o superior
```
Si `docker` responde *"permission denied … docker.sock"*, todavía no abriste una sesión nueva después de `usermod`.

> **No combines Docker Engine dentro de Ubuntu con Docker Desktop.** Si ya tienes Docker Desktop instalado, desactiva su integración con esta distribución (*Settings* → *Resources* → *WSL integration*) o usa la [alternativa con Docker Desktop](#227-alternativa-docker-desktop) en lugar de este paso.

#### 2.2.6 Instalar Git y Node.js (Ubuntu)

Son los mismos comandos del [paso 2.1](#21-linux-debian--ubuntu): **Git** (Ubuntu suele traerlo; compruébalo con `git --version`) y **Node.js 26 LTS** desde NodeSource. Instálalos **dentro de Ubuntu**, aunque ya los tengas en Windows: Ubuntu no usa los programas de Windows.

Configura Git con tu nombre y tu correo de GitHub, también dentro de Ubuntu:
```bash
git config --global user.name "Tu Nombre"
git config --global user.email "tu-correo@ejemplo.com"
```

Luego cierra y abre Ubuntu, y repite el [paso 1](#1-verificar-los-requisitos) con los comandos de Linux.

**Dónde trabajar.** Clona el proyecto **dentro de Ubuntu** (por ejemplo en `~/proyectos`, ver el [paso 3](#3-obtener-el-código)), nunca en `/mnt/c/...`: las carpetas de Windows son mucho más lentas desde Linux y dan problemas de permisos. Para editar, abre la carpeta desde Ubuntu con `code .` (VS Code con la extensión *WSL*). El navegador de Windows llega a la API y a la tienda en `http://localhost:3000` y `http://localhost:5173`, como si corrieran en Windows.

#### 2.2.7 Alternativa: Docker Desktop

Si prefieres trabajar en PowerShell y no dentro de Ubuntu, puedes instalar Git, Node.js y Docker Desktop directamente en Windows. Necesita WSL 2 (paso 2.2.1) y permisos de administrador:
```powershell
winget install --id Git.Git -e
winget install --id OpenJS.NodeJS.LTS -e
winget install --id Docker.DockerDesktop -e
```
Abre **Docker Desktop** cada vez que vayas a trabajar: la base solo corre mientras está abierto. En los pasos siguientes, usa los bloques marcados **Windows con Docker Desktop (PowerShell)**. Si PowerShell bloquea `npm` con el error *"la ejecución de scripts está deshabilitada"*:
```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

---

## 3. Obtener el código

**Quién:** solo el **Dev Frontend**. El Dev Backend ya tiene la carpeta, porque creó el [repositorio](GLOSARIO.md#repositorio-git).

Requiere haber aceptado la invitación de [colaborador](GLOSARIO.md#colaborador) y tener tu llave [SSH](GLOSARIO.md#ssh) registrada en GitHub (`ssh -T git@github.com` debe saludarte por tu usuario).

**En Windows con WSL**, Ubuntu es otro sistema: no ve la llave SSH de Windows. Crea una dentro de Ubuntu y regístrala en GitHub (*Settings* → *SSH and GPG keys* → *New SSH key*, pegando lo que imprime `cat`):
```bash
ssh-keygen -t ed25519 -C "tu-correo@ejemplo.com"     # Enter en todas las preguntas, o pon una frase de paso
cat ~/.ssh/id_ed25519.pub
ssh -T git@github.com                                # debe saludarte por tu usuario
```

Los comandos para clonar son iguales en Linux, en Ubuntu (WSL) y en Windows. En WSL, clona dentro de tu carpeta de Ubuntu, no en `/mnt/c`:

```bash
mkdir -p ~/proyectos && cd ~/proyectos     # en WSL; en Linux, la carpeta que prefieras
git clone git@github.com:sxiks/BIKE-STORE_3400626_EQUIPO_2.git
cd BIKE-STORE_3400626_EQUIPO_2
git switch develop
git branch -vv          # debe mostrar: * develop [origin/develop]
```

Si ya tenías un clon viejo del repositorio, renómbralo como respaldo antes de clonar. **No hagas `push` desde él.**

---

## 4. Levantar la base de datos con Docker

**Quién:** Dev Backend y Dev Frontend, cada uno en su PC.

**Qué hace.** Un solo comando, desde la **raíz del repositorio**, descarga la imagen oficial de PostgreSQL 17 y arranca un [contenedor](GLOSARIO.md#contenedor) llamado `bike-store-db`. **La primera vez**, el script `database/docker/initdb/01-crear-bases.sh`:
- crea el [rol](GLOSARIO.md#rol-postgres) `bike_store_app` con la contraseña de `DB_PASSWORD` del `.env` de la raíz (por defecto `cambia_esta_clave`, la misma de `backend/.env.example`);
- crea las bases `bike_store` y `bike_store_test`, en hora de Colombia;
- aplica las [migraciones](GLOSARIO.md#migracion) 002 a 008 sobre `bike_store` (tablas, [semilla](GLOSARIO.md#semilla), carrito como pedido, galería de imágenes, cierre de sesiones al restablecer la contraseña y token de recuperación en `usuarios`).

Los datos se guardan en un [volumen](GLOSARIO.md#volumen-docker) llamado `bike-store_bike_store_datos`: sobreviven al apagar el contenedor o el PC.

**Primero, las contraseñas** (una sola vez por PC). Las contraseñas de la base no están escritas en el repositorio: cada PC las pone en un archivo `.env` en la **raíz**, que no se sube a GitHub.

```bash
cp .env.example .env       # Windows con Docker Desktop (PowerShell): Copy-Item .env.example .env
```
Abre ese `.env` y completa:
- `POSTGRES_PASSWORD`: contraseña del superusuario interno de PostgreSQL. **Obligatoria**: elige una propia. Casi nunca la vas a escribir, porque los comandos `docker compose exec` no la piden.
- `DB_PASSWORD`: contraseña del rol `bike_store_app`, que usa la API. Puedes dejar `cambia_esta_clave` o elegir otra; **debe ser la misma** que `DB_PASSWORD` en `backend/.env` y `backend/.env.test` (paso 6).

Si falta `POSTGRES_PASSWORD`, cualquier comando `docker compose` se detiene con el mensaje *"Falta POSTGRES_PASSWORD. Copia .env.example como .env..."*.

**Después, levanta la base.** Los comandos son iguales en Linux, en Ubuntu (WSL) y con Docker Desktop (en PowerShell, con Docker Desktop abierto):
```bash
docker compose up -d       # arranca la base en segundo plano (la primera vez descarga la imagen)
docker compose ps          # STATUS debe decir "healthy" (espera unos segundos si dice "starting")
```

La base queda en `localhost:5433`. Se usa el puerto **5433**, y no el 5432 de siempre, para no chocar con un PostgreSQL que ya esté instalado en el PC. Solo acepta conexiones **desde el mismo PC** (`127.0.0.1`): otros equipos de la red, por ejemplo en el SENA o en un wifi compartido, no pueden conectarse a tu base. La API y las pruebas no se ven afectadas, porque corren en el mismo PC.

**Cambiar una contraseña en una base que ya existe.** Las contraseñas del `.env` de la raíz solo se usan la primera vez que se crea la base. Para cambiarlas después, sin borrar datos:
```bash
docker compose exec db psql -U postgres -c "\password bike_store_app"     # rol de la API: pide la nueva dos veces
docker compose exec db psql -U postgres -c "\password postgres"           # superusuario
```
Después pon la nueva contraseña del rol en `DB_PASSWORD` de `backend/.env`, `backend/.env.test` y el `.env` de la raíz (así se conserva si algún día recreas la base con `down -v`).

| Para | Comando |
|---|---|
| Apagar la base (los datos se conservan) | `docker compose stop` |
| Volver a encenderla | `docker compose start` (o `docker compose up -d`) |
| Ver qué pasó al iniciar (por ejemplo, si una migración falló) | `docker compose logs db` |
| Empezar de cero (**borra todos los datos**) | `docker compose down -v` y después `docker compose up -d` |

Aplicar una migración nueva sin borrar datos y abrir una consola `psql` dentro del contenedor: [database/README](../database/README.md#con-docker).

---

## 5. Comprobar la base de datos

**Quién:** Dev Backend y Dev Frontend.

No necesitas `psql` instalado: se usa el que trae el contenedor.
```bash
docker compose exec db psql -U bike_store_app -d bike_store -c "SELECT count(*) FROM productos;"    # debe dar 10
docker compose exec db psql -U bike_store_app -d bike_store -c "\dt"                              # 7 tablas
docker compose exec db psql -U bike_store_app -l                                                  # aparecen bike_store y bike_store_test
```

Si `productos` no existe o da 0, el volumen se creó antes de que las migraciones terminaran: revisa `docker compose logs db` y empieza de cero con `docker compose down -v` y `docker compose up -d`.

---

## 6. Levantar la API (backend Express)

**Quién:** Dev Backend (obligatorio, es su área de trabajo) y Dev Frontend (para que la interfaz tenga datos reales).

**Qué es y por qué se necesita.** La [API](GLOSARIO.md#api) es el servidor que recibe las peticiones de la interfaz: iniciar sesión, consultar productos, manejar el carrito, crear pedidos. Se conecta a PostgreSQL (la base del [paso 4](#4-levantar-la-base-de-datos-con-docker), que debe estar encendida) con los datos de `backend/.env` y escucha en `http://localhost:3000`. **Sin la API corriendo, el login, el registro y cualquier pantalla con datos reales fallan.** Al arrancar crea automáticamente el usuario administrador definido en el `.env`.

Abre una terminal **solo para la API** y déjala abierta mientras trabajas.

**Linux y Windows con WSL** (terminal de Ubuntu)
```bash
cd backend
cp .env.example .env      # crea tu configuración local; ya apunta a la base de Docker (puerto 5433)
npm ci                    # instala exactamente las versiones de package-lock.json
npm run dev               # arranca la API y la reinicia sola al guardar cambios
```

**Windows con Docker Desktop (PowerShell)**
```powershell
cd backend
Copy-Item .env.example .env
npm ci
npm run dev
```

Debe aparecer:
```
Usuario admin creado: admin@bikestore.local
Bike Store API ejecutándose en http://localhost:3000
```

- El archivo [`.env`](GLOSARIO.md#env) es tuyo: **nunca** se sube a GitHub.
- Para detener la API: `Ctrl + C` en esa terminal.
- **`npm ci` y no `npm install`.** `npm ci` instala exactamente lo que dice `package-lock.json` y no lo modifica. `npm install` puede reescribirlo (las versiones nuevas de npm cambian su formato), y aparece como un cambio que nadie hizo. Repite `npm ci` después de un `git pull` que cambie `package-lock.json`, en `backend/` o en `frontend/`. `npm install <paquete>` solo se usa para agregar una dependencia ([CONTRIBUTING, regla 7](../CONTRIBUTING.md#6-reglas-anti-conflictos)).

---

## 7. Levantar la interfaz web (frontend React + Vite)

**Quién:** Dev Frontend (obligatorio, es su área de trabajo). Dev Backend: opcional, para probar la integración desde el navegador.

**Qué es y por qué se necesita.** Es la aplicación que ve el usuario: la tienda, el login y el registro. La sirve [Vite](GLOSARIO.md#vite) en `http://localhost:5173` y se recarga sola al guardar cambios. Consume la API del [paso 6](#6-levantar-la-api-backend-express), que debe estar corriendo en otra terminal. Aquí también se ejecutan las pruebas automatizadas del frontend.

Abre **otra** terminal, distinta de la de la API.

**Linux y Windows con WSL** (terminal de Ubuntu)
```bash
cd frontend
cp .env.example .env      # indica a qué URL está la API (VITE_API_URL)
npm ci
npm test                  # debe dar 321 pruebas en verde
npm run dev               # abre http://localhost:5173
```

**Windows con Docker Desktop (PowerShell)**
```powershell
cd frontend
Copy-Item .env.example .env
npm ci
npm test
npm run dev
```

---

## 8. Comprobar que todo funciona

**Quién:** Dev Backend y Dev Frontend.

| Comprobación | Linux y Windows con WSL | Windows con Docker Desktop (PowerShell) | Resultado esperado |
|---|---|---|---|
| La API responde | `curl -s http://localhost:3000/api/health` | `Invoke-RestMethod http://localhost:3000/api/health` | `ok: true` |
| El catálogo tiene datos | `curl -s http://localhost:3000/api/productos` | `Invoke-RestMethod http://localhost:3000/api/productos` | 9 productos activos |
| El login funciona | Abre `http://localhost:5173/login` | igual | Con el admin, lleva al panel `/admin` |
| Las pruebas del frontend pasan | `npm test` en `frontend/` | igual | 321 pruebas en verde |
| Las pruebas del backend pasan (Dev Backend) | Una sola vez: crear `.env.test` como indica [backend/README](../backend/README.md#pruebas-automatizadas) (con Docker, `bike_store_test` ya existe). Luego, en `backend/`: `npm run test:db` y `npm test` | igual | `Listo: 10 productos…` y 292 pruebas en verde |

### Usuarios de prueba

| Rol | Cómo obtenerlo |
|---|---|
| admin | `admin@bikestore.local` / `CambiaEsta123`. Lo crea la API al arrancar, desde las variables `ADMIN_*` del `.env`. |
| cliente | Regístralo en `/registro`. La contraseña debe tener mínimo 8 caracteres, con mayúscula, minúscula y número. |

---

**¿Algo falló?** Revisa los [problemas frecuentes en la guía de pruebas locales](pruebas/GUIA_PRUEBAS_LOCALES.md#4-problemas-frecuentes).

**Siguiente paso:** con todo corriendo, toma tu tarea del sprint en el [ROADMAP](ROADMAP.md) y trabájala con tu guía de prompts ([backend](guias-prompts/GUIA_PROMPTS_BACKEND.md) o [frontend](guias-prompts/GUIA_PROMPTS_FRONTEND.md)), siguiendo el flujo de [CONTRIBUTING](../CONTRIBUTING.md).

---

## Anexo: alternativa sin Docker

**Cuándo usarla:** solo si en tu PC no se puede instalar Docker (por ejemplo, sin permisos de administrador). Reemplaza los [pasos 4](#4-levantar-la-base-de-datos-con-docker) y [5](#5-comprobar-la-base-de-datos); el resto de la guía es igual. Requiere PostgreSQL **15 o superior** (servidor y cliente [`psql`](GLOSARIO.md#psql)).

### A.1 Instalar PostgreSQL

**Linux**
```bash
sudo apt install -y postgresql postgresql-client
sudo systemctl enable --now postgresql
psql --version
```
Debian 13 instala la versión 17 y Ubuntu 24.04 la 16. **Si tu distribución instala una versión menor a 15** (por ejemplo Ubuntu 22.04), usa el repositorio oficial de PostgreSQL:
```bash
sudo apt install -y postgresql-common
sudo /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh
sudo apt install -y postgresql-17
```

**Windows:** descarga el instalador oficial desde **postgresql.org/download/windows** (versión 16 o 17) y durante la instalación:
1. Deja marcados *PostgreSQL Server* y *Command Line Tools*.
2. **Anota la contraseña** que te pide para el usuario `postgres`. La necesitarás en el paso A.2.
3. Deja el puerto en `5432`.

Luego agrega `psql` al PATH, cambiando `17` por la versión que instalaste:
```powershell
[Environment]::SetEnvironmentVariable("Path", $env:Path + ";C:\Program Files\PostgreSQL\17\bin", "User")
```

### A.2 Crear el rol y la base de datos

**Una sola vez** por PC.

Esto crea el [rol](GLOSARIO.md#rol-postgres) `bike_store_app` (el usuario con el que se conecta la API, que no es el superusuario `postgres`) y la base `bike_store`, configurada en hora de Colombia.

**Linux**
```bash
sudo -u postgres psql -c "CREATE ROLE bike_store_app WITH LOGIN PASSWORD 'cambia_esta_clave';"
sudo -u postgres psql -c "CREATE DATABASE bike_store OWNER bike_store_app;"
sudo -u postgres psql -c "ALTER DATABASE bike_store SET timezone TO 'America/Bogota';"
```

**Windows (PowerShell).** Cada comando pide la contraseña de `postgres` que anotaste al instalar:
```powershell
psql -U postgres -c "CREATE ROLE bike_store_app WITH LOGIN PASSWORD 'cambia_esta_clave';"
psql -U postgres -c "CREATE DATABASE bike_store OWNER bike_store_app;"
psql -U postgres -c "ALTER DATABASE bike_store SET timezone TO 'America/Bogota';"
```

- La zona horaria hace que las fechas del tablero y el año del número de pedido (`BS-AAAA-…`) queden en hora de Colombia.
- Si usas otra contraseña distinta de `cambia_esta_clave`, ponla también en `backend/.env` (`DB_PASSWORD`) en el [paso 6](#6-levantar-la-api-backend-express), junto con `DB_PORT=5432`.

### A.3 Aplicar las migraciones

Las [migraciones](GLOSARIO.md#migracion) crean las tablas (la `002`), cargan categorías y productos de ejemplo (la `003`, la [semilla](GLOSARIO.md#semilla)) convierten el carrito en un pedido en estado `carrito` (la `004` y la `005`, decisión D12 del [ROADMAP](ROADMAP.md#resueltas)), agregan la galería de imágenes (la `006`) la fecha del último restablecimiento de contraseña (la `007`) y pasan el token de recuperación a columnas de `usuarios` (la `008`). Se ejecutan **desde la raíz del repositorio**, **en orden** y **una a la vez**: revisa que cada una termine sin `ERROR` antes de la siguiente.

Para no escribir la contraseña del rol en cada comando, guárdala en una variable que solo dura mientras la terminal esté abierta:

**Linux**
```bash
export PGPASSWORD='cambia_esta_clave'
psql -h localhost -U bike_store_app -d bike_store -v ON_ERROR_STOP=1 -f database/migrations/002_modelo_bike_store.sql
psql -h localhost -U bike_store_app -d bike_store -v ON_ERROR_STOP=1 -f database/migrations/003_datos_semilla.sql
psql -h localhost -U bike_store_app -d bike_store -v ON_ERROR_STOP=1 -f database/migrations/004_estado_pedido_carrito.sql
psql -h localhost -U bike_store_app -d bike_store -v ON_ERROR_STOP=1 -f database/migrations/005_carrito_como_pedido.sql
psql -h localhost -U bike_store_app -d bike_store -v ON_ERROR_STOP=1 -f database/migrations/006_producto_imagenes.sql
psql -h localhost -U bike_store_app -d bike_store -v ON_ERROR_STOP=1 -f database/migrations/007_password_cambiada_en.sql
psql -h localhost -U bike_store_app -d bike_store -v ON_ERROR_STOP=1 -f database/migrations/008_token_recuperacion_en_usuarios.sql
psql -h localhost -U bike_store_app -d bike_store -c "SELECT count(*) FROM productos;"    # debe dar 10
unset PGPASSWORD
```

**Windows (PowerShell)**
```powershell
$env:PGPASSWORD = 'cambia_esta_clave'
psql -h localhost -U bike_store_app -d bike_store -v ON_ERROR_STOP=1 -f database/migrations/002_modelo_bike_store.sql
psql -h localhost -U bike_store_app -d bike_store -v ON_ERROR_STOP=1 -f database/migrations/003_datos_semilla.sql
psql -h localhost -U bike_store_app -d bike_store -v ON_ERROR_STOP=1 -f database/migrations/004_estado_pedido_carrito.sql
psql -h localhost -U bike_store_app -d bike_store -v ON_ERROR_STOP=1 -f database/migrations/005_carrito_como_pedido.sql
psql -h localhost -U bike_store_app -d bike_store -v ON_ERROR_STOP=1 -f database/migrations/006_producto_imagenes.sql
psql -h localhost -U bike_store_app -d bike_store -v ON_ERROR_STOP=1 -f database/migrations/007_password_cambiada_en.sql
psql -h localhost -U bike_store_app -d bike_store -v ON_ERROR_STOP=1 -f database/migrations/008_token_recuperacion_en_usuarios.sql
psql -h localhost -U bike_store_app -d bike_store -c "SELECT count(*) FROM productos;"    # debe dar 10
Remove-Item Env:PGPASSWORD
```

Si usaste otra contraseña al crear el rol en el paso A.2, pon esa en `PGPASSWORD`.

**Si tu base ya tenía la `002` y la `003`** (montaste el entorno antes de la decisión D12): aplica **solo la `004` y luego la `005`**. Comprueba que quedó bien con `psql -h localhost -U bike_store_app -d bike_store -c "\dt"`: deben aparecer 7 tablas y ya no `carritos` ni `carrito_items`. Luego aplica de la `006` a la `008`: quedan 7 tablas, con `producto_imagenes` y sin `tokens_recuperacion`.

**Si tu base ya tenía de la `002` a la `005`:** aplica **solo la `006`**, luego la `007` y luego la `008`, con los mismos comandos de arriba.

**Si tu base ya tenía de la `002` a la `006`:** aplica **solo la `007`** y luego la `008`.

**Si tu base ya tenía de la `002` a la `007`:** aplica **solo la `008`**. Con Docker, el comando está en [database/README](../database/README.md#con-docker).

- **Nunca ejecutes** `database/migrations/legacy_mysql/001_base_usuarios_equipos.sql`: es MySQL y falla.
- La `002`, la `005` y la `008` no se pueden aplicar dos veces sobre la misma base.
- Qué es una migración, cómo empezar de cero y cómo agregar una nueva: [database/README](../database/README.md).

### A.4 Ajustar el puerto en el `.env`

PostgreSQL instalado sin Docker escucha en el puerto **5432**. Después de copiar los archivos de ejemplo, cambia `DB_PORT=5433` por `DB_PORT=5432` en `backend/.env` (paso 6) y, si corres las pruebas del backend, también en `backend/.env.test`.
