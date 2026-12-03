# FrozenDrink 0.6.0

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

## V0.6 — Establecimiento y cinemática
- Tienda 3D local con ocho dispensadores, mobiliario, caja, estudio de marketing, frigorífico, estanterías y decoración. Escena procedural Three.js, sin descargas de modelos externas.
- Secuencia de apertura de 15 segundos basada en tiempo del servidor; después, ronda de 180 segundos. WASD/flechas, Shift para correr y E para trabajar sobre la primera comanda disponible. Controles táctiles básicos.
- Movimiento validado por servidor, colisiones con mobiliario, posiciones compartidas y suavizado en clientes mediante polling. Animación de marcha de personajes. Bots con movimiento básico.
- Se conserva la mecánica de comandas de V0.5.2; no hay preparación física, IA de clientes ni ocho rondas todavía. Música original provisional al 50% en partida; las ocho canciones no están incluidas en el repositorio.
- Pruebas: npm test. Validar rendimiento, cámara y apariencia del mapa en un navegador WebGL real. No se ha probado el render visual de producción.

## V0.6.1 — Corrección de jugabilidad
- La partida ocupa toda la ventana; HUD de comandas integrado y panel 3D en la estación correspondiente. Botón de pantalla completa opcional.
- Movimiento local predictivo con integrador compartido por servidor y cliente, aceleración y frenado, diagonales normalizadas, colisiones y corrección gradual de posición.
- Animación procedural de marcha y carrera con mezcla gradual de poses, flexión de rodillas, movimiento de brazos y caderas. No es captura de movimiento ni rig profesional.
- Se conservan las comandas por rol y las acciones existentes; aún no se requiere proximidad física a la estación. Pendiente prueba visual WebGL y latencia real en Render.
