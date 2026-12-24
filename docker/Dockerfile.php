FROM dunglas/frankenphp:1-php8.4

# Instalar dependencias del sistema y netcat
RUN apt-get update && apt-get install -y \
    libpng-dev \
    libonig-dev \
    libxml2-dev \
    zip \
    unzip \
    curl \
    netcat-openbsd \
    dos2unix

# Instalar extensiones de PHP
RUN pecl install redis && docker-php-ext-enable redis
RUN install-php-extensions pdo_mysql mbstring exif pcntl bcmath gd

# Composer
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

# Copiar solo los archivos de dependencias
COPY ./backend/composer.json ./backend/composer.lock /var/www/html/

# Instalar sin scripts ni autoloader (para que no falle al no tener el código aún)
# Las herramientas de desarrollo solo se instalan con docker-compose.yml
ARG COMPOSER_FLAGS="--no-dev"
RUN composer install --no-interaction --no-scripts --no-autoloader --prefer-dist $COMPOSER_FLAGS

COPY ./backend /var/www/html

# Generar el autoloader optimizado
RUN composer dump-autoload --optimize $COMPOSER_FLAGS

# No enseñar la versión de PHP ni los errores. El código solo se vuelve a leer en desarrollo
RUN printf 'expose_php=Off\ndisplay_errors=Off\nlog_errors=On\nopcache.validate_timestamps=${PHP_VALIDATE_TIMESTAMPS}\n' > /usr/local/etc/php/conf.d/zz-chaos.ini
ENV PHP_VALIDATE_TIMESTAMPS=1

# El servidor no funciona como root: solo puede escribir en estas carpetas y abrir el puerto 80
RUN ln -sfn /var/www/html/storage/app/public /var/www/html/public/storage \
    && setcap CAP_NET_BIND_SERVICE=+ep /usr/local/bin/frankenphp \
    && chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache /config /data

# Configuración del Entrypoint
COPY ./docker/docker-entrypoint.sh /usr/local/bin/
RUN dos2unix /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

# Añadir el caddyfile directamente a la imagen
COPY ./docker/Caddyfile /etc/caddy/Caddyfile

USER www-data

# Establecer el script como el punto de entrada
ENTRYPOINT ["docker-entrypoint.sh"]