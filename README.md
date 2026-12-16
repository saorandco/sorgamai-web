# sorgamai-web

Web pública de **sorgamai.com** (SORGAM AI). Es una web estática servida con nginx y desplegada en Easypanel (proyecto `agentesia`, servicio `web-nueva`) desde este repositorio.

## Estructura

- `html/`: todo lo que se publica (portada, `/privacidad`, `/terminos`, vídeos, imágenes y scripts).
- `nginx.conf`: configuración de nginx. Sirve `/privacidad` y `/terminos` sin `.html`, desactiva la caché del HTML e inserta `sorgam-tracking.js` en cada página.
- `Dockerfile`: imagen `nginx:1.31-alpine` con la configuración y los archivos.

## Cómo publicar un cambio

1. Edita los archivos de `html/` y haz commit en `main`.
2. En Easypanel → `web-nueva` → **Implementar**.

No edites archivos dentro del contenedor: lo que no esté en este repositorio se pierde en el siguiente despliegue.

## Notas

- `html/index.html` no lleva la etiqueta de `sorgam-tracking.js`; la añade nginx.
- Los formularios envían a n8n (`agentesia-lead`), que registra el contacto en la API de SORGAM. Ningún token va en este repositorio.
