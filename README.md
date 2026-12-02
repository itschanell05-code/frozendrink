# Granizado de FrozenDrink — lobby 0.4

Pantalla de inicio; no incluye salas ni partidas reales.

## GitHub y Render
Sube el contenido de este ZIP a la raíz del repositorio existente. Web Service Node: Build `npm install`, Start `npm start`. El postinstall intenta descargar el GIF desde Tenor a `public/assets/lobby.gif`. Si falta el archivo local, el navegador prueba la URL de Tenor, y si falla muestra el PNG original, sin ilustración provisional. El archivo enviado originalmente es un PNG de un solo fotograma. Para garantizar la animación desde el primer acceso y eliminar dependencia de Tenor, guarda un GIF animado auténtico en `public/assets/lobby.gif` antes de subirlo. Verifica los permisos de los recursos multimedia antes de publicar.

## Inicio y música
El lobby comienza difuminado con el botón Iniciar. Al pulsarlo se inicia el MP3 local en bucle, usando el gesto del usuario para permitir reproducción con sonido. El fondo se revela cuando el recurso visual está listo; si las fuentes animadas fallan, se revela el PNG original. El control de volumen se conserva. La música se pausa al ocultar la pestaña y se reanuda al regresar, si el navegador lo permite.

## Local
Node >=20. `npm install` y `npm start`. Abrir http://localhost:3000.
