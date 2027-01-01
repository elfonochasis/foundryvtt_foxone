import { registraDatos, D } from "./i18n.mjs";
/* Contenido del juego, transcrito del Reglamento (cap. 2, 3, 4 y 5) y del Manual PvP Alpha 1.2. Única fuente de los compendios. */

/* Tablas 43, 44 y 45. p = Peso por unidad. tipo: aa (Aire/Aire), at (Aire/Tierra), canon, pod */
export const ARMAS = {
  striker:      { nombre: "AASM-9 Striker", tipo: "aa", g: "IR", a: "C", d: 3, p: 1 },
  stinger:      { nombre: "AASM-9X Stinger", tipo: "aa", g: "IR", a: "C", d: 4, p: 1, avanzada: true },
  blazer:       { nombre: "AAMM-7 Blazer", tipo: "aa", g: "SA", a: "M", d: 3, p: 1.5 },
  blazer2:      { nombre: "AAMM-7D Blazer Mk2", tipo: "aa", g: "SA", a: "M", d: 4, p: 1.5, avanzada: true },
  javelin:      { nombre: "AAMM-120 Javelin", tipo: "aa", g: "A", a: "M", d: 3, p: 1.5 },
  javelin2:     { nombre: "AALM-120D Javelin II", tipo: "aa", g: "A", a: "L", d: 4, p: 1.5, avanzada: true },
  dragon:       { nombre: "AALM-54 Dragon", tipo: "aa", g: "A", a: "L", d: 3, p: 1.5 },
  pegasus:      { nombre: "AGSM-65 Pegasus", tipo: "at", g: "IR", a: "C", d: 2, p: 1 },
  pegasus2:     { nombre: "AGSM-65C Pegasus II", tipo: "at", g: "IR", a: "C", d: 3, p: 1, avanzada: true },
  ocelot:       { nombre: "AGSM-64 Ocelot", tipo: "at", g: "IR", a: "C", d: 4, p: 2 },
  fury:         { nombre: "AGB-12 Fury", tipo: "at", g: "L", a: "P", d: 4, p: 1.5 },
  stormbringer: { nombre: "AGB-24 Stormbringer", tipo: "at", g: "L", a: "P", d: 6, p: 3, avanzada: true },
  kraken:       { nombre: "Cohetes Kraken 67", tipo: "at", g: "V", a: "C", d: 2, p: 0.5 },
  valkyrie:     { nombre: "MM-90 Valkyrie", tipo: "canon", g: "V", a: "VN3", d: 1, p: 2 },
  valkyrieDual: { nombre: "MM-90 Valkyrie Dual", tipo: "canon", g: "V", a: "VN3", d: 2, p: 4 },
  fang:         { nombre: "MM-105 Fang", tipo: "canon", g: "V", a: "VN3", d: 2, p: 3 },
  /* El manual solo imprime el Peso del EWSD (hojas del Rafale y el F-35). */
  ewsd:         { nombre: "POD EWSD Autodefensa", tipo: "pod", pod: "ewsd", g: "-", a: "-", d: 0, p: 1 },
  ews:          { nombre: "POD EWS Saturación", tipo: "pod", pod: "ews", g: "-", a: "-", d: 0, p: 0 },
  ewd:          { nombre: "POD EWD Disrupción", tipo: "pod", pod: "ewd", g: "-", a: "-", d: 0, p: 0 }
};
/* Armas que solo aparecen en los perfiles de ANJ (sección 2.6) */
export const ARMAS_ANJ = {
  canon127: { nombre: "Cañón 12.7 mm", tipo: "canon", g: "V", a: "VN3", d: 1, p: 0 },
  canon30:  { nombre: "Cañón 30 mm", tipo: "canon", g: "V", a: "VN3", d: 2, p: 0 },
  sam:      { nombre: "Misil Tierra/Aire", tipo: "aa", g: "IR", a: "C", d: 2, p: 0 },
  sam2:     { nombre: "Misil Tierra/Aire Mk II", tipo: "aa", g: "IR", a: "C", d: 3, p: 0 },
  meteo:    { nombre: "Bomba AGB-86 Meteo", tipo: "at", g: "L", a: "P", d: 7, p: 0 },
  panther:  { nombre: "AGSM-158 Panther", tipo: "at", g: "IR", a: "C", d: 5, p: 0 }
};
export const MULTIROL = ["striker", "pegasus", "ocelot", "fury"];                       // Tabla 9
export const MULTIROL_LAB = ["ews", "ewd", "ewsd"];                                     // Laboratorio de Guerra Electrónica
export const MULTIROL_AVANZADO = ["stinger", "javelin2", "blazer2", "pegasus2", "stormbringer"]; // Centro de Armamento Avanzado

/* Hojas de Caza. at: [Ve, Ma, Av, Ta, Ra] como [valor, pasivo, P de daño]. r: blindaje, fuel, bengalas, chaff.
   cap: S=sensores V=empuje vectorial X=auxiliares C=supercrucero F=furtivo M=multirol. armas: [clave, unidades, {perfil impreso si difiere}] */
const c = (nombre, clase, rol, precio, vc, at, r, carga, cap, armas, img, extra = {}) => ({ nombre, clase, rol, precio, vc, at, r, carga, cap, armas, img, ...extra });
export const CAZAS = {
  a10:  c("A-10 Thunderbolt", "C", D("fox-one.Datos._.ApoyoCercano", "Apoyo cercano"), 25500, 295, [[9,1,2],[9,1,2],[13,3,5],[8,1,1],[9,1,2]], [3,3,4,4], 14, "SX", [["striker",2],["pegasus",2],["fury",2],["fury",2],["kraken",2],["fang",1,{peso:2}]], "a10-thunderbolt", { vnMax: 2 }),
  av8b: c("AV-8B Harrier II", "C", D("fox-one.Datos._.CazaPolivalente", "Caza polivalente"), 22500, 264, [[11,1,3],[13,2,4],[12,2,3],[14,2,5],[9,0,2]], [2,3,3,3], 9, "VXM", [["striker",2],["striker",2],["kraken",2],["pegasus",2],["valkyrie",1]], "av8b-harrier-ii"),
  f4:   c("F-4 Phantom", "C", D("fox-one.Datos._.CazaPolivalente", "Caza polivalente"), 23000, 244, [[17,3,9],[10,0,3],[13,1,5],[13,2,5],[11,1,3]], [2,4,3,3], 12, "XM", [["blazer",2],["blazer",2],["striker",2],["striker",2],["valkyrie",1]], "f4-phantom"),
  f5:   c("F-5 Tiger II", "C", D("fox-one.Datos._.CazaLigero", "Caza ligero"), 16000, 0, [[13,1,5],[16,2,7],[12,2,4],[13,2,4],[11,0,4]], [1,3,3,3], 8, "M", [["striker",2],["striker",2],["valkyrieDual",1]], "f5-tiger-ii"),
  mig21:c(D("fox-one.Datos._.Mig21Fishbed", "MiG-21 Fishbed"), "C", "Interceptor", 14500, 0, [[17,3,7],[14,2,3],[11,0,4],[15,2,7],[9,0,2]], [1,3,3,2], 6, "M", [["striker",2],["striker",2],["valkyrie",1]], "mig21-fishbed"),
  mig23:c(D("fox-one.Datos._.Mig23Flogger", "MiG-23 Flogger"), "C", "Interceptor", 17000, 0, [[16,3,7],[13,1,6],[12,1,4],[14,1,6],[14,1,3]], [1,4,3,3], 8, "M", [["javelin",2],["striker",2],["striker",1],["valkyrie",1]], "mig23-flogger"),
  mig29:c(D("fox-one.Datos._.Mig29Fulcrum", "MiG-29 Fulcrum"), "C+", "Interceptor", 25500, 250, [[16,2,7],[16,2,8],[13,1,3],[16,2,9],[12,1,3]], [1,4,3,3], 9, "XM", [["javelin",2],["striker",2],["striker",2],["valkyrie",1]], "mig29-fulcrum"),
  su24: c(D("fox-one.Datos._.Su24Fencer", "Su-24 Fencer"), "C", D("fox-one.Datos._.CazaBombardero", "Caza bombardero"), 23000, 0, [[14,2,6],[11,1,3],[12,3,4],[9,0,2],[10,0,3]], [2,4,4,4], 14, "X", [["striker",2],["pegasus",2],["ocelot",2],["ocelot",2],["valkyrie",1]], "su24-fencer"),
  tornado:c("Tornado", "C", D("fox-one.Datos._.CazaPolivalente", "Caza polivalente"), 20000, 0, [[16,3,7],[13,1,8],[12,1,3],[12,1,9],[13,1,3]], [1,3,4,4], 9, "XM", [["javelin",2],["striker",2],["pegasus",2],["valkyrie",1]], "tornado"),
  f18:  c("F/A-18 Hornet", "B", D("fox-one.Datos._.CazaPolivalente", "Caza polivalente"), 43000, 315, [[16,3,8],[16,2,8],[15,2,7],[14,1,6],[15,1,7]], [2,4,4,3], 9, "SXM", [["blazer",2],["striker",2],["pegasus",2],["valkyrie",1]], "fa18-hornet"),
  f18c: c("F/A-18C Hornet", "B+", D("fox-one.Datos._.CazaPolivalente", "Caza polivalente"), 46000, 344, [[16,3,8],[16,2,8],[16,2,8],[14,1,6],[16,2,8]], [2,4,4,4], 11, "SXM", [["striker",2,{g:"A",a:"M",d:3,peso:3}],["pegasus",2],["ocelot",2],["valkyrie",1]], "fa18c-hornet"),
  f14:  c("F-14 Tomcat", "B", D("fox-one.Datos._.SuperioridadAerea", "Superioridad aérea"), 38000, 295, [[16,2,7],[14,1,8],[16,2,8],[14,1,5],[17,3,9]], [1,5,4,4], 10, "XM", [["dragon",2],["blazer",2],["striker",2],["valkyrie",1]], "f14-tomcat"),
  f16:  c("F-16 Fighting Falcon", "B", D("fox-one.Datos._.CazaPolivalente", "Caza polivalente"), 41000, 0, [[16,1,8],[17,2,8],[14,3,5],[16,1,8],[16,2,9]], [1,3,4,4], 10, "SCM", [["javelin",2],["blazer",2],["striker",2],["valkyrie",1]], "f16-fighting-falcon"),
  gripen:c("Gripen", "B+", D("fox-one.Datos._.CazaPolivalente", "Caza polivalente"), 51500, 0, [[16,1,8],[17,2,9],[16,2,8],[15,1,9],[17,3,7]], [2,4,4,3], 10, "SXM", [["javelin",2],["striker",2,{peso:1}],["striker",1],["pegasus",2],["valkyrie",1]], "gripen"),
  j10:  c("J-10 Vigorous Dragon", "B", D("fox-one.Datos._.SuperioridadAerea", "Superioridad aérea"), 41500, 0, [[16,2,8],[18,3,8],[14,2,8],[16,1,8],[16,1,8]], [2,3,4,3], 10, "SVM", [["javelin",2],["javelin",2],["striker",2],["valkyrie",1]], "j10-vigorous-dragon"),
  mig31:c(D("fox-one.Datos._.Mig31Foxhound", "MiG-31 Foxhound"), "B", "Interceptor", 42500, 0, [[19,3,9],[13,1,8],[17,2,7],[17,1,9],[16,2,8]], [2,5,4,4], 11, "SC", [["dragon",2],["dragon",1],["javelin",2],["javelin",1],["valkyrie",1]], "mig31-foxhound"),
  mirage:c(D("fox-one.Datos._.Mirage2000", "Mirage 2000"), "B", D("fox-one.Datos._.CazaPolivalente", "Caza polivalente"), 34000, 0, [[18,3,8],[16,2,7],[15,2,7],[16,1,7],[15,1,6]], [1,3,3,3], 8, "SM", [["javelin",2],["striker",1],["striker",2],["valkyrie",1]], "mirage-2000"),
  su27: c(D("fox-one.Datos._.Su27Flanker", "Su-27 Flanker"), "B", D("fox-one.Datos._.SuperioridadAerea", "Superioridad aérea"), 39500, 335, [[17,2,9],[17,2,9],[15,2,6],[16,1,8],[15,2,6]], [2,5,4,4], 12, "SM", [["javelin",2],["blazer",2],["striker",2,{peso:1}],["striker",1],["valkyrie",1]], "su27-flanker"),
  su34: c(D("fox-one.Datos._.Su34Fullback", "Su-34 Fullback"), "B", D("fox-one.Datos._.CazaBombardero", "Caza bombardero"), 40000, 0, [[16,2,8],[14,2,5],[16,2,9],[10,1,4],[16,2,6]], [3,5,4,4], 14, "X", [["blazer",2],["pegasus",2],["ocelot",2],["fury",2],["valkyrie",1]], "su34-fullback"),
  typhoon:c(D("fox-one.Datos._.EurofighterTyphoon", "Eurofighter Typhoon"), "A+", D("fox-one.Datos._.SuperioridadAerea", "Superioridad aérea"), 113000, 383, [[17,3,8],[19,2,10],[18,2,10],[17,2,8],[19,3,8]], [2,4,4,4], 10, "SCM", [["blazer2",2],["javelin",2],["striker",2],["valkyrie",1]], "eurofighter-typhoon"),
  f15:  c("F-15 Eagle", "A", D("fox-one.Datos._.SuperioridadAerea", "Superioridad aérea"), 88000, 369, [[17,2,9],[16,2,8],[17,2,10],[17,2,10],[18,3,10]], [2,5,4,4], 12, "SXM", [["dragon",2],["javelin",2],["striker",2],["striker",2],["valkyrie",1]], "f15-eagle"),
  f117: c("F-117 Nighthawk", "A", D("fox-one.Datos._.CazaBombardero", "Caza bombardero"), 78500, 0, [[11,1,4],[13,2,5],[17,3,9],[11,2,4],[0,0,8]], [1,4,4,4], 9, "SF", [["ocelot",2],["pegasus",2],["fury",2]], "f117-nighthawk"),
  mig35:c(D("fox-one.Datos._.Mig35FulcrumF", "MiG-35 Fulcrum-F"), "A", D("fox-one.Datos._.CazaPolivalente", "Caza polivalente"), 98000, 395, [[17,2,10],[17,2,10],[16,3,8],[17,2,8],[17,2,8]], [2,5,4,4], 10, "SXCM", [["javelin2",2],["blazer",2],["striker",2],["valkyrie",1]], "mig35-fulcrum-f"),
  rafale:c("Rafale", "A", D("fox-one.Datos._.SuperioridadAerea", "Superioridad aérea"), 85000, 0, [[18,2,10],[17,2,8],[18,3,10],[16,2,10],[17,2,9]], [2,4,3,3], 10, "SCM", [["javelin",2,{a:"L"}],["striker",2],["striker",2],["ewsd",1],["valkyrie",1]], "rafale"),
  su35: c(D("fox-one.Datos._.Su35FlankerE", "Su-35 Flanker-E"), "A+", D("fox-one.Datos._.SuperioridadAerea", "Superioridad aérea"), 111500, 454, [[18,3,10],[19,3,12],[17,2,8],[17,2,10],[16,2,8]], [1,4,5,5], 12, "SVXCM", [["blazer2",2],["dragon",2],["striker",2],["striker",2],["valkyrie",1]], "su35-flanker-e"),
  f22:  c("F-22 Raptor", "S+", D("fox-one.Datos._.SuperioridadAerea", "Superioridad aérea"), 220500, 545, [[18,3,12],[18,3,10],[19,3,12],[18,3,10],[19,3,10]], [1,4,4,3], 10, "SVCFM", [["javelin2",2],["javelin2",2],["stinger",2],["valkyrie",1]], "f22-raptor"),
  f35:  c("F-35 Lightning II", "S", D("fox-one.Datos._.CazaPolivalente", "Caza polivalente"), 173000, 0, [[16,3,9],[15,2,10],[18,3,12],[15,2,9],[18,3,11]], [1,3,4,4], 10, "SFM", [["stinger",2],["javelin",2],["pegasus",2],["ewsd",1],["valkyrie",1]], "f35-lightning-ii"),
  j20:  c("J-20 Mighty Dragon", "S", D("fox-one.Datos._.CazaPolivalente", "Caza polivalente"), 204000, 0, [[18,3,10],[16,3,10],[18,2,8],[16,3,8],[18,3,12]], [2,4,4,3], 10, "SVCFM", [["blazer2",2,{g:"A"}],["dragon",2],["stinger",2],["stinger",2]], "j20-mighty-dragon"),
  su57: c(D("fox-one.Datos._.Su57Felon", "Su-57 Felon"), "S+", D("fox-one.Datos._.SuperioridadAerea", "Superioridad aérea"), 221500, 551, [[18,3,11],[19,4,11],[18,3,10],[18,2,10],[17,3,9]], [1,4,4,3], 12, "SVCFM", [["javelin2",2],["javelin",2],["stinger",2],["stinger",2],["valkyrie",1]], "su57-felon")
};

/* Tablas 12 a 32. movil: [VN, fracciones]; co: [valor, pasivo]; cat: tierra | navio | estructura | helicoptero | dron | pesado | globo */
const n = (nombre, cat, alt, movil, operativo, co, estr, cmb, cmc, armas, recompensa, icono, extra = {}) => ({ nombre, cat, alt, movil, operativo, co, estr, cmb, cmc, armas, recompensa, icono, ...extra });
export const ACTIVOS = {
  aaa:   n("AAA", "tierra", 0, null, true, [11,1], 1, 0, 0, ["canon127"], 2000, "aaa"),
  aaa2:  n("AAA Mk II", "tierra", 0, null, true, [13,2], 2, 0, 0, ["canon30"], 3000, "aaa"),
  sam:   n("SAM", "tierra", 0, null, true, [12,1], 1, 0, 0, ["sam"], 3000, "sam"),
  sam2:  n("SAM Mk II", "tierra", 0, null, true, [15,2], 2, 0, 0, ["sam2"], 5000, "sam"),
  blindado:n(D("fox-one.Datos._.VehiculoBlindado", "Vehículo Blindado"), "tierra", 0, [1,1], true, [10,0], 1, 0, 0, ["canon127"], 2500, "vehiculo"),
  tanqueL:n(D("fox-one.Datos._.TanqueLigero", "Tanque Ligero"), "tierra", 0, [1,1], true, [10,0], 2, 0, 0, ["canon30"], 3000, "tanque"),
  tanqueP:n(D("fox-one.Datos._.TanquePesado", "Tanque Pesado"), "tierra", 0, [1,1], true, [12,1], 3, 0, 0, ["canon127","sam"], 5000, "tanque"),
  ah64:  n("AH-64 Apache", "helicoptero", 2, [1,3], true, [14,1], 2, 1, 1, ["striker","pegasus"], 7000, "helicoptero"),
  mi35:  n(D("fox-one.Datos._.Mi35Hind", "Mi-35 Hind"), "helicoptero", 2, [1,3], true, [17,1], 2, 1, 1, ["striker","ocelot"], 9000, "helicoptero"),
  ch47:  n("CH-47 Chinook", "helicoptero", 2, [1,3], false, [0,0], 3, 2, 2, [], 4000, "transporte"),
  uav:   n("UAV", "dron", 2, [2,3], true, [16,1], 1, 1, 1, ["striker","pegasus"], 9000, "uav"),
  ac130: n(D("fox-one.Datos._.Ac130Hercules", "AC-130 Hércules"), "pesado", 3, [2,3], true, [13,1], 4, 2, 2, ["canon30"], 7000, "hercules", { base: 1.25 }),
  b52:   n("B-52 Stratofortress", "pesado", 3, [2,3], true, [17,8], 5, 2, 2, ["meteo"], 10000, "bombardero", { base: 1.25 }),
  b2:    n("B-2 Spirit", "pesado", 3, [3,3], true, [19,5], 4, 2, 2, ["panther","meteo"], 12000, "b2", { base: 1.25 }),
  lancha:n(D("fox-one.Datos._.LanchaDeAtaque", "Lancha de Ataque"), "navio", 0, [1,1], true, [12,0], 1, 0, 0, ["canon127"], 2000, "lancha"),
  fragata:n("Fragata", "navio", 0, [1,1], true, [13,1], 3, 1, 1, ["canon30","canon127"], 6000, "fragata"),
  destructor:n("Destructor", "navio", 0, [1,1], true, [15,2], 4, 2, 2, ["canon30","sam"], 9000, "destructor", { base: 2 }),
  bunker:n(D("fox-one.Datos._.Bunker", "Búnker"), "estructura", 0, null, false, [0,0], 4, 0, 0, [], 4000, "bunker"),
  radar: n(D("fox-one.Datos._.TorreDeRadar", "Torre de Radar"), "estructura", 0, null, false, [0,0], 2, 0, 0, [], 3000, "radar"),
  instalacion:n(D("fox-one.Datos._.InstalacionMilitar", "Instalación Militar"), "estructura", 0, null, false, [0,0], 3, 0, 0, [], 3000, "instalacion"),
  globo: n(D("fox-one.Datos._.GloboDeRecompensa", "Globo de Recompensa"), "globo", 3, [0,0], false, [0,0], 1, 0, 0, [], 0, "globo"),
  zona:  n(D("fox-one.Datos._.MarcadorDeZona", "Marcador de Zona"), "zona", 2, null, false, [0,0], 1, 0, 0, [], 0, "zona")       // Manual PvP, escenario Dominio Aéreo
};

/* Capítulo 4. m: marco del mapa impreso [x0,y0,x1,y1]; las posiciones se leyeron sobre el mapa y se convierten a fracción de mesa.
   u: [tipo, x, y, dificultad mínima | "=X" solo esa dificultad]; "caza" es el modelo de la Oposición Aérea. ref: refuerzos por ronda ("*" = Posicionamiento Aleatorio). */
/** Datos de una escena a escala: 5 px = 1 mm, 1 casilla = 20 mm. ancho y alto: medida real de la imagen, en mm. mesa: zona jugable, en mm desde la esquina de la imagen */
export const datosEscena = ({ nombre, src, ancho = 1000, alto = 1000, mesa = { x: 50, y: 50, lado: 900 }, ...flags }) => ({ name: nombre, navigation: true, width: Math.round(ancho * 5), height: Math.round(alto * 5), padding: 0, backgroundColor: "#000000", background: { src },
  grid: { type: 0, size: 100, distance: 2, units: "cm", alpha: 0 }, tokenVision: false, fog: { exploration: false }, environment: { globalLight: { enabled: true } }, initial: { x: Math.round(ancho * 2.5), y: Math.round(alto * 2.5), scale: 0.18 }, flags: { "fox-one": { ...flags, mesa } } });
export const AREAS = { sariff: "Sariff Desert", andromeda: "Sea of Andromeda", prickpoint: "Prickpoint Facility", painak: "Painak Plateau", santarosa: "Santa Rosa DC" };
export const MISIONES = {
  burning: { nombre: "Operación Burning Sky", giro: 90, libre: true, area: "sariff", lema: "Derriba a todas las aeronaves enemigas", bordes: ["N","O","E"], globos: false, m: [65,132,397,455],
    azul: [[155,445],[205,445],[256,445],[306,445]],
    u: [["ah64",181,250,"C"],["ah64",289,250,"C"],["ah64",230,328,"A"],["caza",72,143,"C"],["caza",390,143,"C"],["caza",82,150,"B"],["caza",380,150,"B"],["caza",230,140,"=S"]],
    ref: { 3: { C: ["ah64"], B: ["ah64","ah64"], A: ["caza"], S: ["ah64","caza"] }, 5: { C: ["caza"], B: ["caza","caza"], A: ["ah64","caza"], S: ["ah64","caza","caza"] } } },
  fleet: { nombre: "Operación Fleet Hunt", libre: true, area: "andromeda", lema: "Destruye la flota enemiga", bordes: ["N","E"], globos: true, datos: "Bombardeo efectivo. Órdenes a ANJ disponibles.", m: [37,96,392,440],
    azul: [[45,421],[57,420],[43,433],[55,433]], aliados: [["fragata",114,215],["fragata",239,371]],
    u: [["fragata",188,143,"C"],["fragata",343,278,"C"],["fragata",261,122,"A"],["fragata",354,226,"A"],["lancha",218,186,"C"],["lancha",292,254,"C"],["destructor",292,186,"B"],["caza",386,103,"C"],["caza",42,103,"=S"],["caza",384,432,"=S"]],
    ref: { 2: { C: ["caza","caza"], B: ["caza","caza"], A: ["caza","caza"], S: ["caza","caza"] }, 5: { C: ["caza"], B: ["ah64","ah64"], A: ["ah64","caza"], S: ["ah64","ah64"] } } },
  earthquake: { nombre: "Operación Earthquake", giro: 90, libre: true, area: "prickpoint", lema: "Acaba con la base estratégica del enemigo", bordes: ["N","O","E"], globos: true, datos: "Amenaza antiaérea. Terreno accidentado.", m: [613,96,970,440],
    azul: [[723,428],[732,420],[851,420],[860,428]],
    u: [["uav",765,267,"C"],["uav",816,267,"C"],["instalacion",722,194,"C"],["instalacion",878,194,"C"],["aaa",791,254,"C"],["tanqueL",691,278,"B"],["tanqueL",890,278,"B"],["sam2",791,186,"A"],["caza",619,103,"C"],["caza",964,103,"C"],["caza",785,103,"A"],["caza",797,103,"=S"]],
    ref: { 3: { C: ["caza"], B: ["caza","caza"], A: ["caza","uav"], S: ["caza","caza"] }, 5: { C: ["uav","uav"], B: ["caza","uav"], A: ["caza","caza"], S: ["uav","uav","uav"] } } },
  jungle: { nombre: "Operación Jungle Strike", libre: true, area: "painak", lema: "Destruye las fuerzas desplegadas en la jungla", bordes: ["N","O","E"], globos: true, datos: "Amenaza aérea. Largo alcance efectivo. En Dificultad C los cazas de despliegue impresos son de Clase B.", m: [64,115,729,760],
    azul: [[82,728],[86,744],[711,728],[699,744]],
    u: [["ah64",394,352,"C"],["ah64",168,497,"A"],["ah64",640,497,"A"],["aaa",248,418,"C"],["aaa",542,418,"C"],["instalacion",394,483,"C"],["sam",394,231,"B"],["caza",97,138,"C"],["caza",697,135,"C"],["caza",394,138,"B"],["caza",85,157,"=S"],["caza",707,157,"=S"]],
    ref: { 2: { C: ["caza"], B: ["uav"], A: ["uav","uav"], S: ["aaa*","aaa*"] }, 4: { C: ["aaa*","aaa*"], B: ["ah64"], A: ["ah64"], S: ["uav","uav"] }, 6: { C: ["ah64"], B: ["caza","caza"], A: ["caza","caza"], S: ["caza"] } } },
  arrowhead: { nombre: "Operación Arrowhead", area: "andromeda", dif: "C", fecha: "29-Abr-39 1715", vuelo: "Despejado", nubes: 0, turb: 0, recompensa: 20000, bordes: ["N","O","E"], lema: "Derriba el escuadrón de la Unidad Poison",
    objetivo: "Destruir todos los cazas enemigos.", reglas: "Ninguna.", enemigos: "Todos: Atacar.", m: [37,284,392,627],
    azul: [[207,607],[221,607],[201,619],[227,619]], u: [["f5",78,357],["f5",213,348],["f5",349,357]], ref: { 3: ["f5"], 5: ["mig23","mig23"] } },
  watchdog: { nombre: "Operación Watchdog", area: "santarosa", dif: "C", fecha: "2-May-39 2340", vuelo: "3 Plantillas de Nubes", nubes: 3, turb: 0, noche: 2, recompensa: 25000, bordes: ["N","O","E"], lema: "Destruye los contenedores con patógenos",
    objetivo: "Destruir todos los Globos enemigos antes de que su Alt se reduzca a 0.", reglas: "Globo Vírico: Estructura 1 y descenso de Globo de Recompensa. Aparecen a Alt 3.", enemigos: "Tornado: Atacar. Globo: Descenso.", m: [613,196,969,539],
    azul: [[947,505],[960,512],[938,517],[950,526]], u: [["tornado",707,272],["tornado",896,213],["tornado",629,470],["globo",809,321],["globo",738,424]], ref: { 2: ["globo*"], 4: ["globo*","globo*","tornado"], 6: ["globo*","tornado"] } },
  pathfinder: { nombre: "Operación Pathfinder", giro: 90, area: "sariff", dif: "B", fecha: "4-May-39 1515", vuelo: "2 Plantillas de Nubes", nubes: 2, turb: 0, recompensa: 32000, bordes: ["N","O","E"], lema: "Defiende el convoy con ayuda humanitaria",
    objetivo: "Asegurar la llegada al punto Alpha de al menos 3 unidades del convoy.", reglas: "Tormentas de Arena: al inicio de cada Ronda tira 1d6. 1-3 Tranquilo: nada. 4-5 Leve: Cobertura para todos los ANJs en tierra. 6 Violenta: sin disparos en tierra a Larga Distancia.", enemigos: "J-10 y Tanque Ligero: Atacar. Blindados aliados: Desplazarse al punto Alpha (órdenes a ANJ disponibles).", puntos: [["Alpha",1533,325]], m: [1216,194,1571,538],
    azul: [[1549,511],[1562,517],[1543,520],[1549,532]], aliados: [["blindado",1433,468],["blindado",1440,458],["blindado",1447,448],["blindado",1454,438]],
    u: [["j10",1236,211],["j10",1246,209],["j10",1556,212],["tanqueL",1546,255],["tanqueL",1455,259],["tanqueL",1403,302],["tanqueL",1353,362]], ref: { 3: ["tanqueL*","tanqueL*"], 5: ["j10","j10"] } },
  silent: { nombre: "Operación Silent Storm", area: "painak", dif: "B", fecha: "5-May-39 0411", vuelo: "Despejado", nubes: 0, turb: 0, noche: 3, recompensa: 30000, bordes: ["N","O","E"], lema: "Arrasa con las instalaciones de La Soga Gris",
    objetivo: "Destruir todas las Instalaciones antes del final de la Ronda 7, momento en el que la Misión finaliza.", reglas: "El Penalizador por Operación Nocturna (Guiado Visual) es de 3.", enemigos: "Todos: Atacar.", m: [24,201,380,543],
    azul: [[87,521],[94,532],[308,528],[314,521]], u: [["f16",49,264],["f16",355,264],["instalacion",107,295],["instalacion",307,295],["instalacion",200,476],["sam",91,321],["sam",318,321],["sam",200,502],["aaa",123,321],["aaa",290,321],["aaa",197,453],["ah64",200,371]], ref: { 3: ["tanqueL*","tanqueL*"], 5: ["f16","f16"] } },
  neighbor: { nombre: "Operación Good Neighbor", area: "santarosa", dif: "A", fecha: "14-May-39 2214", vuelo: "2 Plantillas de Nubes", nubes: 2, turb: 0, noche: 2, radar: 2, recompensa: 68000, bordes: ["N","E"], lema: "Asegura la extracción de los VIP",
    objetivo: "Conseguir que los 2 Blindados lleguen al encuentro de los Helicópteros Chinook.", reglas: "Ataque Electrónico: 2 puntos de Penalizador a los chequeos de Radar. Un CH-47 en A o B espera el contacto de un Blindado y después se Desplaza al borde más cercano; el Blindado que lo toca se retira.", enemigos: "Todos: Atacar. F/A-18: Oportunista. Aliados: Desplazarse al punto más cercano (A o B).", rasgos: { f18: ["oportunista"] }, puntos: [["A",690,328],["B",858,504]], m: [626,226,962,552],
    azul: [[634,533],[645,533],[634,544],[645,544]], aliados: [["blindado",755,418],["blindado",778,443],["ch47",641,508],["ch47",670,537]],
    u: [["f18",661,233],["f18",911,246],["f18",943,276],["f18",928,546],["tanqueL",710,262],["tanqueL",926,489],["mi35",798,255],["mi35",932,384],["aaa",709,321],["aaa",867,489]], ref: { 3: ["uav","uav","f18"], 5: ["f18","f18","f18"] } },
  solar: { nombre: "Operación Solar Shield", area: "andromeda", dif: "A", fecha: "11-May-39 0732", vuelo: "2 Plantillas de Turbulencias", nubes: 0, turb: 2, viento: 2, recompensa: 64000, bordes: ["E"], lema: "Protege a Killer Whale hasta que abandone el área de peligro",
    objetivo: "Asegurar la salida de Killer Whale del Área de Operaciones.", reglas: "Viento Cruzado: Penalizador de 2 a Maniobra. La Misión finaliza si Killer Whale abandona el Área o es Derribado.", enemigos: "UAV: Atacar a Killer Whale. Su-35 (Oportunista): Atacar. C-130: Desplazarse a la esquina inferior derecha.", rasgos: { su35: ["oportunista"] }, blancos: { uav: "ac130" }, m: [1204,243,1548,577],
    azul: [[1211,556],[1223,556],[1211,568],[1223,568]], aliados: [["ac130",1526,265]], u: [["su35",1212,257],["su35",1222,251],["su35",1532,556],["su35",1540,565],["uav",1345,365],["uav",1355,453]], ref: { 3: ["uav","uav","uav","uav"], 5: ["su35","su35","su35"] } },
  broadsword: { nombre: "Operación Broadsword", giro: 180, area: "prickpoint", dif: "S", fecha: "14-May-39 1246", vuelo: "3 Plantillas de Nubes", nubes: 3, turb: 0, recompensa: 82000, bordes: ["N","S","O","E"], lema: "Defiende las instalaciones a toda costa",
    objetivo: "Que al menos 3 Instalaciones aliadas sobrevivan hasta el final de la Ronda 8.", reglas: "Tanques Aerotransportados: al inicio de las Rondas 2 y 3 coloca 2 Tanques Ligeros con Posicionamiento Aleatorio. Descienden como un Globo de Recompensa; al llegar a Alt 0 adoptan el Objetivo Atacar.", enemigos: "Mi-35 y F-35 (Oportunista, Audaz): Atacar a las Instalaciones.", rasgos: { f35: ["oportunista","audaz"] }, blancos: { mi35: "instalacion", f35: "instalacion" }, m: [36,216,381,552],
    azul: [[79,355],[88,352],[333,412],[341,424]], aliados: [["instalacion",208,370],["instalacion",137,390],["instalacion",279,390],["instalacion",208,411]],
    u: [["mi35",47,229],["mi35",370,539],["f35",174,224],["f35",244,224],["f35",174,546],["f35",244,546]], ref: { 2: ["tanqueL*","tanqueL*"], 3: ["tanqueL*","tanqueL*","mi35","mi35","f35"], 5: ["mi35","f35","f35"] }, aeroTanques: true },
  rivals: { nombre: "Desafío Final: Known Rivals", giro: 90, area: "sariff", dif: "S+", fecha: "2-Jun-39 1325", vuelo: "3 Plantillas de Nubes", nubes: 3, turb: 0, viento: 2, recompensa: 180000, bordes: [], lema: "Acaba con el Escuadrón Black Sun",
    objetivo: "Derribar a todos los Cazas de Black Sun.", reglas: "Viento Cruzado: 2 puntos de Penalizador a cualquier chequeo de Maniobra. Mejoras Defensivas: +1 al Blindaje de todos los cazas enemigos.", enemigos: "Todos: Atacar. Audaz, Huidizo, Oportunista y As.", blindaje: 1,
    rasgos: Object.fromEntries(["f35","su57","f22","j20"].map(k => [k, ["audaz","huidizo","oportunista","as"]])), m: [703,238,1019,547],
    azul: [[848,388],[860,378],[860,398],[872,388]], u: [["f35",711,246],["su57",1008,246],["f22",711,538],["j20",1008,538]], ref: {} }
};
/** Posición impresa -> fracción de la mesa. giro: grados, en sentido horario, que hay que girar el mapa impreso para que coincida con el tapete oficial */
export function enTapete({ m: [x0, y0, x1, y1], giro = 0 }, x, y) { let p = [(x - x0) / (x1 - x0), (y - y0) / (y1 - y0)]; for (let g = 0; g < giro; g += 90) p = [1 - p[1], p[0]]; return p; }
/** Bordes de entrada de los refuerzos sobre el tapete */
export const bordesTapete = ({ bordes, giro = 0 }) => bordes.map(b => "NESO"[("NESO".indexOf(b) + giro / 90) % 4]);
/* Batalla Libre: modelo enemigo por 1d6 y Dificultad */
export const OPOSICION = {
  C: ["mig29","f4","tornado","av8b","mig23","mig21"], B: ["gripen","f18","su27","f16","j10","mirage"],
  A: ["typhoon","f15","mig35","rafale","rafale","su35"], S: ["f22","f22","su57","j20","f35","f35"]
};
/* Escenarios del Manual PvP */
export const ESCENARIOS = {
  destruccion: { nombre: "Destrucción de Objetivos", turnos: 6, despliegue: "Quien perdió la Iniciativa empieza; por turnos se colocan 3 Instalaciones por bando en la mitad propia, a VN 2 o más de los bordes, de la línea central y de otra Instalación. Cazas: franja de VN 1 en el borde propio.", victoria: "5 PV por cada base propia que sobreviva y 5 PV por cada base enemiga destruida al final de la partida." },
  suministros: { nombre: "Captura de Suministros", turnos: 6, despliegue: "Un Globo en el centro y otro con Posicionamiento Aleatorio. Cazas: esquinas opuestas, radio VN 2. Cada Ronda se añaden 2 Globos (el primero al centro si está libre). Aparecen a Alt 4 y pierden 1 Alt al inicio de cada Fase de Movimiento.", victoria: "Diferencia de Globos destruidos: 0 → 15-15; 1 → 20-10; 3 → 25-5; 5 o más → 30-0." },
  dominio: { nombre: "Dominio Aéreo", turnos: 6, despliegue: "3 Marcadores de Zona grises, 1 rojo y 1 azul a Alt 2 según el mapa. Cazas: zona de VN 1 de fondo junto al borde propio.", victoria: "El Cañón (y solo el Cañón) convierte un Marcador ajeno al causar 1 o más Daños. Diferencia de Zonas: 0 → 15-15; 1 → 20-10; 2 → 25-5; 3 → 30-0." }
};

registraDatos({ ARMAS, ARMAS_ANJ, CAZAS, ACTIVOS, AREAS, MISIONES, ESCENARIOS });
