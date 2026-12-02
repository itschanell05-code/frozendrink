# FrozenDrink 0.5.1

Lobby y menú con transiciones; salas privadas de 1–5 participantes; selección de personaje y rol, estado lista, bots para roles vacantes; ronda de prueba de comandas sincronizada por el servidor. No incluye aún el mapa 3D jugable ni las mecánicas completas de cocina, cambio, etc.

## Render
- Subir el contenido de este ZIP a la raíz del repositorio existente (reemplazar archivos).
- Build: `npm install`; Start: `npm start`; Health: `/health`; Node >=20.
- El postinstall valida y descarga los GLB rigged (5 modelos Rocketbox; varias fuentes, incluidos los modelos ligeros de CodeLove). Si no hay conexión, el visor muestra una versión estilizada 3D local, articulada y provisional, mientras intenta recuperar el modelo detallado. El estado de la descarga se registra en public/assets/model-status.json durante la instalación. Los modelos detallados no están incluidos como binarios en el repositorio. Los modelos ligeros se eligen como alternativas a los originales. Licencia y fuentes en public/assets/MODEL-LICENSE.txt.
- El GIF original recibido es PNG de un solo fotograma. Si no está el GIF animado local se carga en segundo plano desde Tenor; no bloquea el botón Iniciar. Puedes subir el GIF real a public/assets/lobby.gif.
- El audio MP3 suministrado se reproduce mediante el clic en Iniciar. No espera al GIF.
- Estado de salas en memoria del servidor: no persiste al reiniciar o desplegar; un único proceso/instancia. No hay reconexión persistente. Las salas inactivas caducan tras 30 minutos.
- Una cocinera: pedidos cada 4 s, meta 22; dos cocineras: 2.6 s, meta 34. El anfitrión inicia cuando todas están listas; se cubren roles faltantes con bots. Cinco personas máximo y personajes exclusivos.

## Local
`npm install`, luego `npm start`, abrir http://localhost:3000. `npm test` comprueba lógica del servidor. No abras el HTML como file://.
