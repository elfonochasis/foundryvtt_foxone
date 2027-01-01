[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/B0B83H7BQ)

# Fox One: Air Combat Wargame para Foundry VTT

> **No oficial.** Sistema hecho por un aficionado, sin relación con la editorial. *Fox One: Air Combat Wargame* y sus textos pertenecen a sus autores y editoriales; para jugar necesitas los manuales originales. El sistema lo recuerda al iniciar un mundo.

[![Última versión](https://img.shields.io/github/v/release/elfonochasis/foundryvtt_foxone?label=versi%C3%B3n)](https://github.com/elfonochasis/foundryvtt_foxone/releases/latest)
![Foundry v13–v14](https://img.shields.io/badge/Foundry-v13%20%E2%80%93%20v14-orange)
[![Descargas](https://img.shields.io/github/downloads/elfonochasis/foundryvtt_foxone/total?label=descargas)](https://github.com/elfonochasis/foundryvtt_foxone/releases)

Sistema no oficial para jugar a **Fox One: Air Combat Wargame** (Last Bullet Games) en Foundry VTT 14, compatible con la 13. Cubre PvE, PvP (Alpha 1.2) y Campaña.

## Capturas

<p align="center"><img src="docs/capturas/caza.webp" alt="Hoja del caza con el abanico de maniobras y su probabilidad" width="720"></p>
<p align="center"><img src="docs/capturas/activo.webp" alt="Activo No Jugador (PvE)" width="360"> <img src="docs/capturas/arma.webp" alt="Ficha de arma" width="360"></p>
<p align="center"><img src="docs/capturas/escuadron-y-piloto.webp" alt="Escuadrón y piloto" width="720"></p>

## Instalación

Foundry → Sistemas de juego → Instalar sistema → URL del manifiesto:

```
https://github.com/elfonochasis/foundryvtt_foxone/releases/latest/download/system.json
```

Cada commit en `main` publica una release.

La [wiki](https://github.com/elfonochasis/foundryvtt_foxone/wiki) explica cómo se usa el sistema en Foundry: la hoja, las tiradas, las herramientas del director y los ajustes.

## Empezar una partida

1. Importa un Área de Operaciones del compendio y arrastra cazas de «Alas de Acero», o abre el **Panel de Misión** (Mayús+M) y genera una Batalla Libre o despliega una Misión Oficial.
2. Pulsa «Empezar combate». El panel lleva Ronda, fase, activaciones y misiles en rumbo.
3. **Fase de Movimiento.** Selecciona tu caza: aparece la barra de vuelo y, sobre el mapa, el abanico con todas las plantillas de esa VN y su porcentaje de éxito. Pasa el ratón por una para ver el Cono de Ataque resultante y qué ocurre si fallas; haz clic para elegirla y otra vez para volar. En PvP no se dibuja nada hasta declarar la maniobra, por reglamento. También puedes abrirla con Mayús+V, desde el menú contextual de la ficha o con «Volar sobre el mapa», y desactivar la apertura automática en los ajustes. Desde la Hoja de Caza, «Ejecutar maniobra» hace el chequeo y mueve la ficha.
4. **Fase de Cabina.** Cuando te toca, el sistema selecciona tu caza y abre la barra de cabina. El Cono de Ataque y los enemigos aparecen marcados en el mapa: verde si puedes disparar, ámbar si puedes fijarlo en el radar y gris si no puedes hacer nada. Elige un blanco (en la barra o con un clic en el mapa) y pulsa un arma: verás su porcentaje, o el motivo por el que no puede disparar. El pie de la barra indica siempre el siguiente paso. Debajo están las demás acciones de 1 PA (Búsqueda, radar, Data Link, órdenes de radio y Eyección) y los talentos. La Búsqueda calcula sola cuántas Rondas faltan para los Refuerzos de la Misión; si aciertas, uno entrará por el punto localizado y quedará fijado en tu radar. El porcentaje no incluye las Contramedidas, que decide el rival después.

Mayús+C muestra el Cono de Ataque de la ficha seleccionada. Las armas se pueden arrastrar a la barra de macros.

Con jugadores conectados hace falta un Director activo: aplica los cambios sobre fichas ajenas (daño, misiles). Las decisiones del rival (Contramedidas, talentos) se piden por consulta entre usuarios, así que los jugadores necesitan el permiso de Foundry para consultar a otros usuarios.

## Qué se ve en el mapa

- **Misiles en vuelo:** una línea roja une cada misil con su blanco. En PvE, el abanico marca en rojo las plantillas en las que un misil puede alcanzarte; las demás lo esquivan.
- **Radar:** al pasar el ratón por una ficha, en verde a quién tiene fijado y en ámbar quién la tiene fijada a ella. La barra también avisa.
- **Contramedidas:** el diálogo muestra la probabilidad de que te alcancen según cuántas uses. Es la media de la tirada, no una garantía.
- **Resultados:** aparecen sobre la ficha además de en el chat. Los efectos y los textos se apagan en los ajustes («Efectos de combate»).

## Enemigos automáticos y bots

**PvE.** En el Panel de Misión, el selector «ANJ» decide cómo se activan los Activos No Jugadores: «A mano» (con el botón «Activar ANJ», como hasta ahora), «Solo movimiento» o «Movimiento y cabina». En los modos automáticos se sigue la secuencia del Reglamento (p. 44): cuando un jugador termina su activación actúa el ANJ enemigo más cercano y, si lo hay, un ANJ aliado. Cuando ya no quedan jugadores por activar, actúan los demás.

**PvP.** «Añadir bots» despliega un Escuadrón de 4 cazas que cumple la Modalidad elegida, al azar o a tu gusto, en la zona que marca el Escenario. También puedes convertir cualquier caza en bot, o devolverle el control a un jugador, con el botón «Bot» de su Hoja. Los bots actúan en el turno de su bando según la Iniciativa y la Desventaja Numérica, y responden a los ataques simultáneos.

Los Manuales no incluyen una inteligencia artificial para PvP, así que los bots usan un criterio propio con las reglas del juego. Al mover valoran cada combinación de VN, Alt, plantilla y media vuelta (S Partida, Immelmann): qué disparo les deja, a qué disparos les expone, los misiles que les persiguen, el riesgo de fallar, las colisiones y el borde de la mesa. En Cabina eligen el disparo con más Daño esperado y fijan antes el blanco si mejora el Cañón. A efectos de reglas son Activos Jugadores: gastan Fuel, armas y Contramedidas y causan Daño Crítico. No usan PODs, Tijeras, Lazo Vertical ni Capacidades de un solo uso. Si un bando mezcla personas y bots, los bots se activan antes. Los ANJ de PvE siguen los Patrones de Comportamiento del Reglamento (cap. 2).

El automatismo trabaja en el equipo del Director, que debe tener abierta la escena del combate. Pausar la partida lo detiene. Cuando todos han actuado, la Fase avanza sola; se detiene en la última Ronda o si un bando se queda sin unidades. Se desactiva en los ajustes («Avance automático de Fase»). En la Fase de Cabina el turno pasa al rival cuando gastas todos los PA o pulsas «Terminar activación».

## Escala

Una casilla de la escena equivale a la peana de 20 mm. Las plantillas se midieron sobre el PDF oficial de Herramientas de Juego: 4, 6, 8 y 12 pulgadas para VN 1, 2, 3 y Misil. El morro de la ficha mira hacia arriba con rotación 0.

**Misiones.** Cada Misión Oficial o Batalla Libre crea su propia escena con el mapa de su Área, así que no borra ni mezcla partidas anteriores.

**Tus mapas.** «Importar mapa», en el Panel de Misión, convierte una imagen en una escena a escala. Indica si muestra solo la zona de juego (90 cm), un tapete oficial con su borde (100 cm con 5 de borde) u otra medida. Si la asignas a un Área de Operaciones, las Misiones de esa Área usarán tu imagen.

## Interpretaciones y erratas

El contenido sale del Reglamento y del Manual PvP. Donde el texto deja dudas se ha aplicado esto:

- Los perfiles de arma de cada caza son los impresos en su Hoja, aunque difieran de la Tabla 43: Rafale (AAMM-120 con Alcance L), J-20 (Blazer Mk2 con Guiado A) y F/A-18C (AASM-9 con perfil A/M/3/3).
- Carga: A-10 14 y Su-27 12, según el Reglamento (la Avioteca Táctica muestra 13 y 11).
- El Penalizador «P» de un sistema dañado se suma a los chequeos de ese Atributo y anula su Bonificador Pasivo. Superar el chequeo evita la consecuencia de la Tabla 7, no el Penalizador.
- El Bonificador Pasivo de Maniobra del blanco se suma solo si gasta alguna Contramedida.
- Un misil BVR sale orientado hacia el blanco dentro del Cono de Ataque.
- En PvP, un caza solo se estrella si está en Pérdida o Barrena.
- El Reglamento no da el Peso de los POD EWS y EWD: figuran con 0.
- El C-130 «Killer Whale» usa el perfil del AC-130 (Tabla 23), el único Hércules con estadísticas.
- Las posiciones de despliegue se leyeron sobre los mapas impresos: son aproximadas.
- El manual imprime el mapa girado respecto al tapete oficial en Burning Sky, Earthquake, Pathfinder y Known Rivals (90°) y en Broadsword (180°). La escena usa el tapete sin girar: el despliegue y los bordes de refuerzo se giran para caer sobre el mismo terreno.
- Los tapetes de Sariff Desert, Sea of Andromeda y Prickpoint Facility son los oficiales, reducidos a 2000 px. Painak Plateau y Santa Rosa DC salen de los mapas impresos en el manual: cada uno aparece en dos Misiones con marcas distintas, y las marcas de uno se han tapado con el terreno del otro. Tienen menos detalle.

## Traducir

Todo el texto del sistema está en `lang/es.json`. Para traducirlo, copia ese archivo como `lang/xx.json` (con el código del idioma), traduce los textos sin tocar las claves ni lo que va entre llaves, como `{nombre}`, y añádelo a `languages` en `system.json`. Los pasos y detalles están en la [wiki](https://github.com/elfonochasis/foundryvtt_foxone/wiki/Traducir). Las traducciones son bienvenidas como *pull request*.

## Soporte y otros sistemas

Dentro de Foundry, en **Configurar ajustes → Fox One: Air Combat Wargame → Soporte y otros sistemas** o con los botones de la sección **Soporte y comunidad** de la pestaña de ajustes, tienes:

- **Informar de un error:** abre una [incidencia en GitHub](https://github.com/elfonochasis/foundryvtt_foxone/issues) o un correo a [elfonochasis@gmail.com](mailto:elfonochasis@gmail.com) con el diagnóstico ya rellenado (versiones, módulos activos y últimos errores de la consola). También puedes copiarlo para pegarlo donde quieras.
- **Más sistemas y módulos:** el catálogo del [recopilatorio](https://github.com/elfonochasis/recopilatorio_foundryvtt), con lo que ya usas marcado, aviso cuando hay una versión nueva y el manifiesto de cada uno listo para copiar.
- **Apoyar el proyecto** en [Ko-fi](https://ko-fi.com/elfonochasis): todo esto se hace en ratos libres y es gratis.

## Desarrollo

```
npm install
npm run build   # compila los compendios desde module/contenido.mjs
npm test
```

`tools/assets.py <game-icons>` regenera iconos y fichas.

Las capturas de `docs/capturas` se generan sin Foundry, con las plantillas reales y los datos de los compendios: `npm install --no-save handlebars jsdom playwright` y `node tools/capturas/capturar.mjs` (Chrome o Chromium; ruta en `CHROME` si no se encuentra). Qué se captura está en `tools/capturas/capturas.config.mjs`.

## Créditos

- Fox One: Air Combat Wargame, ilustraciones y mapas © Last Bullet Games. Proyecto de aficionados sin afiliación.
- Ilustraciones de aviones a través de [Avioteca Táctica](https://avioteca-tactica.vercel.app/), con el fondo recortado.
- Iconos de [game-icons.net](https://game-icons.net) (Lorc, Delapouite, DarkZaitzev, Cathelineau, Quoting), CC BY 3.0, recoloreados.
- Tipografías Saira Condensed y Saira Extra Condensed (The Saira Project Authors), SIL OFL 1.1.
