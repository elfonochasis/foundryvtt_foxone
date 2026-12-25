# Fox One: Air Combat Wargame para Foundry VTT

Sistema no oficial para jugar a **Fox One: Air Combat Wargame** (Last Bullet Games) en Foundry VTT 14, compatible con la 13. Cubre PvE, PvP (Alpha 1.2) y Campaña.

## Instalación

Foundry → Sistemas de juego → Instalar sistema → URL del manifiesto:

```
https://github.com/elfonochasis/foundryvtt_foxone/releases/latest/download/system.json
```

Cada commit en `main` publica una release.

## Empezar una partida

1. Importa un Área de Operaciones del compendio y arrastra cazas de «Alas de Acero», o abre el **Panel de Misión** (Mayús+M) y genera una Batalla Libre o despliega una Misión Oficial.
2. Pulsa «Empezar combate». El panel lleva Ronda, fase, activaciones y misiles en rumbo.
3. **Fase de Movimiento.** Selecciona tu caza: aparece la barra de vuelo y, sobre el mapa, el abanico con todas las plantillas de esa VN y su porcentaje de éxito. Pasa el ratón por una para ver el Cono de Ataque resultante y qué ocurre si fallas; haz clic para elegirla y otra vez para volar. En PvP no se dibuja nada hasta declarar la maniobra, por reglamento. También puedes abrirla con Mayús+V, desde el menú contextual de la ficha o con «Volar sobre el mapa», y desactivar la apertura automática en los ajustes. Desde la Hoja de Caza, «Ejecutar maniobra» hace el chequeo y mueve la ficha.
4. **Fase de Cabina.** Marca un blanco con T. La hoja muestra el porcentaje de cada arma o el motivo por el que no puede disparar.

Mayús+C muestra el Cono de Ataque de la ficha seleccionada. Las armas se pueden arrastrar a la barra de macros.

Con jugadores conectados hace falta un Director activo: aplica los cambios sobre fichas ajenas (daño, misiles). Las decisiones del rival (Contramedidas, talentos) se piden por consulta entre usuarios, así que los jugadores necesitan el permiso de Foundry para consultar a otros usuarios.

## Escala

Una casilla de la escena equivale a la peana de 20 mm. Las plantillas se midieron sobre el PDF oficial de Herramientas de Juego: 4, 6, 8 y 12 pulgadas para VN 1, 2, 3 y Misil. El morro de la ficha mira hacia arriba con rotación 0.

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
- Painak Plateau y Santa Rosa DC usan el mapa impreso de su Misión, con sus marcas. Todos los mapas se incluyen a 2000 px; para más calidad sustituye el fondo de la escena por tu copia de los tapetes oficiales (100 x 100 cm con su borde negro).

## Desarrollo

```
npm install
npm run build   # compila los compendios desde module/contenido.mjs
npm test
```

`tools/assets.py <game-icons>` regenera iconos y fichas.

## Créditos

- Fox One: Air Combat Wargame, ilustraciones y mapas © Last Bullet Games. Proyecto de aficionados sin afiliación.
- Ilustraciones de aviones a través de [Avioteca Táctica](https://avioteca-tactica.vercel.app/).
- Iconos de [game-icons.net](https://game-icons.net) (Lorc, Delapouite, DarkZaitzev, Cathelineau, Quoting), CC BY 3.0, recoloreados.
- Tipografías Michroma y Barlow Semi Condensed, SIL OFL 1.1.
