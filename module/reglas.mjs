import { t as tr, registraDatos } from "./i18n.mjs";
/* Reglas puras (sin Foundry): chequeos, penalizadores, daño y campaña. Las páginas citadas son del Reglamento. */
export const ATR = { ve: "Velocidad", ma: "Maniobra", av: "Aviónica", ta: "Tasa de Ascenso", ra: "Radar" };
export const SISTEMAS = [
  { id: "motor", nombre: "Motor", atr: "ve", efecto: "Pierde 2 VN. Solo puede navegar a VN 1." },
  { id: "control", nombre: "Superficies de Control", atr: "ma", efecto: "Entra en Barrena. No puede hacer giros rojos o naranjas." },
  { id: "armas", nombre: "Sistemas de Armas", atr: "av", efecto: "Pierde dos Ranuras de Armas al azar." },
  { id: "compresores", nombre: "Compresores", atr: "ta", efecto: "Pierde 1 de Alt. Solo puede volar a Alt 1." },
  { id: "radar", nombre: "Sistema de Radar", atr: "ra", efecto: "Pierde todos los blancos fijados. No puede fijar blancos." },
  { id: "contramedidas", nombre: "Contramedidas", atr: null, efecto: "No puede usar Contramedidas de ninguna clase." }
];
export const CAPACIDADES = {
  sensores: { letra: "S", nombre: "Sensores Avanzados", atr: ["av", "ra"], pasiva: "Fija blancos en todas direcciones.", uso: "Dobla el Bonificador Pasivo de Aviónica o Radar en un chequeo." },
  vectorial: { letra: "V", nombre: "Empuje Vectorial", atr: ["ma"], pasiva: "Puede frenar 2 VN, hasta un mínimo de VN 1.", uso: "Dobla el Bonificador Pasivo de Maniobra en un chequeo." },
  auxiliares: { letra: "X", nombre: "Sistemas Auxiliares", atr: [], pasiva: "Solo cae por Daño Catastrófico o por repetir el mismo Daño Estructural.", uso: "Repite un chequeo fallido de sufrir Daño Estructural." },
  supercrucero: { letra: "C", nombre: "Supercrucero", atr: ["ve", "ta"], pasiva: "Puede aumentar 2 VN sin gastar Fuel.", uso: "Dobla el Bonificador Pasivo de Velocidad y Tasa de Ascenso en un chequeo." },
  furtivo: { letra: "F", nombre: "Furtivo", atr: [], pasiva: "Impone Penalizadores al ser fijado en radar y atacado por misiles.", uso: "" },
  multirol: { letra: "M", nombre: "Multirol", atr: [], pasiva: "Puede sustituir ranuras de Armamento antes de la Misión.", uso: "" }
};
export const TALENTOS = {
  conviccion: { nombre: "Convicción", texto: "Repite una tirada de Aviónica." },
  concentracion: { nombre: "Concentración", texto: "3 PA durante esa Fase de Cabina." },
  rastreo: { nombre: "Rastreo", texto: "Repite una tirada de Radar en un intento de Fijar un Blanco." },
  dinamismo: { nombre: "Dinamismo", texto: "Reduce los Penalizadores a 0 en un intento de Maniobra Especial." },
  predestinado: { nombre: "Predestinado", texto: "Suma 3 de Bonificador Pasivo en todos los Atributos durante esa Ronda." },
  salvacion: { nombre: "Salvación", texto: "Un ANJ repite una tirada de 1d20." },
  destruccion: { nombre: "Destrucción", texto: "Suma 1d6 a su tirada de Daño." },
  esquiva: { nombre: "Esquiva", texto: "Repite una tirada de Contramedidas." }
};
export const INSIGNIAS = {
  duelista: { nombre: "Duelista", req: "Derriba 1 caza con el cañón en una Misión.", texto: "+1 Bonificador Pasivo a Aviónica con el Cañón." },
  canonero: { nombre: "Cañonero", req: "Derriba 2 cazas con el cañón en una Misión.", texto: "+1 al resultado del d6 con el Cañón." },
  bailarin: { nombre: "Bailarín", req: "Evita un misil M o L mediante un movimiento.", texto: "Penalizador de 1 a los ataques con misiles que recibas." },
  acrobata: { nombre: "Acróbata", req: "2 Maniobras Especiales con éxito consecutivas.", texto: "+1 Bonificador Pasivo en Maniobras Especiales." },
  francotirador: { nombre: "Francotirador", req: "Derriba 2 cazas con misiles M o L en una Misión.", texto: "+1 Bonificador Pasivo a Aviónica con misiles M o L." },
  superviviente: { nombre: "Superviviente", req: "Supera 7 Misiones sin ser Derribado.", texto: "Un 1 en el d6 de Contramedidas no gasta esa unidad." },
  as: { nombre: "As", req: "Derriba 5 cazas en una Misión.", texto: "+1d6 al Daño de todas tus tiradas." },
  veterano: { nombre: "Veterano", req: "Supera 15 Misiones sin ser Derribado.", texto: "Los enemigos restan 1 a cada d6 de Daño contra ti." },
  probado: { nombre: "Probado", req: "Supera 3 Misiones sin ser Derribado.", texto: "Resta 1 al d20 de Supervivencia." },
  cazador: { nombre: "Cazador", req: "Derriba 3 cazas en una Misión.", texto: "+1 Bonificador Pasivo a todos los chequeos." }
};
export const RASGOS = {
  audaz: { nombre: "Audaz", texto: "Puede intentar Immelmann o S Partida para encarar a su rival." },
  oportunista: { nombre: "Oportunista", texto: "Si no puede atacar a su Objetivo, ataca al enemigo posible más cercano." },
  experto: { nombre: "Piloto Experto", texto: "Puede hacer giros Rojos; -2 a los Penalizadores de Giro o Maniobra." },
  huidizo: { nombre: "Huidizo", texto: "Gasta 2 Contramedidas por cada misil enemigo." },
  obstinado: { nombre: "Obstinado", texto: "No abandona el Estado Objetivo en Curso." },
  as: { nombre: "As Enemigo", texto: "-2 a todos los Penalizadores de sus chequeos." }
};
export const OBJETIVOS = { atacar: "Atacar", defender: "Defender", desplazarse: "Desplazarse", patrulla: "Patrulla" };
export const ESPECIALES = {
  spartida:  { nombre: "S Partida", vn: [2], alt: [2, 3], atr: ["ma"], exito: "Giro de 180º, PR recta de VN 1 y -1 Alt.", fallo: "PR recta de VN 1 y -2 Alt." },
  immelmann: { nombre: "Immelmann", vn: [2, 3], alt: [1, 2], atr: ["ma", "ta"], exito: "Giro de 180º, PR recta de VN 1 y +1 Alt.", fallo: "PR recta de VN 1 y -2 VN." },
  tijeras:   { nombre: "Tijeras", vn: [2, 3], alt: [1, 2, 3], atr: ["ma", "ta"], exito: "PR recta de tu VN. Penalizador de 3 a los ataques recibidos y de 2 a tu Aviónica hasta fin de Ronda.", fallo: "PR recta de VN 1 y -2 Alt." },
  lazo:      { nombre: "Lazo Vertical", vn: [2, 3], alt: [1, 2, 3], atr: ["ma", "ta"], exito: "PR recta de VN 1. Penalizador de 2 a los ataques recibidos y de 1 a tu Aviónica hasta fin de Ronda.", fallo: "PR recta de VN 1, -2 VN y sin acciones en la siguiente Fase de Cabina." }
};

/* --- Chequeos (p. 13) ---
   atributos: [{ k, valor, pasivo, extra }]; extra = Penalizador propio del sistema dañado, que además anula su Bonificador Pasivo. */
export function pasivoEfectivo(atributos, { mas = 0, doble = [] } = {}) {
  return Math.max(0, ...atributos.map(a => a.extra ? 0 : (a.pasivo ?? 0) * (doble.includes(a.k) ? 2 : 1))) + mas;
}
export const umbral = (a, pen, pasivo) => Math.max(0, pen + (a.extra ?? 0) - pasivo);
const supera = (n, valor, u) => n === valor || (n < valor && n > u);        // p. 13: con Penalizador excesivo solo vale el natural igual al Atributo
export function evaluar({ natural, atributos, pen = 0, pasivo = 0 }) {
  const det = atributos.map(a => { const u = umbral(a, pen, pasivo); return { k: a.k, valor: a.valor, u, ok: a.valor > 0 && (u >= a.valor ? natural === a.valor : supera(natural, a.valor, u)), excede: u >= a.valor }; });
  return { natural, detalle: det, exito: det.every(d => d.ok), fallos: det.filter(d => !d.ok).map(d => d.k), critico: det.length === 1 && det[0].ok && natural === det[0].valor && !det[0].excede };
}
export const probabilidad = q => { let n = 0; for (let i = 1; i <= 20; i++) if (evaluar({ ...q, natural: i }).exito) n++; return n * 5; };

/* --- Penalizadores: siempre [{t, v}] --- */
export const suma = L => L.reduce((s, p) => s + p.v, 0);
const si = (c, t, v) => c ? [{ t, v }] : [];
/** Tabla 1: atributos a superar en un giro naranja o rojo */
export function chequeoGiro({ vn, color, ascenso = 0, peligroso = false, viento = 0 }) {
  const giro = color === "naranja" || color === "rojo", atr = new Set();
  if (giro) { atr.add("ma"); if (vn >= 2 && ascenso >= 0) atr.add("ve"); if (ascenso > 0) atr.add("ta"); }
  if (peligroso) atr.add("ma");
  return { giro, atr: [...atr], pen: [...si(color === "naranja", tr("fox-one.UI.GiroNaranja"), 4), ...si(color === "rojo", tr("fox-one.UI.GiroRojo"), 8), ...si(peligroso, tr("fox-one.UI.TerrenoPeligrosoAVnVn", { vn }), vn * 2), ...si(viento && atr.has("ma"), tr("fox-one.UI.VientoCruzado"), viento)] };
}
/** Tabla 1: consecuencias. En terreno peligroso, fallar Ma causa además Daño igual a la VN (p. 33). */
export function falloGiro({ vn, fallos, giro, peligroso }) {
  const r = { virajeAnterior: false, vn: 0, dano: 0 };
  if (giro && fallos.includes("ma")) r.virajeAnterior = true;
  if (giro && fallos.includes("ve")) vn === 2 ? r.virajeAnterior = true : r.vn -= 1;
  if (giro && fallos.includes("ta")) r.vn -= 1;
  if (peligroso && fallos.includes("ma")) r.dano = vn;
  return r;
}
/** Tabla 2. blanco/caza: { alt, radar, furtivo, peligroso } */
export function modRadar({ blanco, caza, escena = {} }) {
  return { pen: [...si(escena.extremo, tr("fox-one.UI.ClimaExtremo"), 3), ...si(blanco.alt === 1 && blanco.peligroso, "Coberturas", 5), ...si(blanco.alt === 1, tr("fox-one.UI.EnemigoABajaCota"), 3),
      ...si(blanco.radar === false, tr("fox-one.UI.RadarEnemigoDesactivado"), 2), ...si(blanco.furtivo, tr("fox-one.UI.CazaFurtivo"), 8), ...si(escena.radar, tr("fox-one.UI.InterferenciaEnRadar"), escena.radar)],
    bono: [...si(blanco.alt === 3, tr("fox-one.UI.EnemigoAGranAltura"), 2), ...si(caza.alt === 3, tr("fox-one.UI.CazaAGranAltura"), 2)] };
}
export const canalGuiado = g => g === "IR" ? "ir" : g === "A" || g === "SA" ? "ra" : g === "V" ? "v" : null;
/** Tabla 3 y Tabla 11. blanco: { vn, alt, cobertura, nubes, furtivo }; tirador: { turbulencias, tierra } */
export function modDisparo({ g, blanco, tirador = {}, larga = false, escena = {} }) {
  const c = canalGuiado(g), T = (t, v, ir, ra, vi) => { const m = { ir, ra, v: vi }[c] ?? 0; return m ? [{ t: m > 1 ? `${t} (x${m})` : t, v: v * m }] : []; };
  return [ ...(blanco.vn === 2 ? T(tr("fox-one.UI.BlancoAVn2"), 2, 1, 0, 1) : []), ...(blanco.vn === 3 ? T(tr("fox-one.UI.BlancoAVn3"), 4, 1, 0, 1) : []), ...(larga ? T(tr("fox-one.UI.LargaDistancia2"), 2, 1, 0, 2) : []),
    ...(blanco.alt === 1 ? T(tr("fox-one.UI.VueloABajaCota"), 3, 0, 1, 0) : []), ...(blanco.cobertura ? T("Cobertura", 2, 1, 1, 2) : []), ...(blanco.nubes ? T("Nubes", 2, 2, 1, 1) : []),
    ...(tirador.turbulencias ? T("Turbulencias", 2, 1, 1, 1) : []), ...(blanco.furtivo ? T("Furtividad", 2, 1, 2, 0) : []),
    ...(tirador.tierra && blanco.alt === 2 ? T(tr("fox-one.UI.AtaqueTerrestreBlancoAAlt2"), 2, 1, 0, 1) : []), ...(tirador.tierra && blanco.alt === 3 ? T(tr("fox-one.UI.AtaqueTerrestreBlancoAAlt3"), 4, 1, 0, 1) : []),
    ...(escena.noche && c === "v" ? [{ t: tr("fox-one.UI.OperacionNocturna"), v: escena.noche }] : []), ...si(escena.av, tr("fox-one.UI.TormentaSolar"), escena.av) ];
}
export const categoria = a => a.tipo === "canon" ? "canon" : a.tipo === "pod" ? "pod" : a.a === "P" ? "bomba" : a.a === "M" || a.a === "L" ? "bvr" : a.tipo === "aa" ? "aasm" : "agsm";
/** Media de fn(total) al tirar n dados de 6 */
export function mediaDados(n, fn) { let D = [1]; for (let i = 0; i < n; i++) { const E = Array(D.length + 6).fill(0); D.forEach((p, t) => { for (let c = 1; c <= 6; c++) E[t + c] += p / 6; }); D = E; } return D.reduce((s, p, t) => s + (p ? p * fn(t) : 0), 0); }
export const contramedida = g => g === "IR" ? "bengalas" : g === "A" || g === "SA" ? "chaff" : null;
/** Restricciones de la Tabla 4 y p. 26-27. Devuelve el motivo que impide disparar, o "". */
export function impedimento({ arma, tirador, blanco, d, dentro, fijado, alcance, misilRecta, conoLibre = false }) {
  const cat = categoria(arma), tierra = blanco.alt === 0;
  if (cat === "aasm" || cat === "bvr") { if (tierra) return tr("fox-one.UI.LasArmasAireAireNoPueden"); }
  if ((cat === "agsm" || cat === "bomba") && !tierra) return tr("fox-one.UI.LasArmasAireTierraNoPueden");
  if (!tirador.tierra) {
    if (cat === "canon" && (tierra ? tirador.alt !== 1 : tirador.alt !== blanco.alt)) return tierra ? tr("fox-one.UI.ElCanonExigeVolarAAlt") : tr("fox-one.UI.ElCanonExigeLaMismaAltitud");
    if (cat === "aasm" && Math.abs(tirador.alt - blanco.alt) > 1) return tr("fox-one.UI.LaAltitudDebeSerIgualO");
    if (cat === "agsm" && ![1, 2].includes(tirador.alt)) return tr("fox-one.UI.LosMisilesAireTierraExigenVolar");
  }
  if (!dentro && !conoLibre) return tr("fox-one.UI.ElBlancoEstaFueraDelCono");
  if (cat === "bvr") { if (!fijado) return tr("fox-one.UI.ElBlancoNoEstaFijadoEn"); if (d < misilRecta) return tr("fox-one.UI.DemasiadoCercaDebeEstarMasAlla"); return ""; }
  return d > alcance ? tr("fox-one.UI.ElBlancoEstaFueraDeAlcance") : "";
}
/** Tabla 5. dados ya modificados */
export const danoCaza = v => v <= 1 ? "nada" : v <= 4 ? "estructural" : "catastrofico";
/** Tabla 6: cada d6 de 2 a 6 es 1 punto de Daño Acumulativo */
export const danoActivo = dados => dados.filter(v => v >= 2).length;
/** p. 29 y 33: ¿un nuevo Daño Estructural derriba al caza? previos = { sistema: veces } */
export const derriboEstructural = (previos, sistema, auxiliares) => auxiliares ? (previos[sistema] ?? 0) >= 1 : Object.values(previos).some(n => n > 0);

/* --- PvP: cuántas activaciones seguidas tocan en Fase de Movimiento (Desventaja Numérica) --- */
export const activacionesSeguidas = (propios, rival, iniciativa) => Math.max(1, iniciativa ? propios - rival + 1 : propios - rival);

/** De quién es el turno en PvP. ini: bando con Iniciativa; hechos y quedan: cazas activados y por activar de cada bando */
export function turnoPvP({ fase, ini, hechos, quedan }) {
  const o = ini === "azul" ? "rojo" : "azul"; if (!quedan[ini]) return quedan[o] ? o : null; if (!quedan[o]) return ini;
  if (fase === "cabina") return hechos[ini] <= hechos[o] ? ini : o;
  return !(hechos[ini] + hechos[o]) || quedan[ini] >= quedan[o] ? ini : o;                       // con Desventaja Numérica, quien tiene más activa hasta igualar (o quedarse uno por debajo con Iniciativa)
}
/** De quién es el turno en PvE (p. 44): un jugador, el ANJ enemigo más cercano y, si lo hay, un ANJ aliado */
export function turnoPvE({ hechos, quedan }) {
  for (const b of ["enemigo", "aliado"]) if (quedan[b] && (hechos[b] < hechos.jugador)) return b;
  if (quedan.jugador) return "jugador";
  return quedan.enemigo && (hechos.enemigo <= hechos.aliado || !quedan.aliado) ? "enemigo" : quedan.aliado ? "aliado" : null;
}

/* --- Campaña (cap. 3) --- */
export const letra = cl => cl[0];
export const ORDEN = ["C", "B", "A", "S"];
export const mantenimiento = (cl, mejora = 0) => ({ C: 1, B: 2, A: 4, S: 8 })[letra(cl)] + (cl.includes("+") ? 1 : 0) + mejora;
export const BASES = { C: { hangar: 5, cap: 6, coste: 0 }, B: { hangar: 6, cap: 10, coste: 60000 }, A: { hangar: 7, cap: 20, coste: 100000 }, S: { hangar: 8, cap: 32, coste: 140000 } };
export const INSTALACIONES = {
  medico: { nombre: "Pabellón Médico", clase: "C", texto: "Considera Armado y Preparado a un piloto Derribado." },
  barracon: { nombre: "Barracón de Personal", clase: "C", cap: 2, texto: "+2 Capacidad de Mantenimiento." },
  controlRadar: { nombre: "Centro de Control Radar", clase: "C", texto: "+1 al Bonificador Pasivo en Radar de todos los cazas durante la Ronda 1." },
  simulador: { nombre: "Simulador de Vuelo", clase: "B", texto: "Un piloto tiene +1 en el Atributo Activo que elija durante la Misión." },
  almacen: { nombre: "Almacén de Suministros", clase: "B", cap: 4, texto: "+4 Capacidad de Mantenimiento." },
  emblema: { nombre: "Emblema de Escuadrón", clase: "B", texto: "El Escuadrón puede repetir 3d6 de Contramedidas durante la Misión." },
  aleaciones: { nombre: "Taller de Aleaciones", clase: "A", texto: "Repara 3 puntos de Blindaje por Fase Logística sin coste." },
  central: { nombre: "Central Energética", clase: "A", cap: 6, texto: "+6 Capacidad de Mantenimiento." },
  laboratorio: { nombre: "Laboratorio de Guerra Electrónica", clase: "A", texto: "Permite EWS, EWD y EWSD a los cazas Multirol en el AMC." },
  simuladorVR: { nombre: "Simulador VR", clase: "S", texto: "Un piloto tiene +1 de Bonificador Pasivo a todos sus chequeos durante la Misión." },
  nucleo: { nombre: "Núcleo Energético", clase: "S", cap: 8, texto: "+8 Capacidad de Mantenimiento." },
  avanzado: { nombre: "Centro de Armamento Avanzado", clase: "S", texto: "Permite Armamento Avanzado a los cazas Multirol." }
};
export const COSTE_INSTALACION = { C: 10000, B: 20000, A: 40000, S: 80000 };
export const REPARAR = { blindaje: { C: 1000, B: 2000, A: 4000, S: 8000 }, sistema: { C: 2000, B: 4000, A: 8000, S: 16000 } };
export const AMC = { C: { max: 3, mant: 1, coste: 5000 }, B: { max: 3, mant: 1, coste: 20000 }, A: { max: 2, mant: 2, coste: 50000 }, S: { max: 2, mant: 4, coste: 150000 } };
export const MEJORAS = {
  avionica: { letra: "α", nombre: "Av +2 (+1 Bonificador Pasivo)" }, carga: { letra: "α", nombre: "Capacidad de Carga +2" },
  blindaje: { letra: "Δ", nombre: "Blindaje +1" }, contramedidas: { letra: "Δ", nombre: "Todas las Contramedidas +1" },
  maniobra: { letra: "Ω", nombre: "Ma +2 (+1 Bonificador Pasivo)" }, velocidad: { letra: "Ω", nombre: "Ve +2 (+1 Bonificador Pasivo)" }, ascenso: { letra: "Ω", nombre: "Ta +2 (+1 Bonificador Pasivo)" }
};
export const RECOMPENSA_DERRIBO = { C: 4000, B: 5000, A: 6000, S: 8000 };
export const RECOMPENSA_LIBRE = { C: 20000, B: 35000, A: 70000, S: 90000 };
export function supervivencia(n) {
  if (n <= 10) return { id: "armado", nombre: tr("fox-one.UI.ArmadoYPreparado"), texto: tr("fox-one.UI.SinConsecuencias2"), pen: 0 };
  if (n <= 12) return { id: "confianza", nombre: tr("fox-one.UI.FaltaDeConfianza"), texto: tr("fox-one.UI.PenalizadorDe1ATodasSus"), pen: 1 };
  if (n <= 14) return { id: "herido", nombre: tr("fox-one.UI.Herido"), texto: tr("fox-one.UI.PenalizadorDe2ATodasSus"), pen: 2 };
  if (n <= 16) return { id: "vision", nombre: tr("fox-one.UI.VisionDanada"), texto: tr("fox-one.UI.PenalizadorDe3ATodasSus"), pen: 3 };
  if (n <= 18) return { id: "amnesia", nombre: tr("fox-one.UI.Amnesia"), texto: tr("fox-one.UI.PierdeUnaInsigniaAlAzar"), pen: 0 };
  return { id: "caido", nombre: tr("fox-one.UI.CaidoEnCombate"), texto: tr("fox-one.UI.ElPilotoHaMuertoCreaOtro"), pen: 0 };
}
export const NUBES = [null, { t: "Tranquilo", n: 0, u: 0 }, { t: "Tranquilo", n: 0, u: 0 }, { t: "Nubes Ligeras", n: 2, u: 0 }, { t: "Nublado", n: 3, u: 0 }, { t: "Mixto", n: 2, u: 2 }, { t: "Turbulento", n: 0, u: 2 }];
export const alturaZona = n => n > 3 ? 7 - n : n;                    // p. 68: con 4, 5 o 6 se da la vuelta al dado
export const ENTORNO = n => n <= 3 ? { t: "Tranquilo" } : n === 4 ? { t: tr("fox-one.UI.VientoCruzado"), viento: 2 } : n === 5 ? { t: tr("fox-one.UI.InterferenciaMagnetica"), radar: 2 } : { t: tr("fox-one.UI.TormentaSolar"), av: 2 };
/* Modalidades PvP */
export const MODALIDADES = { estandar: { nombre: "Estándar", clases: ["C","B","A","S"], vc: 1550 }, clasico: { nombre: "Clásico", clases: ["C","C","B","B"], vc: 1180 }, avanzado: { nombre: "Avanzado", clases: ["A","A","S","S"], vc: 1920 } };
export function validarPvP(cazas, mod) {
  const M = MODALIDADES[mod], cl = cazas.map(c => letra(c.clase)).sort().join(), total = cazas.reduce((s, c) => s + (c.vc || 0), 0), e = [];
  if (cazas.length !== 4) e.push(tr("fox-one.UI.ElEscuadronDebeTener4Cazas"));
  if (cazas.some(c => !c.vc)) e.push(tr("fox-one.UI.HayCazasSinValorDeCombate"));
  if (cl !== [...M.clases].sort().join()) e.push(tr("fox-one.UI.ClasesExigidasP", { p: M.clases.join(" / ") }));
  if (total > M.vc) e.push(tr("fox-one.UI.ValorDeCombateTotalElMaximo", { total, vc: M.vc }));
  return { total, errores: e };
}

registraDatos({ ATR, SISTEMAS, CAPACIDADES, TALENTOS, INSIGNIAS, RASGOS, OBJETIVOS, ESPECIALES, INSTALACIONES, MEJORAS, NUBES, MODALIDADES });
