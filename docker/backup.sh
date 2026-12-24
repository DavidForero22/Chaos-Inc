#!/bin/bash
# docker/backup.sh
# Copia diaria de la base de datos en /backups. Borra las de más de BACKUP_DAYS días.
# Contienen datos personales: solo las puede leer root.
umask 077
export MYSQL_PWD="$MYSQL_PASSWORD"
days="${BACKUP_DAYS:-14}"

while true; do
    file="/backups/chaosinc-$(date -u +%Y-%m-%d).sql.gz"

    if [ ! -s "$file" ]; then
        # pipefail: si mysqldump falla, no se da por buena una copia vacía
        if (set -o pipefail; mysqldump -h mysql -u "$MYSQL_USER" --no-tablespaces --single-transaction "$MYSQL_DATABASE" | gzip > "$file.tmp"); then
            mv "$file.tmp" "$file"
            echo "Copia guardada: $file"

            limit=$(date -u -d "-$days days" +%Y-%m-%d)
            for old in /backups/chaosinc-*.sql.gz; do
                day="${old#/backups/chaosinc-}"
                [[ "${day%.sql.gz}" < "$limit" ]] && rm -f "$old"
            done
        else
            rm -f "$file.tmp"
            echo "ERROR: no se ha podido hacer la copia. Se reintentará en una hora." >&2
        fi
    fi

    sleep 3600
done
