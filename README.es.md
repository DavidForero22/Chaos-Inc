🌐 **Español** · [English](README.md)

# Chaos Resources

> Un juego de cartas multijugador en tiempo real para navegador, donde los revólveres son grapadoras, las balas son correos "con copia a todos" y el objetivo es **sobrevivir a la reestructuración**.

**Chaos Resources** traslada la tensión del juego de mesa [Bang!](https://en.wikipedia.org/wiki/Bang!_(card_game)) del Salvaje Oeste a una oficina moderna al borde del colapso. Es una plataforma web completa: cuentas de usuario, invitados, salas en tiempo real, amistades, logros, niveles de experiencia, clasificación, temas claro y oscuro y panel de administración.

El proyecto es el trabajo de fin de curso del ciclo formativo de grado superior de **Desarrollo de Aplicaciones Web**.

- Repositorio: <https://github.com/DavidForero22/Chaos-Inc>

<p align="center">
  <img src="docs/assets/gameplay.gif" alt="Una partida de Chaos Resources: el jefe ataca y el rival reacciona" width="820">
</p>

---

## Índice

1. [El juego](#el-juego)
2. [Capturas](#capturas)
3. [Funcionalidades](#funcionalidades)
4. [Tecnologías](#tecnologías)
5. [Arquitectura](#arquitectura)
6. [Rendimiento y seguridad](#rendimiento-y-seguridad)
7. [Estructura del repositorio](#estructura-del-repositorio)
8. [Puesta en marcha](#puesta-en-marcha)
9. [Variables de entorno](#variables-de-entorno)
10. [Documentación](#documentación)

---

## El juego

La partida se basa en la desconfianza. Excepto el **Jefe**, cuya identidad es pública desde el inicio, el resto de jugadores mantiene su rol oculto.

| Rol | Objetivo de victoria |
| --- | --- |
| **Jefe** | Eliminar a todos los Sindicalistas y a la Becaria. |
| **Secretario** | Proteger al Jefe. Gana si el Jefe gana. |
| **Sindicalista** | Eliminar al Jefe para "liberar" la empresa. |
| **Becaria** | Es el agente del caos: debe ser la última superviviente para ascender a Jefe. |

Una partida admite de **3 a 6 jugadores**. El reparto de roles depende del número de jugadores:

| Jugadores | Jefe | Secretario | Becaria | Sindicalistas |
| :---: | :---: | :---: | :---: | :---: |
| 3 | 1 | 0 | 1 | 1 |
| 4 | 1 | 0 | 1 | 2 |
| 5 | 1 | 1 | 1 | 2 |
| 6 | 1 | 1 | 1 | 3 |

### Mecánicas principales

- **Estrés en lugar de vida.** Cada jugador tiene una barra de estrés. Al alcanzar el máximo (5 el Jefe, 4 el resto) sufre un *burnout* y queda eliminado.
- **Tablero circular y alcance.** Los jugadores se sientan en círculo; solo se puede atacar a quien esté dentro del alcance (1 por defecto). Algunas cartas pasivas lo modifican.
- **Cartas por tipo de efecto:** ataques, curación, defensas (evasión), utilidades (robo, sabotaje, bloqueo…), **pasivas** (equipamiento permanente) y **cartas caóticas** con efectos extremos que requieren sacrificar otra carta.
- **Turnos temporizados.** Cada turno tiene un límite de tiempo configurable por sala (60–120 s). Si se agota, el turno se salta automáticamente.

### Flujo de un turno

```mermaid
flowchart LR
    A["Robar 2 cartas"] --> B["Jugar cartas"]
    B --> C{"¿Más cartas que<br/>el límite de mano?"}
    C -->|"sí"| D["Descartar"]
    C -->|"no"| E["Fin del turno"]
    D --> E
    E --> F["Siguiente jugador"]
    B -.->|"se agota el tiempo"| E
```

1. **Suministros:** el jugador roba dos cartas del mazo central.
2. **Oficina:** juega las cartas que quiera (solo un ataque individual por turno, salvo cartas especiales).
3. **Descarte:** si tiene más cartas que su límite de mano (depende de su estrés actual), debe descartar antes de terminar el turno.

### Estética

Interfaz **"Bureaucratic-Punk"**: texturas de cartón, papel de libreta, sellos de tinta y madera, y modales que simulan expedientes. El tablero de juego es *landscape-first*: en móviles en vertical se solicita girar el dispositivo.

---

## Capturas

| Menú principal | Sala de espera |
| :---: | :---: |
| <img src="docs/assets/home.png" alt="Menú principal" width="420"> | <img src="docs/assets/waiting-room.png" alt="Sala de espera" width="420"> |
| **Tablero de juego** | **Fin de partida** |
| <img src="docs/assets/board.png" alt="Tablero de juego" width="420"> | <img src="docs/assets/game-over.png" alt="Fin de partida" width="420"> |
| **Perfil y estadísticas** | **Panel de administración** |
| <img src="docs/assets/profile.png" alt="Perfil y estadísticas" width="420"> | <img src="docs/assets/admin.png" alt="Panel de administración" width="420"> |
| **Galería de cartas** | **Tema oscuro** |
| <img src="docs/assets/gallery.png" alt="Galería de cartas descubiertas" width="420"> | <img src="docs/assets/board-dark.png" alt="Tablero de juego con el tema oscuro" width="420"> |

Los jugadores de las capturas son simulados.

---

## Funcionalidades

- **Autenticación múltiple:** registro con email y contraseña, inicio de sesión con **Google** y **Discord**, y acceso como **invitado** sin registro.
- **Salas en tiempo real:** crear salas públicas o privadas (con contraseña), lista de salas actualizada en vivo, sala de espera, expulsión de jugadores, enlace para compartir.
- **Partidas en tiempo real** con WebSockets, reconexión tolerante a caídas y herencia automática del cargo de Jefe si este se desconecta.
- **Sistema de amistades:** solicitudes, aceptación, rechazo y eliminación de amigos.
- **Progresión:** experiencia, niveles (hasta el 50), **46 logros**, monedas y una tienda de piezas para el personaje, galería de coleccionables y cartas descubiertas.
- **Perfil y estadísticas:** historial de partidas, gráficas de rendimiento, personaje personalizable.
- **Clasificación global** de jugadores.
- **Sala de control** (administración): resumen, analíticas, usuarios, partidas, salas en vivo, moderación de nombres y denuncias, suspensiones, avisos, modo mantenimiento, registro de acciones y exportación a CSV.
- **Temas claro y oscuro,** automáticos o a elección del jugador, y **adornos de temporada** en cinco fiestas del año.
- **Accesibilidad:** navegación con teclado, foco visible y contraste comprobado en los dos temas.
- **Preparada para varios idiomas:** los textos de la web y del servidor están en catálogos. Hoy solo hay español.
- **Salas de depuración** (solo administradores) con herramientas para manipular la partida y probar el juego.
- **Privacidad:** los invitados se anonimizan y archivan automáticamente pasadas 24 horas, conservando las estadísticas de las partidas.

---

## Tecnologías

| Capa | Tecnologías |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite, Zustand, React Router, Tailwind CSS 4 + CSS Modules, Axios, Laravel Echo + pusher-js, i18next, ECharts |
| **Backend** | PHP 8.3+ (PHP 8.4 en Docker), Laravel 13, Laravel Sanctum (autenticación *stateful* por cookies), Laravel Socialite (Google y Discord), Laravel Reverb (WebSockets) |
| **Datos** | MySQL 8.4 (usuarios, historial, logros) y Redis/Valkey (estado de salas y partidas en curso, colas) |
| **Infraestructura** | Docker y Docker Compose, FrankenPHP (Caddy), Nginx (frontend en producción), Coolify |
| **Herramientas** | Bun (gestor de paquetes del frontend), Composer, ESLint, PHPUnit, Laravel Pint |

---

## Arquitectura

Chaos Resources sigue un modelo de **desacoplamiento híbrido**: una SPA en React que consume una API REST privada en Laravel y recibe eventos en tiempo real mediante WebSockets.

```mermaid
flowchart LR
    subgraph Navegador
        SPA["SPA React<br/>(Zustand + Axios + Echo)"]
    end

    subgraph Servidor
        API["API Laravel<br/>(FrankenPHP)"]
        WS["Laravel Reverb<br/>(WebSockets)"]
        Q["Workers de cola<br/>+ Scheduler"]
    end

    MySQL[("MySQL<br/>persistencia")]
    Redis[("Redis / Valkey<br/>estado de partidas y colas")]

    SPA -- "REST + cookies de sesión" --> API
    SPA <-- "eventos en tiempo real" --> WS
    API -- "broadcast" --> WS
    API <--> MySQL
    API <--> Redis
    Q <--> Redis
    Q <--> MySQL
    Q -- "broadcast" --> WS
```

1. **Acción:** el jugador realiza una acción (por ejemplo, jugar una carta) vía REST.
2. **Procesamiento:** el backend valida la jugada, actualiza el estado en Redis y emite un evento por un canal de presencia.
3. **Difusión:** todos los jugadores conectados reciben el evento y se resincronizan con el servidor, actualizando sus *stores* de Zustand.
4. **Tiempos y resoluciones diferidas:** los temporizadores de turno, las ventanas de reacción y las desconexiones se resuelven con *jobs* programados en cola.

**Decisiones clave:**

- **Redis como fuente de verdad de las partidas en curso.** Las salas y partidas son efímeras (TTL de 24 h); solo al finalizar se persiste el resultado en MySQL.
- **El servidor es autoritativo.** El cliente nunca decide el resultado de una jugada: envía la intención y recibe el estado resultante.
- **Autenticación *stateful* con cookies.** Sanctum en modo SPA con protección CSRF; los invitados son usuarios reales marcados como `is_guest`.
- **Token de partida (`X-Game-Token`)** adicional para identificar al jugador dentro de una sala.

---

## Rendimiento y seguridad

Antes de preparar el despliegue se auditó la aplicación y se aplicaron mejoras. Las cifras se midieron en local, limitando el servidor a un núcleo de CPU:

| Medida | Antes | Después |
| --- | :---: | :---: |
| Peso de la página de inicio | 1287 KB | 464 KB |
| Pintado del contenido principal (LCP) | 1,5 s | 0,9 s |
| Peso de la página de perfil | 2311 KB | 809 KB |
| Latencia de la API durante 6 inicios de sesión simultáneos | 679 ms | 18 ms |
| Peticiones por segundo | 195 | 336 |
| Consultas SQL por sincronización de partida | 8 | 3 |

```mermaid
flowchart LR
    U["Navegador"] -- "HTTPS" --> P["Caddy<br/>TLS + compresión"]
    P --> F["Nginx<br/>SPA"]
    P --> B["FrankenPHP<br/>API Laravel"]
    P --> W["Reverb<br/>WebSockets"]
    B --> D[("MySQL 8.4")]
    B --> R[("Valkey")]
```

En seguridad se revisaron, entre otros puntos, el inicio de sesión social (solo correos verificados y sin vinculación automática de cuentas), los límites de peticiones y el acceso a las herramientas de depuración, y se actualizó a Laravel 13 y MySQL 8.4.

Las mediciones posteriores y los límites que debe cumplir la web están en [`docs/rendimiento.es.md`](docs/rendimiento.es.md).

---

## Estructura del repositorio

```text
Chaos-Inc/
├── backend/                  # API Laravel + WebSockets + colas  → backend/README.md
├── frontend/                 # SPA React + TypeScript            → frontend/README.md
├── docker/                   # Dockerfiles, Caddyfile, nginx.conf y entrypoint
├── docs/                     # Documentación técnica detallada
├── docker-compose.yml        # Entorno de desarrollo local
├── docker-compose-vps.yml    # Producción en un solo servidor con HTTPS
├── docker-compose-prod.yml   # Producción con Docker Compose
├── docker-compose-coolify.yml# Producción en Coolify
├── DEPLOYMENT.es.md          # Guía de despliegue (DEPLOYMENT.md en inglés)
└── .env.example              # Variables de entorno de la raíz
```

---

## Puesta en marcha

### Requisitos

- [Docker](https://docs.docker.com/get-docker/) y Docker Compose.
- Git.

### Entorno de desarrollo con Docker

1. **Clonar el repositorio**

   ```bash
   git clone https://github.com/DavidForero22/Chaos-Inc
   cd Chaos-Inc
   ```

2. **Crear los tres archivos `.env`** a partir de sus plantillas

   ```bash
   cp .env.example .env
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

3. **Rellenar los valores obligatorios**
   - `.env` (raíz): `MYSQL_ROOT_PASSWORD`, `MYSQL_PASSWORD` y `REDIS_PASSWORD`.
   - `backend/.env`: `APP_KEY`, las credenciales de Reverb (`REVERB_APP_ID`, `REVERB_APP_KEY`, `REVERB_APP_SECRET`), los datos del superadministrador (`SUPER_ADMIN_*`) y, si se quiere probar el acceso social, las credenciales OAuth de Google y Discord.
   - `frontend/.env`: `VITE_REVERB_APP_KEY` (el mismo valor que `REVERB_APP_KEY`).

   Para generar la `APP_KEY`:

   ```bash
   docker compose run --rm backend php artisan key:generate
   ```

4. **Levantar los servicios**

   ```bash
   docker compose up -d --build
   ```

   Al arrancar, el backend espera a MySQL, ejecuta las migraciones y los *seeders* (cartas, logros y superadministrador) automáticamente.

5. **Abrir la aplicación**

   | Servicio | URL |
   | --- | --- |
   | Frontend | <http://localhost:5173> |
   | API | <http://localhost:8000> (`/api/v1/health` para comprobarla) |
   | WebSockets (Reverb) | `ws://localhost:8080` |
   | MySQL | `localhost:3307` |
   | Redis (Valkey) | `localhost:6379` |

Para destruir contenedores y volúmenes y empezar desde cero:

```bash
docker compose down -v
```

> **Nota:** en desarrollo, Redis ejecuta un `FLUSHALL` cada vez que arranca, por lo que las salas y partidas en curso se pierden al reiniciar el contenedor.

### Servicios del `docker-compose.yml`

| Servicio | Función |
| --- | --- |
| `frontend` | Servidor de desarrollo de Vite con recarga en caliente (Bun). |
| `backend` | API Laravel servida con FrankenPHP. |
| `reverb` | Servidor WebSocket (`php artisan reverb:start`). |
| `worker` | Procesa la cola de *jobs* (3 réplicas). |
| `scheduler` | Ejecuta las tareas programadas (`php artisan schedule:work`). |
| `mysql` | Base de datos relacional. |
| `redis` | Estado de partidas y colas (imagen Valkey 8). |

### Ejecución sin Docker

Requiere PHP 8.3+ con la extensión `phpredis`, Composer, MySQL, Redis y [Bun](https://bun.sh). Consulta [`backend/README.md`](backend/README.es.md) y [`frontend/README.md`](frontend/README.es.md) para los pasos detallados de cada parte.

### Despliegue en producción

Consulta [`DEPLOYMENT.md`](DEPLOYMENT.es.md): la opción recomendada es `docker-compose-vps.yml` (un solo servidor con HTTPS automático); también cubre `docker-compose-prod.yml` y `docker-compose-coolify.yml`.

---

## Variables de entorno

Se necesitan **tres archivos `.env`**, uno por capa. Cada carpeta incluye un `.env.example` documentado.

| Archivo | Para qué sirve |
| --- | --- |
| [`.env.example`](.env.example) | Credenciales de MySQL y Redis, y URLs base (`DOMAIN`, `API_URL`, `FRONTEND_URL`) usadas por Docker Compose. |
| [`backend/.env.example`](backend/.env.example) | Configuración de Laravel: base de datos, Redis, sesión/Sanctum, Reverb, OAuth y superadministrador. |
| [`frontend/.env.example`](frontend/.env.example) | Conexión del cliente con Reverb y, opcionalmente, la URL de la API. |

> Los archivos `.env` están excluidos de Git. Nunca subas credenciales reales al repositorio.

---

## Documentación

La documentación técnica detallada vive fuera de este README:

| Documento | Contenido |
| --- | --- |
| [`backend/README.md`](backend/README.es.md) | Arquitectura, estructura, API, jobs, tareas programadas y configuración del backend. |
| [`frontend/README.md`](frontend/README.es.md) | Arquitectura, estructura, enrutado, estado, capa de red y *sockets* del frontend. |
| [`docs/rooms.md`](docs/rooms.es.md) | **Sistema de salas y partidas:** ciclo de vida de una sala, tokens, desconexiones y reconexión, flujo de turnos, reacciones y finalización. |
| [`docs/friendships.md`](docs/friendships.es.md) | **Sistema de amistades:** modelo de datos, endpoints, reglas y estados de una solicitud. |
| [`docs/social-auth.md`](docs/social-auth.es.md) | **Autenticación social:** flujo OAuth con Google y Discord, vinculación y desvinculación de cuentas, gestión de errores. |
| [`docs/cards-system.md`](docs/cards-system.es.md) | **Sistema de cartas:** catálogo, mazo y reparto, instancias, cómo se juega una carta, pasivas, cartas caóticas, estadísticas y galería. |
| [`docs/new-cards.md`](docs/new-cards.es.md) | **Guía para crear cartas nuevas:** configuración, validación, efecto, base de datos, frontend y pruebas. |
| [`docs/achievements.md`](docs/achievements.es.md) | **Logros:** catálogo, cuándo se evalúan, notificaciones y guía para crear logros nuevos. |
| [`docs/levels.md`](docs/levels.es.md) | **Niveles y experiencia:** cómo se gana XP, la curva de niveles y cómo modificar el sistema. |
| [`DEPLOYMENT.md`](DEPLOYMENT.es.md) | Guía de despliegue en producción. |
| [`docs/rendimiento.es.md`](docs/rendimiento.es.md) | Mediciones, límites de peso y tiempos, y cómo medirlos. |
| [`docs/seo.es.md`](docs/seo.es.md) | Buscadores, enlaces compartidos y cómo añadir una página. |
| [`docs/plan-temas.md`](docs/plan-temas.md) | Diseño de los temas claro y oscuro. |
| [`docs/licencias.es.md`](docs/licencias.es.md) | Autoría y licencia de imágenes, fuentes y sonidos. |
| [`docs/known-issues.md`](docs/known-issues.md) y [`docs/pendientes.md`](docs/pendientes.md) | Fallos conocidos y tareas pendientes. |
