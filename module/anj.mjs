/* Patrones de Comportamiento de los ANJ (cap. 2). Los bots de PvP deciden con ellos, pero se rigen por las reglas de los jugadores */
import * as G from "./geometria.mjs";
import * as R from "./reglas.mjs";
import * as N from "./nucleo.mjs";
import * as J from "./juego.mjs";
import { pronostico } from "./chequeo.mjs";
const T = d => d.actor.system, cerca = (d, L) => { const p = N.pieza(d); return L.map(o => ({ o, d: G.distancia(p, N.pieza(o)) })).sort((a, b) => a.d - b.d); };
const vuelaComoCaza = d => d.actor.type === "caza" || ["dron", "pesado"].includes(T(d).cat);
const uuid = u => { try { const d = u ? fromUuidSync(u) : null; return N.enJuego(d) ? d : null; } catch { return null; } };

const canon = d => d.actor.items.find(i => i.type === "arma" && i.system.categoria === "canon" && !i.system.perdida && i.system.quedan > 0);
/** A quién ataca: primero quien le provocó (Al Encuentro), luego lo que dicte su Objetivo */
export function blancoDe(d) {
  const s = T(d), E = N.enemigos(d).filter(o => !["globo", "zona"].includes(T(o).cat)), al = uuid(s.alEncuentro);
  if (al && !s.rasgos.includes("obstinado")) return al;
  if (s.objetivo.tipo === "atacar") { const o = uuid(s.objetivo.blanco); if (o) return o; }
  if (s.objetivo.tipo === "defender") { const p = uuid(s.objetivo.blanco); if (p && E.length) return cerca(p, E)[0].o; }
  return cerca(d, E)[0]?.o ?? null;
}
function destino(d) {                                                          // Desplazarse y Patrulla, en mm
  const s = T(d), k = N.pxmm(d.parent), P = s.objetivo.puntos;
  if (!["desplazarse", "patrulla"].includes(s.objetivo.tipo) || !P.length || uuid(s.alEncuentro)) return null;
  return { x: P[0].x / k, y: P[0].y / k };
}
async function llegada(d) { const s = T(d), q = destino(d); if (!q || G.dist(N.pieza(d), q) > 15) return; const [p, ...r] = s.objetivo.puntos; await d.actor.update({ "system.objetivo.puntos": s.objetivo.tipo === "patrulla" ? [...r, p] : r }); await N.tarjeta({ actor: d.actor, titulo: d.name, sub: "Alcanza su Punto de Ruta." }); }
const hacia = (act, obj) => act + Math.sign(obj - act);

/** Plantilla que mejor encara al punto; a igual encaramiento, la que más se acerca */
export function mejorPlantilla(p, vn, punto, colores) {
  return G.todas(vn).filter(x => colores.includes(x.tpl.color)).map(x => { const f = G.poses(p, x.tpl, x.lado)[2]; return { ...x, a: Math.abs(G.norm(G.rumbo(f, punto) - f.h)), d: G.dist(f, punto) }; }).sort((a, b) => Math.round((a.a - b.a) / 5) || a.d - b.d)[0];
}
export async function mover(d) {
  const s = T(d), p = N.pieza(d); if (s.turno.movido) return;
  if (d.actor.type === "caza" && s.estado !== "vuelo") { await J.recuperar(d, N.esBot(d.actor) && s.fuel.value > 0); return T(d).estado === "vuelo" && !T(d).turno.movido ? mover(d) : undefined; }   // tras la Pérdida sigue volando a VN 1
  if (s.cat === "globo") { const alt = s.alt - 1; await d.actor.update({ "system.alt": Math.max(0, alt), "system.turno.movido": true }); if (alt <= 0) { await d.update({ hidden: true }); await N.tarjeta({ actor: d.actor, titulo: d.name, sub: "Toca tierra y ya no puede ser destruido." }); } return; }
  if (d.actor.type === "activo" && !s.movil.tiene) return;
  if (N.esBot(d.actor)) return moverBot(d);
  const o = blancoDe(d), q = destino(d), punto = q ?? (o && N.pieza(o)); if (!punto) return d.actor.update({ "system.turno.movido": true });
  if (!vuelaComoCaza(d)) {                                                     // tierra, navíos y helicópteros: se encaran y avanzan recto
    const h = G.rumbo(p, punto), arma = d.actor.items.find(i => i.type === "arma")?.system, corto = arma ? (arma.a === "VN3" ? G.PULGADAS.VN3 : G.PULGADAS.MISIL) * 2 / 3 : 0;
    if (!q && o && G.distancia(p, N.pieza(o)) <= corto) return d.actor.update({ "system.turno.movido": true });
    return J.mover(d, { tpl: G.plantilla(s.movil.vn, "recta"), giro: G.norm(h - p.h), fr: s.movil.fr, actualizar: () => llegada(d) });
  }
  if (d.actor.type === "activo") { const vn = s.movil.vn, m = mejorPlantilla(p, vn, punto, ["azul", "verde", "amarillo"]); return J.mover(d, { tpl: m.tpl, lado: m.lado, actualizar: () => llegada(d) }); }
  const suelo = !q && o && T(o).alt === 0, dd = o ? G.distancia(p, N.pieza(o)) : Infinity, detras = !G.enFrontal(p, { ...punto, w: 1, l: 1 });
  let vnO = 2, altO = 2;
  if (q) { vnO = s.objetivo.tipo === "patrulla" ? 2 : s.vnMax; altO = s.objetivo.tipo === "patrulla" ? 2 : s.alt; }
  else if (suelo) { altO = 1; vnO = detras && dd > G.PULGADAS.VN2 ? 1 : 2; }
  else if (dd <= G.PULGADAS.MISIL) { vnO = 1; altO = Math.max(1, T(o).alt); }
  const op = J.opcionesNavegacion(d.actor), aj = (v, L) => L.includes(v) ? v : L.reduce((m, x) => Math.abs(x - v) < Math.abs(m - v) ? x : m), vn = aj(hacia(s.vn, vnO), op.vn), alt = aj(hacia(s.alt, altO), op.alt);
  if (detras && !q && s.rasgos.includes("audaz") && s.vn === 2 && !J.girosProhibidos(d.actor)) return J.maniobraEspecial(d, s.alt >= 2 && altO <= s.alt ? "spartida" : s.alt <= 2 ? "immelmann" : "spartida");
  const col = ["azul", "verde", "amarillo", ...(J.girosProhibidos(d.actor) ? [] : ["naranja", ...(s.rasgos.includes("experto") ? ["rojo"] : [])])];
  let m = suelo && detras && vn === 2 ? { tpl: G.plantilla(2, "recta"), lado: 1 } : mejorPlantilla(p, vn, punto, col);
  await J.maniobrar(d, { vn, alt, tpl: m.tpl.id, lado: m.lado }); await llegada(d);
}
/* --- Bots de PvP: valoran cada maniobra y cada disparo. Los pesos son criterio propio; las reglas que consultan son las del juego --- */
/** La ficha como si estuviera en otra pose, VN y Alt */
function hipotesis(d, p, vn, alt) { const { x, y, rotation } = N.aToken(d, p); return Object.create(d, { _source: { value: { x, y, rotation } }, actor: { value: Object.create(d.actor, { system: { value: Object.create(T(d), { vn: { value: vn }, alt: { value: alt } }) } }) } }); }
const armasBot = d => d.actor.items.filter(i => i.type === "arma" && !["bomba", "pod"].includes(i.system.categoria) && !i.system.perdida && (J.sinConsumo(d) || i.system.quedan > 0));
/** Mejor disparo de d contra o: { i, v }. v = probabilidad por dados de Daño */
const mejorTiro = (d, o) => armasBot(d).map(i => { const t = J.tiro(d, i, o); return { i, o, v: t.motivo ? 0 : t.prob / 100 * i.system.d }; }).sort((a, b) => b.v - a.v)[0] ?? { v: 0 };
const PESO = { globo: 0.9, zona: 0.8, estructura: 0.9 };
function valorar(d, p, vn, alt, E) {
  const h = hipotesis(d, p, vn, alt), m = d.parent.getFlag(N.ID, "mesa"); let v = 0, cerca = Infinity, tiro = 0;
  for (const o of E) {
    const q = N.pieza(o), c = G.enCono(p, q), D = G.distancia(p, q), caza = o.actor.type === "caza"; cerca = Math.min(cerca, D + Math.abs(G.norm(G.rumbo(p, q) - p.h)));
    tiro = Math.max(tiro, mejorTiro(h, o).v * (PESO[T(o).cat] ?? 1) + (c.dentro && T(o).alt > 0 ? 0.1 : 0));
    if (T(o).estado === "vuelo" && (caza || T(o).operativo)) v -= mejorTiro(o, h).v * (T(o).turno.movido ? 0.8 : 0.4);                     // quien ya ha movido no se irá de ahí
    if (caza && D === 0 && T(o).alt === alt) v -= 1;
  }
  const [vx, vy] = G.vec(p.h), fuera = r => { const x = p.x + vx * r, y = p.y + vy * r; return x < m.x || y < m.y || x > m.x + m.lado || y > m.y + m.lado; };
  if (m) v -= fuera(0) ? 4 : fuera(60) ? 0.8 : fuera(110) ? 0.3 : 0;            // encarar el borde de cerca deja sin salida
  return v + tiro - cerca / 1500;
}
async function moverBot(d) {
  const s = T(d), a = d.actor, p0 = N.pieza(d), op = J.opcionesNavegacion(a), viento = N.condiciones(d.parent).viento ?? 0, E = N.enemigos(d).filter(o => T(o).cat !== "zona" || canon(d)), L = [];
  const seguidores = N.misiles(d.parent).filter(m => N.misilDe(m).objetivo === d.uuid && !N.misilDe(m).movido).map(m => G.todas("misil").map(x => G.eje(N.pieza(m), x.tpl, x.lado)));
  const riesgo = ejes => seguidores.some(M => M.some(e => G.fraccionImpacto(e, ejes))) ? 1.2 : 0;
  const suelo = a.items.some(i => i.type === "arma" && i.system.categoria === "bomba" && i.system.quedan > 0) ? E.filter(o => T(o).alt === 0) : [], bombas = ejes => suelo.some(o => ejes.flat().some(q => G.dPoligonos(G.esquinas(N.pieza(o)), [q, q, q]) <= 5)) ? 0.7 : 0;
  for (const vn of op.vn) for (const alt of op.alt) for (const { tpl, lado } of G.todas(vn)) {
    const posc = op.posc(vn); if ((posc && s.fuel.value < 2) || (["naranja", "rojo"].includes(tpl.color) && J.girosProhibidos(a))) continue;
    const ejes = G.eje(p0, tpl, lado), fin = G.poses(p0, tpl, lado)[2], peligroso = alt === 1 && J.cruzaPeligro(d, ejes, 1, fin), q = R.chequeoGiro({ vn, color: tpl.color, ascenso: alt - s.alt, peligroso, viento }), pr = q.atr.length ? pronostico(a, q.atr, q.pen) / 100 : 1;
    let v = valorar(d, fin, vn, alt, E) - riesgo(ejes) + bombas(ejes) - (posc ? 0.1 : 0);
    if (pr < 1) { const t = q.giro ? G.anterior(vn, tpl.id) : tpl, f = R.falloGiro({ vn, fallos: q.atr, giro: q.giro, peligroso }); v = pr * v + (1 - pr) * (valorar(d, G.poses(p0, t, lado)[2], Math.max(1, vn + f.vn), alt, E) - (vn + f.vn < 1 ? 1.5 : 0) - f.dano * 0.7); }
    L.push({ v, fn: () => J.maniobrar(d, { vn, alt, tpl: tpl.id, lado }) });
  }
  if (s.fuel.value > 0 && s.estado === "vuelo") for (const [id, dAlt] of [["spartida", -1], ["immelmann", 1]]) {      // media vuelta
    const e = R.ESPECIALES[id]; if (!e.vn.includes(s.vn) || !e.alt.includes(s.alt)) continue;
    const pr = pronostico(a, e.atr, [{ v: 8 + viento }], 0, [], { especial: true }) / 100, t = G.plantilla(1, "recta"), g = { ...p0, h: p0.h + 180 };
    L.push({ v: pr * (valorar(d, G.poses(g, t, 1)[2], s.vn, s.alt + dAlt, E) - riesgo(G.eje(g, t, 1))) + (1 - pr) * (valorar(d, G.poses(p0, t, 1)[2], s.vn, s.alt, E) - 1) - 0.15, fn: () => J.maniobraEspecial(d, id) });
  }
  return L.sort((x, y) => y.v - x.v)[0]?.fn();
}
async function cabinaBot(d) {
  for (let g = 0; g < 3 && T(d).paQuedan > 0 && T(d).estado === "vuelo"; g++) {
    const E = N.enemigos(d), t = T(d).turno, tiro = E.map(o => ({ ...mejorTiro(d, o), o })).map(x => ({ ...x, v: x.v * (PESO[T(x.o).cat] ?? 1) })).sort((a, b) => b.v - a.v)[0], cat = tiro?.i?.system.categoria;
    const puede = tiro?.v >= 0.12 && !J.impedimentoActuar(d, cat), fijables = cerca(d, E).map(x => x.o).filter(o => T(o).alt > 0 && T(o).cat !== "zona" && !J.impedimentoFijar(d, o)).sort((a, b) => J.pronosticoFijar(d, b) - J.pronosticoFijar(d, a));
    const antes = puede && cat === "canon" && !t.ataques && T(d).paQuedan > 1 && fijables.includes(tiro.o) ? tiro.o : null;                    // con el blanco fijado el Cañón suma su Bonificador Pasivo
    if (antes) await J.fijar(d, antes); else if (puede) await J.atacar(d, tiro.i, tiro.o); else if (fijables[0]) await J.fijar(d, fijables[0]); else break;
  }
  return J.terminar(d);
}
export async function cabina(d) {
  const s = T(d), a = d.actor, armas = () => a.items.filter(i => i.type === "arma" && !i.system.perdida && i.system.categoria !== "bomba" && i.system.categoria !== "pod" && (!N.esBot(a) || i.system.quedan > 0)).sort((x, y) => x.sort - y.sort);
  if (s.turno.actuado) return;
  if (a.type === "caza") {
    const bot = N.esBot(a), rival = bot ? uuid(s.turno.respuesta) : null;
    if (rival) { const i = armas().find(i => i.system.categoria !== "bvr" && !J.solucion(d, i.system, rival).motivo); if (i) await J.atacar(d, i, rival); }     // Ataque simultáneo, aunque le hayan Derribado
    if (T(d).estado !== "vuelo") return J.terminar(d);
    await J.resolverBombas(d); if (bot) return cabinaBot(d); const pr = blancoDe(d);
    const candidatos = () => { const L = pr ? [pr] : []; if (s.rasgos.includes("oportunista")) L.push(...cerca(d, N.enemigos(d)).map(x => x.o).filter(o => o.id !== pr?.id)); return L.filter(N.enJuego); };
    for (let g = 0; g < 3 && T(d).paQuedan > 0 && T(d).estado === "vuelo"; g++) {
      const t = T(d).turno, libre = i => !t.ataques || (i.system.categoria === "bvr" && t.categoria === "bvr" && t.ataques < 2); let hecho = false;
      for (const o of candidatos()) { const i = armas().find(i => libre(i) && !J.solucion(d, i.system, o).motivo); if (i) { await J.atacar(d, i, o); hecho = true; break; } }
      if (!hecho) { const o = pr && T(pr).alt > 0 && !J.impedimentoFijar(d, pr) ? pr : null; if (o) { await J.fijar(d, o); hecho = true; } }
      if (!hecho) break;
    }
    return J.terminar(d);
  }
  if (!s.operativo) return;
  const usados = new Set();
  for (const i of armas()) {
    const o = cerca(d, N.enemigos(d)).map(x => x.o).find(o => !usados.has(o.id) && !J.solucion(d, i.system, o).motivo);
    if (o) { usados.add(o.id); await J.atacar(d, i, o); if (vuelaComoCaza(d)) break; }
  }
  const b = vuelaComoCaza(d) && !usados.size && a.items.find(i => i.type === "arma" && i.system.categoria === "bomba");   // B-52 y B-2: Proximidad
  if (b) { const p = N.pieza(d), o = N.enemigos(d).find(o => T(o).alt === 0 && G.distancia(p, N.pieza(o)) === 0); if (o) await J.bombardeoDirecto(d, b, o); }
  return J.terminar(d);
}
/** Siguiente ANJ según la secuencia PvE (p. 44): el más cercano a un Activo Jugador */
export function siguiente(escena, f, bando = "rojo") {
  const F = N.fichas(escena), aj = F.filter(d => d.actor.type === "caza" && !d.actor.system.anj), campo = f === "cabina" ? "actuado" : "movido";
  const L = F.filter(d => T(d).bando === bando && (d.actor.type === "activo" || T(d).anj) && !T(d).turno[campo] && (d.actor.type === "caza" || (f === "cabina" ? T(d).operativo : T(d).movil.tiene)));
  return L.map(d => ({ d, m: aj.length ? cerca(d, aj)[0].d + Math.random() * 0.01 : 0 })).sort((a, b) => a.m - b.m)[0]?.d ?? null;
}
export const activar = d => N.fase() === "cabina" ? cabina(d) : mover(d);
/** Activa la ficha y la da por hecha, aunque no haya podido hacer nada */
export async function activarTurno(d) {
  const campo = N.fase() === "cabina" ? "actuado" : "movido";
  try { await activar(d); } finally { if (d.actor && !T(d).turno[campo]) await d.actor.update({ [`system.turno.${campo}`]: true }); }
}
