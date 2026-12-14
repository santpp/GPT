#!/bin/bash
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
# Agora New App · Sitio de prueba de la refactorización (2.46.59–2.46.61), aparte de producción.
# Copia la base y la configuración de un sitio existente a un sitio de prueba vacío y le instala el ZIP de esta carpeta.
# No toca el sitio de origen: solo lo lee (mysqldump y copia de config.php y motor-vault.key).
#
# Uso (como root, en el VPS):
#   bash preparar-prueba.sh /home/mi.agoradigital.app /home/refactorizacion.agoradigital.app BASE_DE_PRUEBA USUARIO_DE_PRUEBA
# Antes: crear en CyberPanel el sitio refactorizacion.agoradigital.app (con SSL) y una base vacía con su usuario.
set -euo pipefail

ORIGEN=${1:?Falta la carpeta del sitio de origen, p. ej. /home/mi.agoradigital.app}
DESTINO=${2:?Falta la carpeta del sitio de prueba, p. ej. /home/refactorizacion.agoradigital.app}
BASE=${3:?Falta el nombre de la base de prueba (creada vacía en CyberPanel)}
USUARIO=${4:?Falta el usuario de esa base}
AQUI=$(cd "$(dirname "$0")" && pwd)
ZIP=${ZIP:-$(ls "$AQUI"/agora-new-app-2.46.6*.zip "$AQUI"/../agora-new-app-2.46.6*.zip 2>/dev/null | sort -V | tail -1 || true)}
[ -n "$ZIP" ] && [ -f "$ZIP" ] || { echo "No encuentro el ZIP agora-new-app-2.46.6x.zip: ponlo junto a este guion o indica ZIP=/ruta/al.zip"; exit 1; }

[ "$(id -u)" = 0 ] || { echo "Corre este guion como root."; exit 1; }
[ -f "$ORIGEN/servidor/config/config.php" ] || { echo "No encuentro $ORIGEN/servidor/config/config.php"; exit 1; }
[ -d "$DESTINO" ] || { echo "No existe $DESTINO: crea primero el sitio en CyberPanel."; exit 1; }
[ "$(readlink -f "$ORIGEN")" != "$(readlink -f "$DESTINO")" ] || { echo "El destino no puede ser el mismo sitio de origen."; exit 1; }
(cd "$(dirname "$ZIP")" && sha256sum -c "$(basename "$ZIP").sha256") || { echo "El ZIP no coincide con su .sha256."; exit 1; }
command -v unzip >/dev/null && command -v rsync >/dev/null || { echo "Faltan unzip o rsync: apt-get install -y unzip rsync"; exit 1; }

read -rsp "Clave del usuario $USUARIO de la base $BASE: " CLAVE; echo

# Datos de la base de origen (solo lectura)
lee(){ php -r '$c=require $argv[1]; echo $c["db"][$argv[2]] ?? "";' "$ORIGEN/servidor/config/config.php" "$1"; }
O_HOST=$(lee host); O_PUERTO=$(lee port); O_BASE=$(lee name); O_USR=$(lee user); O_CLAVE=$(lee password)
[ "$O_BASE" != "$BASE" ] || { echo "La base de prueba no puede ser la misma de origen ($O_BASE)."; exit 1; }

VOLCADO=$(mktemp /root/refactorizacion-XXXXXX.sql 2>/dev/null || mktemp)
# Sin DEFINER: el usuario de la base de prueba no tiene SUPER y los disparadores de Facturación lo llevan.
echo "1/5 · Copiando la base $O_BASE → $BASE (el origen sigue funcionando)…"
MYSQL_PWD="$O_CLAVE" mysqldump -h "${O_HOST:-127.0.0.1}" -P "${O_PUERTO:-3306}" -u "$O_USR" --single-transaction --quick --routines --triggers "$O_BASE" | sed -E 's/DEFINER=`[^`]+`@`[^`]+`//g' > "$VOLCADO"
MYSQL_PWD="$CLAVE" mysql -h 127.0.0.1 -u "$USUARIO" "$BASE" < "$VOLCADO"
rm -f "$VOLCADO"

echo "2/5 · Instalando el ZIP en $DESTINO…"
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
unzip -q "$ZIP" -d "$TMP"
[ -d "$DESTINO/public_html" ] && [ -n "$(ls -A "$DESTINO/public_html" 2>/dev/null | grep -v '^\.well-known$' || true)" ] && cp -a "$DESTINO/public_html" "$DESTINO/public_html.antes-$(date +%Y%m%d%H%M)"
mkdir -p "$DESTINO/public_html" "$DESTINO/servidor"
rsync -a --delete --exclude '.well-known/' "$TMP/public_html/" "$DESTINO/public_html/"
rsync -a --exclude 'config/config.php' --exclude 'storage/' "$TMP/servidor/" "$DESTINO/servidor/"

echo "3/5 · Configuración: la de origen con la base de prueba y la nueva dirección…"
mkdir -p "$DESTINO/servidor/storage"
cp -a "$ORIGEN/servidor/storage/motor-vault.key" "$DESTINO/servidor/storage/" 2>/dev/null || echo "   Aviso: el origen no tiene storage/motor-vault.key (los tokens habrá que volver a escribirlos)."
php -r '
  $c=require $argv[1];
  $c["db"]["name"]=$argv[2]; $c["db"]["user"]=$argv[3]; $c["db"]["password"]=$argv[4]; $c["db"]["host"]="127.0.0.1";
  $c["app_url"]="https://".$argv[5]; unset($c["dominios"]);
  file_put_contents($argv[6],"<?php\nreturn ".var_export($c,true).";\n");
' "$ORIGEN/servidor/config/config.php" "$BASE" "$USUARIO" "$CLAVE" "$(basename "$DESTINO")" "$DESTINO/servidor/config/config.php"
rm -f "$DESTINO/servidor/config/dominios.txt"

echo "4/5 · Dueño y permisos del sitio de prueba…"
QUIEN=$(stat -c '%U:%G' "$DESTINO")
chown -R "$QUIEN" "$DESTINO/public_html" "$DESTINO/servidor"
chmod 640 "$DESTINO/servidor/config/config.php"; chmod 770 "$DESTINO/servidor/storage"

echo "5/5 · Listo. Sin cron a propósito: el sitio de prueba no manda avisos, push ni correos por su cuenta."
systemctl restart lsws 2>/dev/null || /usr/local/lsws/bin/lswsctrl restart >/dev/null 2>&1 || echo "   Reinicia el servidor web (systemctl restart lsws)."
echo "Abre https://$(basename "$DESTINO") y sigue la lista de LEEME.md. Para borrarlo: elimina el sitio y la base en CyberPanel."
