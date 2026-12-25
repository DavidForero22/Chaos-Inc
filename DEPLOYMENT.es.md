🌐 **Español** · [English](DEPLOYMENT.md)

[⬅️ Volver al README](README.es.md)

# Guía de Despliegue en Producción – Chaos Resources

## Índice

1. [Despliegue recomendado: un solo servidor](#despliegue-recomendado-un-solo-servidor-oracle-cloud-o-vps)
2. [Requisitos previos](#requisitos-previos)
3. [Clonar el repositorio](#1-clonar-el-repositorio)
4. [Configurar variables de entorno](#2-configurar-variables-de-entorno)
5. [Construir y levantar los contenedores](#3-construir-y-levantar-los-contenedores)
6. [Despliegue con dominio real y HTTPS](#4-despliegue-con-dominio-real-y-https)

---

## Despliegue recomendado: un solo servidor (Oracle Cloud o VPS)

Usa `docker-compose-vps.yml`: incluye HTTPS automático (Caddy), guarda los avatares en un volumen y solo publica los puertos 80 y 443. Las secciones siguientes describen los otros compose.

<p align="center">
  <img src="docs/assets/home.png" alt="La aplicación una vez desplegada" width="620">
</p>

```mermaid
flowchart TD
    U["Navegador"] -- "80 / 443" --> P["proxy (Caddy)"]
    P -- "midominio.com" --> F["frontend (Nginx)"]
    P -- "api.midominio.com" --> B["backend (FrankenPHP)"]
    P -- "ws.midominio.com" --> W["reverb"]
    B --> M[("mysql")]
    B --> R[("redis")]
    Q["worker + scheduler"] --> M
    Q --> R
```

### 1. Crear el servidor (Oracle Cloud Always Free)

- Instancia **VM.Standard.A1.Flex** (ARM) con Ubuntu, **1 OCPU y 3 GB** de memoria. Los contenedores consumen unos 500 MB en reposo. No pases de 2 OCPU y 12 GB en total, que es el límite *Always Free*.
- En la *Security List* de la red, abre los puertos TCP **80** y **443**. Las imágenes Ubuntu de Oracle traen además reglas propias de `iptables`; como los puertos los publica Docker, normalmente no hace falta tocarlas.
- Oracle puede recuperar una instancia *Always Free* si durante 7 días la CPU, la red **y** la memoria están por debajo del 20 % (la memoria cuenta solo en las A1). Una web con pocas visitas no llegará en CPU ni en red, así que la memoria debe ser lo bastante pequeña para superar ese 20 %: con 3 GB debería superarlo; con 6 GB o más contaría como inactiva. Pasados unos días, mira la gráfica de memoria en la consola y comprueba las condiciones vigentes.

### 2. Apuntar el dominio

Crea tres registros DNS de tipo `A` hacia la IP pública: `midominio.com`, `api.midominio.com` y `ws.midominio.com`.

### 3. Instalar y levantar

```bash
curl -fsSL https://get.docker.com | sudo sh
git clone https://github.com/DavidForero22/Chaos-Inc && cd Chaos-Inc
cp .env.vps.example .env.vps
nano .env.vps   # rellenar todos los valores obligatorios
sudo docker compose -f docker-compose-vps.yml --env-file .env.vps up -d --build
```

Comprobación: `https://api.midominio.com/api/health`.

Para el acceso con Google o Discord, registra en cada proveedor `https://api.midominio.com/auth/{provider}/callback`.

### 4. Actualizar y copiar la base de datos

```bash
git pull
sudo docker compose -f docker-compose-vps.yml --env-file .env.vps up -d --build
```

El servicio `backup` guarda cada día una copia de la base de datos en `./backups` y borra las de más de 14 días. Cópialas también fuera del servidor: si se pierde el disco, se pierden con él. Para restaurar una (sustituye los datos actuales):

```bash
gunzip -c backups/chaosinc-AAAA-MM-DD.sql.gz | sudo docker compose -f docker-compose-vps.yml --env-file .env.vps exec -T mysql sh -c 'mysql -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE"'
```

La cuenta `SUPER_ADMIN_*` solo se crea si no hay ningún administrador: cambiar esas variables después no cambia su contraseña. Si la pierdes:

```bash
sudo docker compose -f docker-compose-vps.yml --env-file .env.vps exec backend php artisan admin:password correo@ejemplo.com
```

`down -v` borra la base de datos y los avatares: no lo uses en producción.

Con `APP_ENV=production`, el backend cachea la configuración y las rutas al arrancar y no vuelve a leer el código. Si cambias variables, recrea los contenedores con `up -d` (o reinicia el `backend` si editaste `backend/.env`).

Si ya tenías datos con MySQL 8.0, haz una copia **antes** de actualizar: al arrancar con MySQL 8.4 el volumen se convierte y no se puede volver a 8.0. Esto vale también para el `docker-compose.yml` de desarrollo.

---

## Requisitos previos

- **Docker** y **Docker Compose** instalados.
- **Git** para clonar el repositorio.
- Acceso a los registros DNS del dominio que vayas a utilizar.

---

## 1. Clonar el repositorio

```bash
git clone https://github.com/DavidForero22/Chaos-Inc
cd Chaos-Inc
```

---

## 2. Configurar variables de entorno

Se necesitan **3 archivos `.env`**, uno por cada capa del proyecto. Cada carpeta incluye un `.env.example` como referencia.

### 2.1. Raíz del proyecto

> Consulta el archivo `.env.example` en la raíz del proyecto.

- Cambia todas las contraseñas (`MYSQL_ROOT_PASSWORD`, `MYSQL_PASSWORD`, `REDIS_PASSWORD`) por valores fuertes y únicos.
- Si usas un dominio real, ajusta `DOMAIN`, `API_URL` y `FRONTEND_URL`.
- La web usa ese dominio en el sitemap, los enlaces canónicos y la vista previa al compartir. Se escribe al compilar: si cambia, hay que reconstruir la imagen de `frontend`.
- Si despliegas en un mismo servidor sin HTTPS, puedes dejar `localhost`, aunque **no se recomienda en producción**.

### 2.2. Backend

> Consulta el archivo `.env.example` en la carpeta `backend/`.

- Asegúrate de que `SESSION_DOMAIN` y `SANCTUM_STATEFUL_DOMAINS` estén configurados con tu dominio real.
- Las credenciales de OAuth deben corresponder a tu aplicación registrada en [Google Cloud Console](https://console.cloud.google.com) y [Discord Developer Portal](https://discord.com/developers/applications).

### 2.3. Frontend

> Consulta el archivo `.env.example` en la carpeta `frontend/`.

- Solo es necesario editar este archivo si quieres cambiar el esquema (`http`/`https`) o la clave de Reverb.

---

## 3. Construir y levantar los contenedores

```bash
docker-compose -f docker-compose-prod.yml up -d --build

docker-compose up -d --build # Para desarrollo local
```

Esto construirá las imágenes, creará las redes y levantará todos los servicios en segundo plano.

**Reset completo:** Si necesitas destruir los contenedores y volúmenes para empezar desde cero:

```bash
docker-compose -f docker-compose-prod.yml down -v

docker-compose down -v # Para desarrollo local
```

---

## 4. Despliegue con dominio real y HTTPS

Sigue estos pasos en orden:

1. **Configura el DNS** — apunta `mipaginaweb.com` y `api.mipaginaweb.com` a la IP de tu servidor.

2. **Actualiza el `.env` raíz** — establece `DOMAIN`, `API_URL` y `FRONTEND_URL` con las URLs reales (usa `https://`).

3. **Edita `docker-compose-prod.yml`**:
   - Cambia `VITE_REVERB_SCHEME=https` y `REVERB_SCHEME=https` en los argumentos/environment.
   - Verifica que `SANCTUM_STATEFUL_DOMAINS` contenga tu dominio real.

4. **Habilita SSL** mediante un proxy inverso. Opciones recomendadas:
   - **Caddy** — gestión automática de certificados (ya integrado si lo configuras correctamente).
   - **Nginx** — requiere configuración manual con Certbot/Let's Encrypt.
   - **FrankenPHP** — opción integrada en el propio contenedor PHP.
