# Diseño de la interfaz de Fox One

**Objeto:** el hangar donde eliges avión antes de despegar: el caza iluminado en el centro, su rendimiento a la izquierda y lo que cuelga de los pilones a la derecha.
**Inspiración:** las órdenes de Misión del manual (noche azul, banda roja, rótulos amarillos, marco de acero y naranja), las pantallas de hangar de los videojuegos de combate aéreo y los rótulos inclinados del cine de aviación. No se copia arte, logotipos ni marcas de ninguna obra.

| Variable | Color | Función |
|---|---|---|
| `--noche`, `--chapa`, `--acero` | `#060b16`, `#101c30`, `#15365c` | Fondo, tecla secundaria y tecla destacada |
| `--banda` | rojos `#8d0f12` a `#c91812` | Solo títulos de ventana, retrato del chat y desastre |
| `--rotulo` | `#ffe23a` | Título de sección, opción elegida y disparo posible |
| `--accion` | `#ff6a1a` | La acción principal de cada ventana y los recursos que se gastan |
| `--dano` | `#ff6a4d` | Daño, agotado y avisos |
| `--texto`, `--tenue`, `--blanco` | `#d3e0ec`, `#a4bfd6`, `#ffffff` | Texto, secundario, cifras y nombres |

- **Fuentes:** Saira Extra Condensed (nombres y cifras, 20 a 78 px) y Saira Condensed (texto, 16 px; mínimo 14 px).
- **Borde:** chaflán a 45 grados, como las páginas del manual. Marco en `assets/marco.svg`. La esquina inferior derecha queda recta para el tirador de Foundry.
- **Sesgo:** `skewX(-9deg)` en nombres, teclas y lecturas. El texto que se lee seguido va recto.
- **Luz:** cenital, con el foco detrás del avión y la sombra debajo.
- **Datos:** Atributos en barra sobre 20 con su sistema debajo; recursos en segmentos inclinados que se pulsan. El daño cambia color y texto; un sistema inutilizado raya además su barra.
- **Arte:** los aviones de `assets/aviones`, recortados. Una imagen sin recortar también funciona, dentro de su recuadro.
- **Excepción de color:** las plantillas de giro y las fichas azules y rojas son del reglamento.

| Ventana | Referencia |
|---|---|
| Hoja de Caza | Hangar. Orden de Atributos de la Hoja de Caza impresa |
| ANJ | Perfiles de las tablas 12 a 33 |
| Escuadrón | Hoja de Escuadrón: Base, Hangar, Miembros, Instalaciones por Clase, Historial de Combate |
| Panel de Misión y diarios | Orden de Misión: banda roja, lema en plata, rótulos amarillos, recuadro blanco |
| Chat | Comunicación de escuadrón: quién a la izquierda, tirada grande a la derecha, veredicto en banda |

- **Prohibido:** tarjetas redondeadas iguales, resplandor en el texto, amarillo como adorno, texto técnico inventado.
- **Descartado:** pantalla de fósforo verde (v1.0.11 y 1.0.12); tablero analógico, denso y difícil de adaptar a ventanas pequeñas; expediente en papel, demasiado claro sobre el mapa.

Todo el CSS está en `styles/foxone.css`.
