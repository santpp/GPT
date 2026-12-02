# Agora Mobile

Ágora 1.x. **Soporte terminado el 2 de diciembre de 2026**; la última versión es la 1.10.39. Desde entonces nueva.agoradigital.app abre el ERP (Agora New App) y Mobile ya no recibe cambios. Para volver a Mobile en nueva: `bash /home/mi.agoradigital.app/servidor/bin/nueva.sh deshacer`.

| Archivo | Qué es |
|---|---|
| `agora-update-1.10.29.zip` | Último paquete de actualización (CyberPanel, sin migraciones). |
| `agora-update-1.10.29.zip.sha256` | Huella para comprobar el paquete. |
| `manual-vendedores.pdf` | Manual de vendedores; se sube aparte a `public_html/assets/manual-vendedores.pdf`. |

El código fuente de Agora Mobile sigue en la raíz del repositorio (`src/`, `public/`, `database/`, `tests/`, `tools/`, `deploy/`). Las versiones nuevas se dejan en esta carpeta. Las anteriores siguen en `releases/`.

Guía de diseño: `docs/DESIGN.md`. Estado y decisiones: `docs/roadmap.md`.
