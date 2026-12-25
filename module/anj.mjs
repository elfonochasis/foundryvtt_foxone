/* Patrones de Comportamiento de los ANJ (cap. 2). Los bots de PvP deciden con ellos, pero se rigen por las reglas de los jugadores */
import * as G from "./geometria.mjs";
import * as N from "./nucleo.mjs";
import * as J from "./juego.mjs";
const T = d => d.actor.system, cerca = (d, L) => { const p = N.pieza(d); return L.map(o => ({ o, d: G.distancia(p, N.pieza(o)) })).sort((a, b) => a.d - b.d); };
const vuelaComoCaza = d => d.actor.type === "caza" || ["dron", "pesado"].includes(T(d).cat);
const uuid = u => { try { const d = u ? fromUuidSync(u) : null; return N.enJuego(d) ? d : null; } catch { return null; } };

const canon = d => d.actor.items.find(i => i.type === "arma" && i.system.categoria === "canon" && !i.system.perdida && i.system.quedan > 0);
/** A quién ataca: primero quien le provocó (Al Encuentro), luego lo que dicte su Objetivo */
export function blancoDe(d) {
  const s = T(d), bot = N.esBot(d.actor), E = N.enemigos(d).filter(o => bot ? T(o).cat !== "zona" || canon(d) : !["globo", "zona"].includes(T(o).cat)), al = bot ? null : uuid(s.alEncuentro);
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
export async function cabina(d) {
  const s = T(d), a = d.actor, armas = () => a.items.filter(i => i.type === "arma" && !i.system.perdida && i.system.categoria !== "bomba" && i.system.categoria !== "pod" && (!N.esBot(a) || i.system.quedan > 0)).sort((x, y) => x.sort - y.sort);
  if (s.turno.actuado) return;
  if (a.type === "caza") {
    const bot = N.esBot(a), rival = bot ? uuid(s.turno.respuesta) : null;
    if (rival) { const i = armas().find(i => i.system.categoria !== "bvr" && !J.solucion(d, i.system, rival).motivo); if (i) await J.atacar(d, i, rival); }     // Ataque simultáneo, aunque le hayan Derribado
    if (T(d).estado !== "vuelo") return J.terminar(d);
    await J.resolverBombas(d); const pr = blancoDe(d);
    const candidatos = () => { const L = pr ? [pr] : []; if (bot || s.rasgos.includes("oportunista")) L.push(...cerca(d, N.enemigos(d)).map(x => x.o).filter(o => o.id !== pr?.id)); return L.filter(N.enJuego); };
    for (let g = 0; g < 3 && T(d).paQuedan > 0 && T(d).estado === "vuelo"; g++) {
      const t = T(d).turno, libre = i => !t.ataques || (i.system.categoria === "bvr" && t.categoria === "bvr" && t.ataques < 2); let hecho = false;
      for (const o of candidatos()) { const i = armas().find(i => libre(i) && (T(o).cat !== "zona" || i.system.categoria === "canon") && !J.solucion(d, i.system, o).motivo); if (i) { await J.atacar(d, i, o); hecho = true; break; } }
      if (!hecho) { const o = candidatos().find(o => T(o).alt > 0 && T(o).cat !== "zona" && !J.impedimentoFijar(d, o)); if (o) { await J.fijar(d, o); hecho = true; } }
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
