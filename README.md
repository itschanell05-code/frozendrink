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

## V0.7 — Cocina interactiva
- Reserva una comanda, camina al dispensador, elige tamaño, sirve en la máquina del sabor, elige bebida, agrega toppings y entrega el vaso en cocina. El servidor valida la cercanía, receta y propiedad del pedido; los vasos incorrectos se desechan en la papelera.
- Círculo verde: próxima estación recomendada. Círculo amarillo: estación cercana. E/F interactuar, 1–8 seleccionar, Q desechar junto a papelera. También se pueden pulsar opciones del HUD.
- Las máquinas almacenan seis porciones y se recargan en la propia estación. Servir dos veces desborda el vaso; salir del alcance interrumpe la preparación. Los bots de cocina reservan y completan pedidos con un tiempo simulado.
- Se ajustó el balance inicial a pedidos cada 13/9 segundos con una/dos cocineras y metas de 6/10 entregas. Una ronda de tres minutos. Cajera y mesera conservan sus acciones anteriores.
- Sigue pendiente probar la escena en WebGL real, física avanzada, clientela autónoma y ocho pistas musicales. Música provisional al 50%.

## V0.8 — Rondas y servicio
- La anfitriona elige la ronda inicial y la cantidad consecutiva (máximo hasta la ronda 8). Cada ronda dura 180 s más cinemática de 15 s; descanso automático de 8 s. Resultados acumulados al final.
- Audio: se detiene la pista del lobby y se reproduce /assets/rounds/round-01.mp3 a round-08.mp3 según la ronda, al 50%, en bucle. Si falta el archivo, continúa en silencio. Los ocho binarios no se incluyen todavía; deben subirse a public/assets/rounds/ con esos nombres.
- Clientes 3D estilizados con rutas predeterminadas, cola y cuatro mesas; caja con pagos ficticios en efectivo/tarjeta, validación de cambio, recogida de vasos, entrega a la mesa correcta y limpieza. Proximidad y estados validados en servidor. Bots temporizados, sin navegación avanzada.
- Mantiene cocina, cinemática, movimiento y salas. Pendiente validación visual WebGL, reproducción con los MP3 reales y balance de partidas.

## V0.8.1 — Audio real
Los ocho MP3 originales subidos a la raíz se conectan mediante rutas de audio permitidas, con soporte de peticiones Range. La pista del lobby se sustituye por la pista de la ronda elegida, al 50%. El catálogo de rutas está en public/rounds.json.

## V0.9 — Frozen Social Club y eventos
- Marketing en el estudio: TikTok de 8 flechas, directo de 12, comentarios, promociones de 10% sobre pedidos nuevos durante 25 segundos, fotografías de granizados listos. Puntuación y viralidad validadas por servidor; ventanas de tiempo de los desafíos independientes del BPM real de los MP3.
- Ocho ambientaciones, paciencia y recetas diferenciadas, oleadas, averías reparables, bonus y viralidad. Partículas y confeti, animación procedural de baile, efectos sonoros sintetizados originales con interruptor SFX. Los ocho MP3 siguen al 50%.
- Bots con A* sobre rejilla de colisiones, uso de estaciones de cocina y servicio. Marketing bot simula resultados; no juega cada flecha. Clientes mantienen trayectorias predeterminadas. No hay comunicación con TikTok real.
- Pruebas: npm test. La lógica fue comprobada con simulación; queda pendiente validar rendimiento, latencia, animaciones y audio en navegador real.

## V0.10 — Frozen Business Club
- Fondo ficticio compartido de $80.000 al iniciar cada jornada. Se liquidan ventas entregadas, propinas, costes de preparación/desperdicio y bonus de $30.000 por meta. Los pedidos cobrados no entregados se reembolsan y no cuentan como ventas. Sin deuda.
- Tienda entre rondas: 40 segundos o continuar antes por decisión de la anfitriona. Compras únicas, validadas en servidor; se conservan hasta finalizar la jornada y se aplican desde la siguiente ronda. Seis mejoras con efectos funcionales y detalles visuales. Mesas premium mejoran comodidad/propinas, no aumentan el número de mesas físicas.
- Se mantienen las ocho canciones al 50%, las salas y los eventos. No hay pagos reales ni persistencia entre jornadas o reinicios del servidor. Balance provisional, sujeto a pruebas de juego.

## V0.11 — Voz y expresiones
- Chat de voz WebRTC de hasta cinco participantes humanos por sala. Opt-in, escucha sin micrófono, mantener V para hablar (o pulsación táctil), modo abierto opcional, silencio de escucha y volumen independiente. El servidor intercambia únicamente señalización temporal; no recibe ni graba audio. WebRTC protege el transporte con DTLS-SRTP. En modo solitario no aparece el chat. La conexión se conserva entre rondas y se cierra al salir.
- HTTPS y permiso del navegador necesarios. STUN predeterminado; redes restrictivas pueden requerir TURN. Configuración opcional en Render: VOICE_TURN_URLS (URLs turn/turns separadas por comas), VOICE_TURN_USERNAME, VOICE_TURN_CREDENTIAL. Usar credenciales TURN de alcance limitado; se entregan a miembros autenticados de la sala. No incluir secretos en GitHub. Sin TURN configurado no se garantiza conectividad en todas las redes.
- Gestos sincronizados R (baile), T (saludo), G (celebración), ciclos de marcha con IK de dos segmentos, animaciones de trabajo y labios reactivos al nivel de voz local/remoto. No es captura de movimiento ni sincronía fonética.
- Validar WebRTC con dos dispositivos reales en Render, permisos, redes diferentes y rendimiento visual. Las pruebas de servidor no equivalen a comprobar voz entre navegadores.

## V1.0 RC1 — Rendimiento y red
- WebSocket persistente autenticado, posiciones a 20 Hz (objetivo), estado completo a 5 Hz durante la partida, respaldo HTTP, control de congestión y reconexión. Secuencia de movimiento y revisión de estado descartan mensajes obsoletos. El servidor sigue validando colisiones y acciones.
- Predicción local y reconciliación gradual con historial reciente; interpolación remota con buffer adaptativo de 100–260 ms y extrapolación máxima de 120 ms. Tras 1,2 s sin estado nuevo se frena el movimiento local; no se inventan compras, recetas ni entregas. Las correcciones grandes pueden requerir reposicionamiento.
- Calidad gráfica automática en tres niveles, resolución adaptativa, menos sombras, mallas simplificadas en partida (visor conserva detalle), matrices estáticas, escena reutilizada entre rondas, configuraciones cargadas en paralelo y panel FPS/RTT. La velocidad efectiva depende del equipo, red y servidor.
- Referencias técnicas: https://www.gabrielgambetta.com/client-side-prediction-server-reconciliation.html ; https://www.gabrielgambetta.com/entity-interpolation.html ; https://gafferongames.com/post/snapshot_interpolation/ ; https://threejs.org/docs/pages/WebGLRenderer
- Candidata a lanzamiento: validar en Render con varias jugadoras y redes reales; no hay garantía de 60 FPS ni eliminación total del lag. npm test para pruebas de lógica y transporte.

## V1.0.1 — Clarity & Camera
- En modo solitario se completan cinco puestos: una persona y cuatro bots, con dos cocineras. Los bots conservan navegación y acciones físicas. Se usa la dificultad correspondiente a dos cocineras.
- Resolución de render nunca inferior a la resolución CSS de la ventana; calidad adaptativa controla sombras y supersampling. Texturas de carteles de 1536 px y menor saturación de las luces. No implica FPS garantizados en todos los equipos.
- HUD de esquina: una comanda (la activa si existe), resumen de entregas/puntos/perdidos; TAB o el encabezado despliegan todas las comandas y datos de caja/economía. El panel de cocina aparece según contexto. La tienda entre rondas se mantiene.
- C o botón de cámara alterna vista aérea y primera persona, con movimiento relativo a la mirada, ratón (clic en escenario, ESC libera), arrastre táctil y vaso visible en primer plano. La cámara no cambia colisiones ni autoridad de servidor. Pendiente validación visual y FPS en Render.

## V1.1 — Neon Expansion
- Local ampliado de 20 × 16 a 28 × 20 unidades, con 10 mesas funcionales y señalizadas, neón rosa y azul, recorridos de clientela y rutas de bots actualizadas. Se conservan las estaciones de cocina originales para evitar desalinear las interacciones; la ampliación se concentra en comedor y circulación. Caja detrás del mostrador, HUD de cobro más grande con degradado.
- Hasta siete puestos: 2 cocina, 2 meseras, 2 Marketing y 1 caja. Se permiten personajes repetidos. La anfitriona puede añadir, editar y quitar bots, eliminar todos y habilitar o deshabilitar el relleno automático. Quitar bots desactiva el relleno automático; en modo manual se requieren cocina, servicio y caja. Por defecto se completan siete puestos, también en solitario. Los bots seleccionados permanecen al volver a la sala.
- Recetas con 3 tamaños, 8 sabores, 9 bebidas (incluida Sin alcohol), 0 a 3 toppings; sin modificadores nuevos. Clientes con perfiles y pagos variados, instrucciones contextuales, avisos de progreso. Marketing tiene desafíos y cooldowns por jugadora, con métricas y promociones compartidas.
- Se preservan música, economía, primera persona, voz y transporte realtime. Las 26 pruebas de lógica se ejecutaron en un entorno simulado; pendiente validación WebGL, FPS y red real con siete participantes. El balance inicial se conserva para dos cocineras (meta 10, intervalo base 9 s), pendiente ajuste según pruebas.

## V1.1.1 — Frozen Guide
- Ayuda contextual opcional por rol: una tarea a la vez, instrucciones en español, teclas, círculo de destino, distancia, flecha relativa a cámara si el destino no está visible y resaltado de botones de la interfaz. La flecha indica dirección, no un recorrido de navegación. No pausa ni modifica el juego; se oculta durante la cinemática y descansos.
- Interruptor individual en ajustes de la sala y barra de partida; H alterna la ayuda durante la partida. Preferencia local persistente en el navegador. Ocultar elimina las ayudas contextuales, no los controles de trabajo ni las señales permanentes del establecimiento.
- Sala adaptada a altura de ventana con tres columnas y botones de lista/jugar fijos abajo. En pantallas estrechas o bajas, pestañas Equipo, Personaje y Ajustes y desplazamiento interno cuando el contenido no cabe. Se conservan bots, selección de rol/personaje, rondas y voz.
- Cuatro pruebas nuevas de la lógica de guía (cocina, mesera, caja y marketing) pasaron en entorno simulado. Sintaxis comprobada en los archivos JavaScript modificados. Pendiente comprobar distribución y overlays con WebGL en navegadores reales; no se han vuelto a ejecutar las pruebas de integración de red.

## V1.1.2 — Dificultades
- Selector de dificultad en Ajustes del lobby, exclusivo de anfitriona y sincronizado para todas las jugadoras. Se aplica a todas las rondas seleccionadas, sin cambios durante la jornada. Antiguo (medio) conserva el balance anterior por defecto.
- Egresado: intervalo de pedidos ×1,55, paciencia ×1,60, meta ×0,60, eventos más espaciados, máximo un topping, sin averías. Empleado: intervalo ×1,25, paciencia ×1,25, meta ×0,80, máximo dos toppings. Antiguo: valores originales. Fundador: intervalo ×0,78, paciencia ×0,80, meta ×1,30, eventos más frecuentes. Los niveles ajustan los límites de demanda adicional y averías de los eventos sin cambiar música, rondas ni recetas base.
- Se conserva la dificultad al regresar al lobby y los bots permanecen listos. Los 28 tests de lógica de salas pasaron en entorno simulado, incluidas las dos pruebas nuevas. Pendiente validación visual y balance de dificultad en partidas reales en Render.

## V1.1.3 — Order Flow & Navigation
- Las comandas cobradas se asignan automáticamente en orden de llegada a cocineras libres, humanas o bots, equilibrando el último turno de asignación. Cada cocinera mantiene como máximo una receta activa. Las comandas impagadas no se asignan. Se conserva la validación de ingredientes y entrega del servidor.
- Muro fijo de 24 × 4,5 unidades con textura de 4096 × 768 y hasta 20 comandas activas, estados, ingredientes, responsable, mesa y tiempo. Se elimina la lista desplegable con TAB; la esquina derecha solo conserva métricas. Ficha personal de receta en cocina.
- Paneles de cocina solo en la estación requerida: espera de 180 ms al detenerse, margen de proximidad para evitar parpadeos y validación del objetivo de cada clic. Menús de ingredientes más grandes y resaltado del ingrediente solicitado (ocultable con las instrucciones).
- Guía con flechas de suelo animadas usando la misma rejilla y colisiones del mapa que los bots. Se recalcula al cambiar de destino o desplazarse; se oculta al llegar, al desactivar instrucciones (H) y fuera de la ronda. No obliga al jugador a seguir la ruta.
- 30 pruebas de lógica de salas y 4 de guía aprobadas en entorno simulado; comprobación de sintaxis de módulos modificados. Pendiente prueba visual WebGL, ergonomía y rendimiento en Render. No se ha ejecutado la integración WebSocket real.

## V1.1.4 — Personal Task & Performance
- Tarjeta personal a la derecha con estilo tridimensional CSS (sin un segundo renderizador WebGL), minimizable. Mesera: estado, número de comanda, mesa, receta, plazo y controles de recogida/entrega/limpieza existentes. Antes de recoger, el pedido es compartido y figura como disponible, no reservado. Después de recoger, se refleja la propiedad real del servidor. Cocina: receta y progreso; se elimina la ficha duplicada izquierda. Caja y Marketing: resumen compacto, conservando los controles originales. La tarjeta se oculta en cinemática, descanso y fin; H sigue controlando únicamente las instrucciones opcionales.
- Calidad Auto comienza equilibrada, baja sombras con presión gráfica y conserva resolución mínima CSS 1x. Muro mantiene 4096 px, actualiza los segundos cada dos segundos y cambia estados al siguiente ciclo de 250 ms cuando visible; fuera de cámara difiere actualizaciones. Menos sombras en detalles pequeños, animaciones lejanas/fuera de cámara a menor frecuencia, caché de manos, etiquetas y guía a ~30 Hz, HUD de puntuación solo cambia con sus valores. No se modifica transporte, servidor, colisiones ni lógica de economía/recetas.
- Cuatro pruebas nuevas de lógica de tarjeta aprobadas en entorno simulado y sintaxis de módulos modificados validada. No se ejecutó la suite completa ni se midieron FPS en un navegador real. Pendiente comprobación de disposición, rendimiento y controles en Render.

## V1.1.5 — Frozen Admin
- Terminal administrativo señalizado en 3D detrás de caja: M o botón de Administración, disponible por proximidad solo para cajera, con cinco secciones (Pagos, Inventario, Mesas, Comandas y Solicitudes). No añade otro renderizador. Se cierra al salir de la estación.
- Reservas de vasos, mezcla, bebidas y toppings se consumen al preparar. Reposición con presupuesto operativo, gastos de logística incluidos en la liquidación; reposición de emergencia al doble del costo para evitar bloquear cocina. Los costos anteriores por receta se conservan. Se reinicia el inventario al comienzo de cada ronda.
- Casos de pago ficticios: tarjeta rechazada, QR pendiente, billete inválido y pago dividido, con verificación mediante opciones. El contador automático sigue calculando cambio, pero no omite la verificación. Egresado no tiene incidencias; Empleado cada siete pedidos, Antiguo cada cinco, Fundador cada cuatro. No integra servicios de pago reales.
- Selección de mesa libre, prioridad de limpieza y prioridad de comandas aún no asignadas. Atención de clientes próximos a vencer: +10 s una sola vez, costo $500. Propinas y devoluciones automáticas existentes, visibles en finanzas; no se añade devolución manual. Los bots de caja verifican pagos y reponen reservas cuando es posible.
- Solicitudes de cocina, mesera y Marketing. Campaña de $2.500 aumenta las vistas 25% durante 25 s; permisos y gastos validados en el servidor. Las demás jugadoras mantienen sus controles y tareas.
- 42 pruebas de lógica (30 salas, 4 tutorial, 4 tarjetas personales, 4 administración) aprobadas en entorno simulado. Sintaxis comprobada. No se ha ejecutado integración WebSocket real ni prueba visual WebGL; pendiente ajuste de balance y rendimiento en Render.
