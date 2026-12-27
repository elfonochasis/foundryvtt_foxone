# Diseño de la interfaz de Fox One

**Objeto:** la página de sistemas de una pantalla multifunción de cabina, encendida de noche: fósforo verde sobre cristal negro.
**Receta:** Terminal. Recurso prestado: el esquema de sistemas de un avión real, con la silueta en el centro y cada Atributo unido a la parte de la que depende.

| Variable | Color | Función |
|---|---|---|
| `--t-fondo` / `--t-celda` | `#040b05` / `#071308` | Cristal y celdas pulsables |
| `--t-linea` | `#24602c` | Líneas de la rejilla |
| `--t-tenue` | `#64ad6a` | Etiquetas y texto secundario |
| `--t-texto` | `#98dd9b` | Texto |
| `--t-vivo` | `#b9ffb4` | Cifras y texto pulsable |
| `--t-lleno` | `#86f28a` | Vídeo inverso: activo, elegido o listo |
| `--t-alarma` | `#ff7a3d` | Solo daño, recurso agotado, radar apagado, exceso de Carga y derribo |

- **Fuente:** B612 Mono, creada para pantallas de cabina. Cifras de lectura 32 px, Atributos 25 px, texto 14 px, mínimo 12 px.
- **Borde:** celdas rectas y pegadas; cada línea se dibuja una vez. Sin tarjetas ni esquinas redondeadas.
- **Corchetes de esquina:** los que enmarcan los números de página del manual. Solo en la tirada, la probabilidad, la Ronda y las barras sobre el mapa.
- **Luz:** resplandor solo en el nombre. Líneas de barrido casi invisibles, sin parpadeo.
- **Datos:** recursos en segmentos, unidades de arma en barras verticales, opciones en vídeo inverso. Un sistema dañado se rellena, y uno inutilizado lleva un aspa y su texto.
- **Orden:** lecturas, Atributos y sistemas, blancos, navegación, armas, cabina, capacidades y notas.
- **Arte:** la foto del caza, invertida y teñida por CSS; la silueta es la de su ficha (`assets/fichas`).
- **Excepción de color:** las plantillas de giro conservan los colores del reglamento.
- **Iconos:** game-icons.net, solo donde distinguen algo (insignias y Data Link).
- **Prohibido:** un tercer color, otra fuente, la carcasa del monitor, texto técnico inventado.
- **Descartado:** ámbar, que se confunde con la alarma; los 6 daños como lista aparte, que repetía los Atributos.

## De dónde sale cada ventana

| Ventana | Referencia del manual |
|---|---|
| ANJ | Perfiles de las tablas 12 a 33: Móvil, Operativo, CO, Estructura, Contramedidas, Armamento y Recompensa al pie |
| Escuadrón | Hoja de Escuadrón: Base, Hangar, Miembros, Instalaciones por Clase e Historial de Combate |
| Panel de Misión | Orden de Misión (Fecha, Condición, Dificultad, Área, Objetivo, Reglas) y Secuencia de Juego (1 Movimiento, 2 Cabina) |
| Chat | Una lectura por tarjeta. Éxito en vídeo inverso; Daño Catastrófico en alarma; el fallo solo cambia el texto |
| Barras del mapa | Mismas teclas que la Hoja de Caza |
| Diarios | Tablas del manual en pantalla |

Las fichas y marcadores conservan sus colores azul y rojo, y las fotos de avión se tiñen con `--t-tinte`.

Todo el CSS está en `styles/foxone.css`.
