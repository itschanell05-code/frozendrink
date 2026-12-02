# Granizado de FrozenDrink — lobby 0.2

Pantalla inicial arcade rosada, con imagen y música incorporadas en el proyecto. Sin Google Drive ni YouTube. Por ahora el botón Jugar abre un aviso de la siguiente fase; no incluye salas o partidas reales.

## Ejecutar
Node.js 20 o superior. En la raíz: `npm start`. Abrir http://localhost:3000. Sin dependencias externas.

## GitHub y Render
Descomprimir y subir todo el contenido a GitHub, incluida la carpeta public/assets. En Render crear un Web Service de Node: build `npm install`, start `npm start`. Se incluye render.yaml; Render inyecta PORT automáticamente.

## Recursos locales
- `public/assets/lobby.png`: archivo aportado como ay-eso-si-jamas.gif. Sus bytes originales corresponden a PNG estático (512 × 640, un solo fotograma), por lo que se conserva sin recodificar, con extensión PNG correcta. El diseño le aplica un movimiento CSS ligero. Para reproducir la animación original será necesario el GIF real con varios fotogramas.
- `public/assets/musica.mp3`: MP3 proporcionado por el usuario, sin recodificar. Duración aproximada 29 segundos; reproducción en bucle. Los navegadores pueden bloquear la reproducción automática con sonido; usar Activar música. Se pausa al salir del inicio y al ocultar la pestaña. Verificar autorización para publicar el audio y la imagen en un repositorio público.
