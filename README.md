# Granizado de FrozenDrink — lobby 0.3

Pantalla de inicio. No incluye todavía salas o partidas reales.

## GitHub y Render
Subir el contenido del ZIP a la raíz del repositorio existente. Render Web Service Node: Build `npm install`, Start `npm start`. El postinstall intenta descargar el GIF auténtico desde Tenor a public/assets/lobby.gif. Si no se puede descargar, el navegador intenta cargar la URL directa y, en último caso, muestra el PNG original con movimiento CSS. Para garantizar independencia de Tenor, descargar el GIF real desde https://tenor.com/view/ay-eso-si-jamas-gif-20521242 y guardarlo como public/assets/lobby.gif (no una captura PNG renombrada). Verificar permisos de uso de multimedia antes de publicar.

## Música
El MP3 original se reproduce en bucle. Se intenta iniciar al cargar la página, sin botón ni aviso de activación. Chrome, Edge y otros navegadores pueden bloquear autoplay con sonido; en ese caso se vuelve a intentar con la primera interacción válida. El volumen sigue siendo ajustable. La música se pausa al ocultar la pestaña y se reanuda al regresar, si el navegador lo permite.

## Local
Node >=20. `npm install` y `npm start`. Abrir http://localhost:3000.
