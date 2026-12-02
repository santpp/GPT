#!/usr/bin/env bash
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
#
# 2.33.1 · nueva.agoradigital.app abre este mismo Ágora, sin borrar su sitio de CyberPanel (pedido del usuario: «muy complicado»).
# Un solo comando, como root:
#
#   bash /home/mi.agoradigital.app/servidor/bin/nueva.sh activar
#
# Qué hace «activar» (una vez):
#   1. Respaldo de la carpeta del sitio nueva en /root (la base de datos de Mobile no se toca nunca).
#   2. Pausa el cron de Mobile (comenta sus líneas; «deshacer» las vuelve a poner).
#   3. Guarda los archivos de Mobile en public_html-mobile y pone en su lugar una copia de este Ágora,
#      con la misma configuración y la misma clave (misma base de datos: los mismos datos al instante).
#   4. Agrega https://nueva.agoradigital.app a servidor/config/dominios.txt (dirección permitida).
#   5. Deja un cron de root que copia cada minuto lo que cambie aquí: al actualizar mi.agoradigital.app,
#      nueva queda igual sola. No hay nada más que hacer en cada actualización.
# Otros: «estado» (cómo está), «sincronizar» (copiar ya) y «deshacer» (vuelve Mobile en un minuto).
# Para otra dirección o carpeta: AGORA_NUEVA_DOMINIO=… AGORA_NUEVA_DIR=/home/… bash nueva.sh activar
set -euo pipefail

ERP=$(cd "$(dirname "$0")/../.." && pwd)
DOM=${AGORA_NUEVA_DOMINIO:-nueva.agoradigital.app}
NUEVA=${AGORA_NUEVA_DIR:-/home/$DOM}
CRON_D=${AGORA_CRON_D:-/etc/cron.d}
CRON_F=$CRON_D/agora-nueva
RESP=${AGORA_RESPALDOS:-/root}
DOMS=$ERP/servidor/config/dominios.txt

falla(){ echo "No se pudo: $*" >&2; exit 1; }
dueno(){ stat -c '%U:%G' "$1"; }
reiniciar(){
  [ -n "${AGORA_SIN_REINICIO:-}" ] && return 0
  systemctl restart lsws 2>/dev/null || /usr/local/lsws/bin/lswsctrl restart >/dev/null 2>&1 \
    || echo "Aviso: reinicia el servidor web (systemctl restart lsws)."
}
activo(){ [ -d "$NUEVA/public_html-mobile" ]; }
comprobar(){
  [ "$(id -u)" = 0 ] || falla "hay que correrlo como root."
  [ -f "$ERP/public_html/api/index.php" ] && [ -f "$ERP/servidor/config/config.php" ] || falla "no encuentro el Ágora en $ERP (public_html/ y servidor/config/config.php)."
  [ -d "$NUEVA" ] || falla "no existe la carpeta $NUEVA. Si el sitio está en otra carpeta: AGORA_NUEVA_DIR=/ruta bash $0 activar"
  command -v rsync >/dev/null || falla "falta rsync (apt install rsync, o dnf install rsync)."
}

sincronizar(){
  activo || falla "nueva todavía no está activado. Corre primero: bash $0 activar"
  exec 9>/tmp/agora-nueva.lock; flock -n 9 || exit 0
  local quien antes despues
  quien=$(dueno "$NUEVA/public_html-mobile")
  mkdir -p "$NUEVA/public_html" "$NUEVA/servidor"
  antes=$(sha256sum "$NUEVA/public_html/.htaccess" 2>/dev/null | cut -c1-64 || true)
  # .well-known: lo usa el certificado (SSL) de cada sitio; no se copia ni se borra.
  rsync -a --delete --exclude '/.well-known/' "$ERP/public_html/" "$NUEVA/public_html/"
  rsync -a --delete --exclude '/storage/cache-vivo/' --exclude '*.sqlite' "$ERP/servidor/" "$NUEVA/servidor/"
  chown -R "$quien" "$NUEVA/public_html" "$NUEVA/servidor"
  chmod 640 "$NUEVA/servidor/config/config.php"; [ -f "$NUEVA/servidor/storage/motor-vault.key" ] && chmod 600 "$NUEVA/servidor/storage/motor-vault.key"
  despues=$(sha256sum "$NUEVA/public_html/.htaccess" 2>/dev/null | cut -c1-64 || true)
  [ "$antes" = "$despues" ] || reiniciar
  return 0
}

activar(){
  comprobar
  if activo; then echo "nueva ya estaba activado: copio lo último."; sincronizar; estado; return; fi
  [ -d "$NUEVA/public_html" ] || falla "no existe $NUEVA/public_html."
  local quien usuario f
  quien=$(dueno "$NUEVA/public_html"); usuario=${quien%%:*}
  f="$RESP/respaldo-sitio-nueva-$(date +%F-%H%M).tgz"
  echo "1/5 Respaldo de la carpeta de nueva en $f"
  tar czf "$f" -C "$(dirname "$NUEVA")" "$(basename "$NUEVA")"
  echo "2/5 Pausa el cron de Mobile ($usuario)"
  if command -v crontab >/dev/null && crontab -u "$usuario" -l >/tmp/agora-nueva-cron 2>/dev/null; then
    sed -i 's/^\([^#]\)/#agora-pausado# \1/' /tmp/agora-nueva-cron && crontab -u "$usuario" /tmp/agora-nueva-cron; rm -f /tmp/agora-nueva-cron
  fi
  echo "3/5 Guarda Mobile en public_html-mobile y pone Ágora"
  mv "$NUEVA/public_html" "$NUEVA/public_html-mobile"
  mkdir -p "$NUEVA/public_html" && chown "$quien" "$NUEVA/public_html"
  echo "4/5 Agrega https://$DOM a las direcciones de Ágora"
  touch "$DOMS"; grep -qx "https://$DOM" "$DOMS" || echo "https://$DOM" >>"$DOMS"
  chown "$(dueno "$ERP/servidor/config")" "$DOMS"; chmod 644 "$DOMS"
  sincronizar
  echo "5/5 Copia automática cada minuto ($CRON_F)"
  mkdir -p "$CRON_D"
  printf '# Ágora: mantiene %s igual a este Ágora (bin/nueva.sh). Para quitarlo: nueva.sh deshacer\n* * * * * root /bin/bash %q sincronizar >/dev/null 2>&1\n' "$DOM" "$ERP/servidor/bin/nueva.sh" >"$CRON_F"
  chmod 644 "$CRON_F"
  reiniciar
  echo "Listo. Comprueba: https://$DOM/api/health"
  [ -n "${AGORA_SIN_REINICIO:-}" ] || curl -s -m 10 "https://$DOM/api/health" || true; echo
}

deshacer(){
  [ "$(id -u)" = 0 ] || falla "hay que correrlo como root."
  activo || falla "nueva no está activado (no hay public_html-mobile)."
  local quien usuario
  rm -f "$CRON_F"
  quien=$(dueno "$NUEVA/public_html-mobile"); usuario=${quien%%:*}
  mv "$NUEVA/public_html" "$NUEVA/public_html-agora-$(date +%F-%H%M)"
  mv "$NUEVA/public_html-mobile" "$NUEVA/public_html"
  if command -v crontab >/dev/null && crontab -u "$usuario" -l >/tmp/agora-nueva-cron 2>/dev/null; then
    sed -i 's/^#agora-pausado# //' /tmp/agora-nueva-cron && crontab -u "$usuario" /tmp/agora-nueva-cron; rm -f /tmp/agora-nueva-cron
  fi
  [ -f "$DOMS" ] && sed -i "\\#^https://$DOM\$#d" "$DOMS"
  reiniciar
  echo "Listo: nueva vuelve a ser Mobile, con su cron. La copia de Ágora quedó en public_html-agora-… y servidor/ (no son públicas); puedes borrarlas."
}

estado(){
  if activo; then echo "nueva: abre Ágora (Mobile guardado en $NUEVA/public_html-mobile)"; else echo "nueva: no activado"; fi
  echo "mi:    $(cat "$ERP/public_html/version.json" 2>/dev/null || echo '?')"
  activo && echo "nueva: $(cat "$NUEVA/public_html/version.json" 2>/dev/null || echo '?')"
  [ -f "$CRON_F" ] && echo "copia automática: sí ($CRON_F)" || echo "copia automática: no"
  return 0
}

case "${1:-}" in
  activar) activar ;;
  sincronizar) comprobar; sincronizar ;;
  deshacer) deshacer ;;
  estado) estado ;;
  *) echo "Uso: bash $0 activar | estado | sincronizar | deshacer"; exit 1 ;;
esac
