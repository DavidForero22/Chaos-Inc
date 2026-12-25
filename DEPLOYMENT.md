🌐 **English** · [Español](DEPLOYMENT.es.md)

[⬅️ Back to the README](README.md)

# Production Deployment Guide – Chaos Resources

## Table of contents

1. [Recommended deployment: a single server](#recommended-deployment-a-single-server-oracle-cloud-or-vps)
2. [Prerequisites](#prerequisites)
3. [Clone the repository](#1-clone-the-repository)
4. [Configure the environment variables](#2-configure-the-environment-variables)
5. [Build and start the containers](#3-build-and-start-the-containers)
6. [Deploying with a real domain and HTTPS](#4-deploying-with-a-real-domain-and-https)

---

## Recommended deployment: a single server (Oracle Cloud or VPS)

Use `docker-compose-vps.yml`: it includes automatic HTTPS (Caddy), stores avatars in a volume and only publishes ports 80 and 443. The later sections describe the other compose files.

<p align="center">
  <img src="docs/assets/home.png" alt="The application once deployed" width="620">
</p>

```mermaid
flowchart TD
    U["Browser"] -- "80 / 443" --> P["proxy (Caddy)"]
    P -- "mydomain.com" --> F["frontend (Nginx)"]
    P -- "api.mydomain.com" --> B["backend (FrankenPHP)"]
    P -- "ws.mydomain.com" --> W["reverb"]
    B --> M[("mysql")]
    B --> R[("redis")]
    Q["worker + scheduler"] --> M
    Q --> R
```

### 1. Create the server (Oracle Cloud Always Free)

- A **VM.Standard.A1.Flex** (ARM) instance with Ubuntu, **1 OCPU and 3 GB** of memory. The containers use about 500 MB at rest. Do not go over 2 OCPU and 12 GB in total, which is the *Always Free* limit.
- In the network's *Security List*, open TCP ports **80** and **443**. Oracle's Ubuntu images also ship their own `iptables` rules; since Docker publishes the ports, you normally do not need to touch them.
- Oracle may reclaim an *Always Free* instance if, over 7 days, CPU, network **and** memory use all stay below 20% (memory only counts on A1). A site with few visitors will not reach that on CPU or network, so keep the memory small enough to stay above 20%: with 3 GB it should; with 6 GB or more the instance would count as idle. After a few days, look at the memory graph in the console and check the current conditions.

### 2. Point the domain

Create three `A` DNS records to the public IP: `mydomain.com`, `api.mydomain.com` and `ws.mydomain.com`.

### 3. Install and start

```bash
curl -fsSL https://get.docker.com | sudo sh
git clone https://github.com/DavidForero22/Chaos-Inc && cd Chaos-Inc
cp .env.vps.example .env.vps
nano .env.vps   # fill in every required value
sudo docker compose -f docker-compose-vps.yml --env-file .env.vps up -d --build
```

Check: `https://api.mydomain.com/api/health`.

For Google or Discord sign-in, register `https://api.mydomain.com/auth/{provider}/callback` with each provider.

### 4. Update and back up the database

```bash
git pull
sudo docker compose -f docker-compose-vps.yml --env-file .env.vps up -d --build
```

The `backup` service saves a daily copy of the database in `./backups` and deletes copies older than 14 days. Copy them off the server too: if the disk is lost, so are they. To restore one (it replaces the current data):

```bash
gunzip -c backups/chaosinc-YYYY-MM-DD.sql.gz | sudo docker compose -f docker-compose-vps.yml --env-file .env.vps exec -T mysql sh -c 'mysql -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE"'
```

The `SUPER_ADMIN_*` account is only created when there is no administrator: changing those variables later does not change its password. If you lose it:

```bash
sudo docker compose -f docker-compose-vps.yml --env-file .env.vps exec backend php artisan admin:password email@example.com
```

`down -v` deletes the database and the avatars: do not use it in production.

With `APP_ENV=production`, the backend caches configuration and routes on start-up and does not read the code again. If you change variables, recreate the containers with `up -d` (or restart `backend` if you edited `backend/.env`).

If you already had data on MySQL 8.0, back it up **before** updating: starting with MySQL 8.4 converts the volume and you cannot go back to 8.0. This also applies to the development `docker-compose.yml`.

---

## Prerequisites

- **Docker** and **Docker Compose** installed.
- **Git** to clone the repository.
- Access to the DNS records of the domain you are going to use.

---

## 1. Clone the repository

```bash
git clone https://github.com/DavidForero22/Chaos-Inc
cd Chaos-Inc
```

---

## 2. Configure the environment variables

**Three `.env` files** are needed, one per layer of the project. Each folder includes a `.env.example` as a reference.

### 2.1. Project root

> See the `.env.example` file at the project root.

- Change every password (`MYSQL_ROOT_PASSWORD`, `MYSQL_PASSWORD`, `REDIS_PASSWORD`) to strong, unique values.
- If you use a real domain, set `DOMAIN`, `API_URL` and `FRONTEND_URL`.
- The site uses that domain in the sitemap, canonical links and share previews. It is written at build time: if it changes, rebuild the `frontend` image.
- If you deploy on a single server without HTTPS you can keep `localhost`, although this is **not recommended in production**.

### 2.2. Backend

> See the `.env.example` file in the `backend/` folder.

- Make sure `SESSION_DOMAIN` and `SANCTUM_STATEFUL_DOMAINS` use your real domain.
- OAuth credentials must belong to your application registered in the [Google Cloud Console](https://console.cloud.google.com) and the [Discord Developer Portal](https://discord.com/developers/applications).

### 2.3. Frontend

> See the `.env.example` file in the `frontend/` folder.

- You only need to edit this file to change the scheme (`http`/`https`) or the Reverb key.

---

## 3. Build and start the containers

```bash
docker-compose -f docker-compose-prod.yml up -d --build

docker-compose up -d --build # For local development
```

This builds the images, creates the networks and starts every service in the background.

**Full reset:** to destroy containers and volumes and start from scratch:

```bash
docker-compose -f docker-compose-prod.yml down -v

docker-compose down -v # For local development
```

---

## 4. Deploying with a real domain and HTTPS

Follow these steps in order:

1. **Configure DNS** — point `mywebsite.com` and `api.mywebsite.com` to your server's IP.

2. **Update the root `.env`** — set `DOMAIN`, `API_URL` and `FRONTEND_URL` to the real URLs (use `https://`).

3. **Edit `docker-compose-prod.yml`**:
   - Set `VITE_REVERB_SCHEME=https` and `REVERB_SCHEME=https` in the arguments/environment.
   - Check that `SANCTUM_STATEFUL_DOMAINS` contains your real domain.

4. **Enable SSL** with a reverse proxy. Recommended options:
   - **Caddy** — automatic certificate management (already integrated if configured correctly).
   - **Nginx** — requires manual setup with Certbot/Let's Encrypt.
   - **FrankenPHP** — option built into the PHP container itself.
