# FrozenDrink 0.6

Lobby y menú con transiciones; salas privadas de 1–5 participantes; selección de personaje y rol, estado lista, bots para roles vacantes; ronda de prueba de comandas sincronizada por el servidor. No incluye aún el mapa 3D jugable ni las mecánicas completas de cocina, cambio, etc.

## Render
- Subir el contenido de este ZIP a la raíz del repositorio existente (reemplazar archivos).
- Build: `npm install`; Start: `npm start`; Health: `/health`; Node >=20.
- El visor usa cinco personajes personalizados locales, con mallas procedurales, articulaciones jerárquicas, peinados, vestuario y animación de reposo. No descarga GLB. Son personajes estilizados, no modelos escaneados o con skinning profesional. El postinstall intenta descargar únicamente el GIF.
- El GIF original recibido es PNG de un solo fotograma. Si no está el GIF animado local se carga en segundo plano desde Tenor; no bloquea el botón Iniciar. Puedes subir el GIF real a public/assets/lobby.gif.
- El audio MP3 suministrado se reproduce mediante el clic en Iniciar. No espera al GIF.
- Estado de salas en memoria del servidor: no persiste al reiniciar o desplegar; un único proceso/instancia. No hay reconexión persistente. Las salas inactivas caducan tras 30 minutos.
- Una cocinera: pedidos cada 4 s, meta 22; dos cocineras: 2.6 s, meta 34. El anfitrión inicia cuando todas están listas; se cubren roles faltantes con bots. Cinco personas máximo y personajes exclusivos.

## Local
`npm install`, luego `npm start`, abrir http://localhost:3000. `npm test` comprueba lógica del servidor. No abras el HTML como file://.


## V0.6 – La gran inauguración
- Mapa procedural 3D de 20 × 16 unidades, fachada y puertas animadas, 8 máquinas, caja, nevera, almacén, toppings, 4 mesas, sillas, estudio de marketing y decoración. Materiales, iluminación, geometría redondeada y agrupación de mallas; no depende de modelos externos.
- Introducción sincronizada de 15 segundos y ronda de 180 segundos completos. Cámara de seguimiento, WASD/flechas, Shift y E. Controles táctiles y minimapa.
- Movimiento validado por servidor a 20 Hz, sincronización HTTP de posiciones cada 125 ms, interpolación remota, predicción local y colisiones contra mobiliario. No es Socket.IO ni Rapier. Los clientes y bots tienen movimiento inicial simplificado.
- Las acciones de las comandas existentes siguen disponibles en HUD; E usa la acción rápida del rol cerca de la estación. No hay todavía preparación ingrediente por ingrediente, caja física, ocho rondas completas o voz.
- Banda sonora: catálogo en public/assets/round-soundtrack.json. Colocar los 8 archivos MP3 con los nombres indicados en public/assets/rounds/. El reproductor usa 50% por defecto y bucle, con control individual. La primera ronda utiliza Milky Way si el archivo está disponible; el catálogo para las otras 7 rondas queda preparado. No se incluyen los MP3 en este commit.
- npm test ejecuta pruebas de servidor y movimiento. Se requiere navegador con WebGL2; si falla, el HUD de comandas se mantiene accesible.
