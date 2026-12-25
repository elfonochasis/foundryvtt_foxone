/* Automatizaciones de la Ronda: movimiento, misiles, radar, armas, daño y guerra electrónica */
import * as G from "./geometria.mjs";
import * as R from "./reglas.mjs";
import * as N from "./nucleo.mjs";
import { chequear, esAuto, pronostico, repeticionTalento } from "./chequeo.mjs";
import * as Vista from "./lienzo.mjs";

const T = d => d.actor.system;
const nombre = d => d.name;
const poner = (d, datos) => N.escribir(d.actor, datos);

/* ============ Movimiento ============ */
export function opcionesNavegacion(actor) {
  const s = actor.system, vn = new Set([s.vn, s.vn - 1, s.vn + 1]), alt = new Set([s.alt, s.alt - 1, s.alt + 1]);
  if (s.capacidades.supercrucero.tiene || s.fuel.value > 0) vn.add(s.vn + 2);
  if (s.capacidades.vectorial.tiene) vn.add(s.vn - 2);
  const maxVn = s.estructura.motor.roto ? 1 : s.vnMax, maxAlt = s.estructura.compresores.roto ? 1 : 3;
  let v = [...vn].filter(x => x >= 1 && x <= maxVn).sort(); if (!v.length) v = [1];
  return { vn: v, alt: [...alt].filter(x => x >= 1 && x <= maxAlt).sort(), posc: x => x - s.vn >= 2 && !s.capacidades.supercrucero.tiene };
}
export const girosProhibidos = actor => actor.system.estructura.control.roto || actor.system.turno.sinNaranja;

function puedeMover(d) {
  if (!d?.actor || d.actor.type !== "caza") return N.aviso("Selecciona la ficha de un caza en la escena.");
  if (!N.enFase("movimiento")) return N.aviso("La Fase de Movimiento ha terminado.");
  if (T(d).turno.movido) return N.aviso(`${nombre(d)} ya se ha movido en esta Ronda.`);
  if (T(d).estado === "derribado") return N.aviso(`${nombre(d)} está Derribado.`);
  return true;
}
export const cruzaPeligro = (d, ejes, alt, fin) => { const p = N.pieza(d); return [...ejes.flat(), fin].some(q => N.zonas(d.parent, { ...p, x: q.x, y: q.y }, alt).peligroso); };

/** Declara y ejecuta una Plantilla de Rumbo */
export async function maniobrar(d, { vn, alt, tpl, lado = 1 }) {
  if (!puedeMover(d)) return;
  const a = d.actor, s = T(d);
  if (s.estado !== "vuelo") return N.aviso(`${nombre(d)} está en ${s.estado === "perdida" ? "Pérdida" : "Barrena"}: debe intentar recuperarse.`);
  const op = opcionesNavegacion(a), auto = esAuto(a); let t = G.plantilla(vn, tpl);
  if (!t || !op.vn.includes(vn) || !op.alt.includes(alt)) return N.aviso("Ese cambio de VN o Alt no está permitido.");
  if (["naranja", "rojo"].includes(t.color) && girosProhibidos(a)) return N.aviso("Este caza no puede realizar giros Naranjas ni Rojos ahora.");
  const posc = op.posc(vn) && !auto; if (posc && s.fuel.value < 1) return N.aviso("La Poscombustión necesita 1 punto de Fuel.");
  const p0 = N.pieza(d), cond = N.condiciones(d.parent), ascenso = alt - s.alt;
  const peligroso = alt === 1 && cruzaPeligro(d, G.eje(p0, t, lado), alt, G.poses(p0, t, lado)[2]);
  const q = R.chequeoGiro({ vn, color: t.color, ascenso, peligroso, viento: cond.viento });
  let fallo = { virajeAnterior: false, vn: 0, dano: 0 };
  if (q.atr.length) {
    let fuelUsado = false;
    const res = await chequear(a, { titulo: q.giro ? `Giro ${t.color} a VN ${vn}` : "Vuelo sobre Terreno Peligroso", ks: q.atr, pen: q.pen, mas: s.rasgos.includes("experto") ? [{ t: "Piloto Experto", v: 2 }] : [],
      repetir: q.giro && !auto ? [{ nombre: "Repetir por 1 Fuel", si: () => !fuelUsado && T(d).fuel.value - (posc ? 1 : 0) > 0, pagar: async () => { fuelUsado = true; await poner(d, { "system.fuel.value": T(d).fuel.value - 1 }); } }] : [] });
    if (!res) return;
    if (!res.exito) fallo = R.falloGiro({ vn, fallos: res.fallos, giro: q.giro, peligroso });
  }
  if (posc) await poner(d, { "system.fuel.value": T(d).fuel.value - 1 });
  if (fallo.virajeAnterior) t = G.anterior(vn, tpl);
  const vnFin = vn + fallo.vn;
  await mover(d, { tpl: t, lado, datos: { "system.vn": Math.max(1, vnFin), "system.alt": alt, "system.turno.sinNaranja": false, ...(vnFin < 1 ? { "system.estado": "perdida" } : {}) },
    aviso: vnFin < 1 ? "Pérdida" : fallo.virajeAnterior || fallo.vn ? "Giro fallido" : "", nota: [`VN ${vn}, Alt ${alt}`, posc ? "Poscombustión (1 Fuel)" : "", fallo.virajeAnterior ? "se ejecuta el viraje anterior" : "", fallo.vn ? `baja a VN ${Math.max(0, vnFin)}` : "", vnFin < 1 ? "entra en Pérdida" : ""].filter(Boolean).join(", ") });
  if (fallo.dano) await danar(d, { dados: fallo.dano, origen: "Terreno Peligroso" });
}

/** Maniobras Especiales (p. 16-17) */
export async function maniobraEspecial(d, id) {
  if (!puedeMover(d)) return;
  const e = R.ESPECIALES[id], a = d.actor, s = T(d), auto = esAuto(a);
  if (s.estado !== "vuelo") return N.aviso("El caza debe recuperar el control antes de maniobrar.");
  if (!e.vn.includes(s.vn) || !e.alt.includes(s.alt)) return N.aviso(`${e.nombre} exige VN ${e.vn.join(" o ")} y Alt ${e.alt.join(" o ")}.`);
  if (!auto && s.fuel.value < 1) return N.aviso("Las Maniobras Especiales consumen 1 punto de Fuel.");
  const cond = N.condiciones(d.parent);
  const res = await chequear(a, { titulo: e.nombre, ks: e.atr, pen: [{ t: "Maniobra Especial", v: 8 }, ...(cond.viento ? [{ t: "Viento Cruzado", v: cond.viento }] : [])], mas: s.rasgos.includes("experto") ? [{ t: "Piloto Experto", v: 2 }] : [], especial: true, dinamismo: true });
  if (!res) return;
  const x = {}, ok = res.exito; let giro = 0, vnT = 1, alt = s.alt, vn = s.vn, caida = 0;
  if (id === "spartida") ok ? (giro = 180, alt--) : caida = 2;
  if (id === "immelmann") ok ? (giro = 180, alt++) : vn -= 2;
  if (id === "tijeras") ok ? (vnT = s.vn, x["system.turno.defensa"] = 3, x["system.turno.avPen"] = 2) : caida = 2;
  if (id === "lazo") ok ? (x["system.turno.defensa"] = 2, x["system.turno.avPen"] = 1) : (vn -= 2, x["system.turno.sinPA"] = true);
  if (!auto) x["system.fuel.value"] = T(d).fuel.value - 1;
  x["system.alt"] = Math.max(1, alt); x["system.vn"] = Math.max(1, vn); if (vn < 1) x["system.estado"] = "perdida";
  await mover(d, { tpl: G.plantilla(vnT, "recta"), lado: 1, giro, datos: x, aviso: ok ? e.nombre : `${e.nombre} fallida`, nota: `${e.nombre}: ${ok ? e.exito : e.fallo}` });
  if (caida) await perderAlt(d, caida);
}

/** Desciende cotas. Por debajo de Alt 1 el caza se estrella; en PvP solo si está en Pérdida o Barrena. */
export async function perderAlt(d, n) {
  const alt = T(d).alt - n;
  if (alt >= 1) return poner(d, { "system.alt": alt });
  if (N.pvp() && T(d).estado === "vuelo") return poner(d, { "system.alt": 1 });
  await poner(d, { "system.alt": 0 }); return derribar(d, "Colisión contra el suelo");
}

/** Desplaza la peana por fracciones; los misiles que persiguen a este Activo se mueven a la vez (p. 24-25) */
export const mover = conCierre(async function (d, { tpl, lado = 1, giro = 0, datos = {}, nota = "", aviso = "", fr = 3, actualizar = null }) {
  const p0 = { ...N.pieza(d), h: N.pieza(d).h + giro }, ejes = G.eje(p0, tpl, lado).slice(0, fr), pos = G.poses(p0, tpl, lado).slice(0, fr);
  Vista.borrar();
  await poner(d, { ...datos, "system.turno.movido": true, ...(d.actor.type === "caza" ? { "system.turno.enCurso": true } : {}) });
  if (giro) await N.escribir(d, { rotation: N.aToken(d, p0).rotation });
  const sigue = N.misiles(d.parent).filter(m => N.misilDe(m).objetivo === d.uuid && !N.misilDe(m).movido), planes = [];
  for (const m of sigue) { const pl = await planMisil(m, ejes, pos.at(-1)); if (pl) planes.push(pl); }
  await recorrer([{ d, tr: G.trayecto(p0, tpl, lado).slice(0, fr) }, ...planes.map(pl => ({ d: pl.m, tr: G.trayecto(N.pieza(pl.m), pl.tpl, pl.lado).slice(0, pl.fr || 3) }))],
    [{ ejes, color: tpl.color }, ...planes.map(pl => ({ ejes: pl.eje, color: "misil" }))]);
  if (nota) await N.tarjeta({ actor: d.actor, titulo: nombre(d), sub: nota, tono: "neutro", fx: aviso ? N.fx("texto", d, null, { texto: aviso }) : undefined });
  for (const pl of planes) await cerrarMisil(pl, d);
  if (d.actor.type === "caza" && T(d).estado !== "derribado") { await colisiones(d); await soltarBombas(d, ejes); }
  return actualizar?.();
});

/** Mueve a la vez varias fichas por la curva. El trazo viaja en la primera actualización, así lo ve toda la mesa. */
async function recorrer(L, trazos) {
  for (let f = 0; f < 3; f++) for (let i = 0; i < 3; i++) {
    const paso = L.filter(x => x.tr[f]).map((x, n) => N.escribir(x.d, N.aToken(x.d, x.tr[f][i]), { animation: { duration: 150 }, ...(!f && !i && !n ? { foxTrazos: trazos } : {}) }));
    if (paso.length) await Promise.all([...paso, N.esperar(160)]);
  }
}
/** Colisión en vuelo (p. 18) */
async function colisiones(d) {
  for (const o of N.fichas(d.parent).filter(o => o.id !== d.id && o.actor.type === "caza")) {
    if (G.distancia(N.pieza(d), N.pieza(o)) > 0) continue;
    if (N.rival(d, o) && T(o).alt === T(d).alt) {
      const v = N.condiciones(d.parent).viento, pen = v ? [{ t: "Viento Cruzado", v }] : [];
      const r1 = await chequear(d.actor, { titulo: "Evitar colisión", ks: ["ma"], pen, auto: true }), r2 = await chequear(o.actor, { titulo: "Evitar colisión", ks: ["ma"], pen, auto: true });
      if (!r1.exito && !r2.exito) { await derribar(d, "Colisión en vuelo"); await derribar(o, "Colisión en vuelo"); return; }
    }
    await N.escribir(d, N.aToken(d, G.separar(N.pieza(d), N.pieza(o))));
  }
}

/* --- Pérdida y Barrena (p. 17-18) --- */
export async function recuperar(d, conFuel = false) {
  if (!puedeMover(d)) return;
  const s = T(d), barrena = s.estado === "barrena"; if (s.estado === "vuelo") return;
  if (conFuel && s.fuel.value < 1) return N.aviso("No queda Fuel.");
  if (conFuel) await poner(d, { "system.fuel.value": s.fuel.value - 1 });
  let ok = conFuel && !barrena;
  if (!ok) { const v = N.condiciones(d.parent).viento, r = await chequear(d.actor, { titulo: barrena ? "Salir de la Barrena" : "Recuperarse de la Pérdida", ks: barrena ? ["ve", "ma", "ta"] : ["ma", "ve"], pen: [...(barrena ? [{ t: "Barrena", v: 4 }] : []), ...(v ? [{ t: "Viento Cruzado", v }] : [])], mas: conFuel ? [{ t: "1 Fuel", v: 3 }] : [] }); if (!r) { if (conFuel) await poner(d, { "system.fuel.value": T(d).fuel.value + 1 }); return; } ok = r.exito; }
  if (ok) {
    if (barrena) { await poner(d, { "system.vn": 1, "system.turno.movido": true, "system.turno.sinPA": true, "system.estado": "vuelo" }); return N.tarjeta({ actor: d.actor, titulo: "Control recuperado", sub: "Volará a VN 1 a partir de la siguiente Ronda.", tono: "exito" }); }
    await poner(d, { "system.vn": 1, "system.estado": "vuelo", "system.turno.sinNaranja": true });
    return N.tarjeta({ actor: d.actor, titulo: "Control recuperado", sub: "Sigue volando a VN 1, sin giros Naranjas.", tono: "exito" });
  }
  await perderAlt(d, 1); if (T(d).estado !== "derribado") await poner(d, { "system.turno.movido": true });
}

/* ============ Bombas guiadas (p. 24) ============ */
const bombasDe = a => a.items.filter(i => i.type === "arma" && i.system.categoria === "bomba" && i.system.quedan > 0);
async function soltarBombas(d, ejes) {
  const b = bombasDe(d.actor), s = T(d); if (!b.length || s.paMax - s.turno.pa < 1 || s.estado !== "vuelo") return;
  const linea = ejes.flat(), blancos = N.enemigos(d).filter(o => T(o).alt === 0).map(o => { const p = N.pieza(o), q = linea.reduce((m, x) => G.dist(x, p) < G.dist(m, p) ? x : m); return { o, q, d: G.dPoligonos(G.esquinas(p), [q, q, q]) }; }).filter(x => x.d <= 5);
  let puntos = [], arma = b[0];
  if (esAuto(d.actor)) puntos = blancos.slice(0, 1).map(x => x.q);
  else {
    if (!blancos.length) return;
    const op = blancos.map((x, i) => `<option value="${i}">Sobre ${N.esc(nombre(x.o))}</option>`).join("") + [1, 2, 3].map(i => `<option value="f${i}">Final de la fracción ${i}</option>`).join("");
    const r = await N.pedir(d.actor, { titulo: "Bombardeo", bot: { id: "si", arma: b[0].id, p1: "0" }, html: `<p>Has sobrevolado ${blancos.length === 1 ? "un blanco" : `${blancos.length} blancos`}. Soltar bombas gasta 1 PA de la próxima Fase de Cabina.</p><label class="campo">Arma <select name="arma">${b.map(i => `<option value="${i.id}">${N.esc(i.name)} (${i.system.quedan})</option>`).join("")}</select></label><label class="campo">Primera bomba <select name="p1">${op}</select></label><label class="campo">Segunda bomba <select name="p2"><option value="">No soltar</option>${op}</select></label>`, opciones: [{ id: "si", nombre: "Soltar bombas", icono: "fa-solid fa-bomb" }, { id: "no", nombre: "No bombardear", icono: "fa-solid fa-xmark" }] });
    if (r?.id !== "si") return;
    arma = d.actor.items.get(r.arma); puntos = [r.p1, r.p2].filter(Boolean).map(v => v[0] === "f" ? ejes[Math.min(ejes.length, +v[1]) - 1].at(-1) : blancos[+v].q).slice(0, arma.system.quedan);
  }
  if (!puntos.length) return;
  await poner(d, { "system.bombas": puntos.map(p => ({ x: p.x, y: p.y, arma: arma.id })), "system.turno.pa": s.turno.pa + 1 });
  if (!esAuto(d.actor)) await arma.update({ "system.usadas": arma.system.usadas + puntos.length });
  await N.tarjeta({ actor: d.actor, titulo: "Bombas fuera", sub: `${puntos.length} ${puntos.length === 1 ? "Marcador" : "Marcadores"} de Bombardeo. Se resuelven en la Fase de Cabina.` });
}
export async function resolverBombas(d) {
  const s = T(d), B = s.bombas; if (!B.length) return;
  if (!N.enFase("cabina")) return N.aviso("Las bombas se resuelven en la Fase de Cabina.");
  await poner(d, { "system.bombas": [] });
  for (const b of B) {
    const arma = d.actor.items.get(b.arma), o = N.enemigos(d).filter(o => T(o).alt === 0).find(o => G.dPoligonos(G.esquinas(N.pieza(o)), [b, b, b]) <= 5);
    if (!o || !arma) { await N.tarjeta({ actor: d.actor, titulo: "Bombardeo", sub: "Ningún enemigo en contacto con el Marcador.", tono: "fallo" }); continue; }
    const vn = T(d).vn, alt = T(d).alt, c = N.condiciones(d.parent), z = N.zonasDe(d);
    const r = await chequear(d.actor, { titulo: `${arma.name} contra ${nombre(o)}`, ks: ["av"], pen: [{ t: `(VN ${vn} + Alt ${alt}) x 2`, v: (vn + alt) * 2 }, ...(z.turbulencias ? [{ t: "Turbulencias", v: 2 }] : []), ...(c.av ? [{ t: "Tormenta Solar", v: c.av }] : [])], repetir: repeticionTalento(d.actor, "conviccion") });
    if (r?.exito) await danar(o, { dados: arma.system.d + (r.critico && !esAuto(d.actor) ? 1 : 0), atacante: d, arma: arma.system, origen: arma.name });
  }
}

/** Bombarderos ANJ: el blanco está bajo la peana */
export async function bombardeoDirecto(d, item, o) {
  const vn = T(d).vn, alt = T(d).alt, r = await chequear(d.actor, { titulo: `${item.name} contra ${nombre(o)}`, ks: ["av"], pen: [{ t: `(VN ${vn} + Alt ${alt}) x 2`, v: (vn + alt) * 2 }] });
  if (r?.exito) await danar(o, { dados: item.system.d, atacante: d, arma: item.system, origen: item.name });
}

/* ============ Fase de Cabina ============ */
/** Motivo por el que no puede gastar PA, o "". ataque = categoría del arma, si la acción es un ataque. */
export function impedimentoActuar(d, ataque = null) {
  if (!d?.actor) return "Selecciona la ficha en la escena.";
  const t = T(d).turno, s = T(d);
  if (t.respuesta && ataque) return "";                                      // Ataque simultáneo (PvP): resuelve aunque le Derriben
  if (s.estado !== "vuelo") return `${nombre(d)} no puede usar PA en su estado actual.`;
  if (!N.enFase("cabina")) return "Las acciones de cabina se realizan en la Fase de Cabina.";
  if (t.actuado || s.paQuedan < 1) return `${nombre(d)} no tiene Puntos de Acción.`;
  if (ataque && t.ataques && !(ataque === "bvr" && t.categoria === "bvr" && t.ataques < 2)) return "Ya has atacado en esta Fase.";
  return "";
}
function puedeActuar(d, ataque = null) { const m = impedimentoActuar(d, ataque); return m ? N.aviso(m) : true; }
/** turno.enCurso avisa al piloto automático de que la acción aún se está resolviendo (diálogos, misiles, bombas) */
function conCierre(fn) { return async (d, ...a) => { try { return await fn(d, ...a); } finally { if (d?.actor?.type === "caza" && T(d).turno.enCurso) await poner(d, { "system.turno.enCurso": false }); } }; }
async function gastar(d, ataque = null, n = 1) {
  const t = T(d).turno, x = { "system.turno.pa": t.pa + n };
  if (ataque) { x["system.turno.enCurso"] = true; x["system.turno.ataques"] = t.ataques + n; x["system.turno.categoria"] = ataque; x["system.turno.respuesta"] = ""; }
  if (T(d).paQuedan - n <= 0) x["system.turno.actuado"] = true;
  await poner(d, x);
}
export const terminar = d => poner(d, { "system.turno.actuado": true });
export async function concentracion(d) { const p = N.talento(d.actor, "concentracion"); if (!p) return; await N.escribir(p, { "system.talentoUsado": true }); await poner(d, { "system.turno.extraPA": true, "system.turno.actuado": false }); return N.tarjeta({ actor: d.actor, titulo: "Concentración", sub: "3 PA durante esta Fase de Cabina." }); }
export async function predestinado(d) { const p = N.talento(d.actor, "predestinado"); if (!p) return; await N.escribir(p, { "system.talentoUsado": true }); await poner(d, { "system.turno.predestinado": true }); return N.tarjeta({ actor: d.actor, titulo: "Predestinado", sub: "+3 de Bonificador Pasivo en todos los Atributos esta Ronda." }); }

/** Contramedidas de la víctima (p. 26). Devuelve [{t, v}] */
async function contramedidas(o, tipo, { misil = true, semiactivo = false, motivo = "", prob, fx } = {}) {
  const a = o.actor, s = a.system, pas = misil && !semiactivo && a.type === "caza" ? s.atributos.ma.pasivoReal : 0, con = n => Math.round(R.mediaDados(n, t => prob(n ? t + pas : 0))); let n = 0;
  if (!tipo) return [];
  if (a.type === "activo") n = tipo === "chaff" ? s.cmc : s.cmb;
  else if (s.estructura.contramedidas.roto) return [];
  else if (s.anj) n = misil && s.rasgos.includes("huidizo") ? 2 : 1;
  else if (s[tipo].value > 0) {
    const L = Array.from({ length: s[tipo].value + 1 }, (_, i) => con(i)); let bot = 0; while (bot < L.length - 1 && L[bot] - L[bot + 1] >= (misil ? 10 : 18)) bot++;      // un bot gasta mientras cada unidad compense
    const r = await N.pedir(a, { titulo: tipo === "chaff" ? "Lanzar Chaff" : "Lanzar Bengalas", icono: "fa-solid fa-burst", fx, bot: { id: String(bot) }, html: `<p><b>${N.esc(motivo)}</b></p><p>${misil ? "Te alcanza" : "Lo consigue"} con un <b>${L[0]} %</b>. Cada unidad suma 1d6 a su Penalizador${pas ? `, y la primera añade tu Bonificador Pasivo de Maniobra (${pas})` : ""}.</p><p class="pista">Tienes ${s[tipo].value}. El porcentaje de cada opción es la media de la tirada.</p>`,
      opciones: [...L.slice(1).map((p, i) => ({ id: String(i + 1), nombre: `${i + 1} ${i ? "unidades" : "unidad"}: ${p} %`, icono: "fa-solid fa-burst" })), { id: "0", nombre: `No usar: ${L[0]} %`, icono: "fa-solid fa-xmark" }] });
    n = Math.max(0, Math.min(s[tipo].value, +r?.id || 0));
  }
  if (!n) return [];
  let t = await N.dados(`${n}d6`); const jug = a.type === "caza" && !s.anj;
  await N.tarjeta({ actor: a, titulo: tipo === "chaff" ? "Chaff" : "Bengalas", sub: `${n} ${n === 1 ? "unidad" : "unidades"}: ${t.caras.join(", ")}`, dado: t.total, rolls: [t.roll], fx: N.fx(tipo, o, null, { n, texto: `${tipo === "chaff" ? "Chaff" : "Bengalas"} +${t.total}` }) });
  if (jug) {
    const e = N.talento(a, "esquiva");
    if (e && !(N.esBot(a) && t.total > 3 * n) && await N.confirmar(a, "Esquiva", `<p>Las Contramedidas suman ${t.total}: ${misil ? "te alcanza" : "lo consigue"} con un ${prob(t.total + pas)} %. ¿Repetir la tirada con el talento Esquiva?</p>`, "Repetir", "Mantener")) { await N.escribir(e, { "system.talentoUsado": true }); t = await N.dados(`${n}d6`); await N.tarjeta({ actor: a, titulo: "Esquiva", sub: t.caras.join(", "), dado: t.total, rolls: [t.roll] }); }
    const gasto = N.insignia(a, "superviviente") ? t.caras.filter(c => c !== 1).length : n;
    await N.escribir(a, { [`system.${tipo}.value`]: s[tipo].value - gasto });
  }
  return [{ t: `Contramedidas (${n}d6)`, v: t.total }, ...(pas ? [{ t: "Bonificador Pasivo de Maniobra del blanco", v: pas }] : [])];
}

/* --- Radar (p. 19-20) --- */
function estadoRadar(d, o) {
  const z = N.zonasDe(o), s = T(o), c = o.actor.type === "caza";
  return R.modRadar({ blanco: { alt: s.alt, peligroso: z.peligroso, radar: c ? s.radar.encendido && s.atributos.ra.valor > 0 : undefined, furtivo: c && s.capacidades.furtivo.tiene }, caza: { alt: T(d).alt }, escena: N.condiciones(d.parent) });
}
export const alcanceDe = item => ALCANCE[item.system.a] || G.PULGADAS.MISIL;
export const enVista = (d, o) => T(d).capacidades?.sensores.tiene || G.enFrontal(N.pieza(d), N.pieza(o));
export function impedimentoFijar(d, o) {
  const s = T(d);
  if (d.actor.type !== "caza" || !s.atributos.ra.valor) return "Este caza no cuenta con radar.";
  if (s.estructura.radar.roto) return "El Sistema de Radar está dañado.";
  if (!s.radar.encendido) return "El radar está apagado.";
  if (s.radar.objetivos.includes(o.uuid)) return "El blanco ya está fijado.";
  if (s.radar.objetivos.length >= s.maxFijados) return `El radar solo mantiene ${s.maxFijados} ${s.maxFijados === 1 ? "blanco" : "blancos"}.`;
  return enVista(d, o) ? "" : "El blanco no está en los 180º frontales.";
}
const probRadar = (d, m) => v => pronostico(d.actor, ["ra"], [...m.pen, { v }], R.suma(m.bono));
export const pronosticoFijar = (d, o) => probRadar(d, estadoRadar(d, o))(0);
export async function fijar(d, o) {
  if (!puedeActuar(d)) return; const m = impedimentoFijar(d, o); if (m) return N.aviso(m);
  const mod = estadoRadar(d, o), cm = await contramedidas(o, "chaff", { misil: false, motivo: `${nombre(d)} intenta fijar a ${nombre(o)} en su radar.`, prob: probRadar(d, mod), fx: N.fx("amenaza", d, o) });
  const r = await chequear(d.actor, { titulo: `Fijar a ${nombre(o)}`, ks: ["ra"], pen: [...mod.pen, ...cm], bono: mod.bono, repetir: repeticionTalento(d.actor, "rastreo"), obligado: true, fx: q => N.fx("fijar", d, o, { ok: q.exito, texto: q.exito ? "Fijado" : "Sin fijar" }) });
  await gastar(d);
  if (r?.exito) { await poner(d, { "system.radar.objetivos": [...T(d).radar.objetivos, o.uuid] }); }
  return r?.exito;
}
export const soltarBlanco = (actor, uuid) => actor.update({ "system.radar.objetivos": actor.system.radar.objetivos.filter(u => u !== uuid) });
export async function conmutarRadar(d) {
  if (!T(d).atributos.ra.valor) return N.aviso("Este caza no cuenta con radar.");
  if (!puedeActuar(d)) return; const on = !T(d).radar.encendido;
  await poner(d, { "system.radar.encendido": on, ...(on ? {} : { "system.radar.objetivos": [] }) }); await gastar(d);
  return N.tarjeta({ actor: d.actor, titulo: on ? "Radar encendido" : "Radar apagado", sub: on ? "Puede volver a fijar blancos." : "Pierde los blancos fijados. Penalizador de 2 a quien intente fijarle." });
}
export const impedimentoBuscar = d => impedimentoActuar(d) || (N.pvp() ? "En PvP no hay Refuerzos." : !T(d).atributos.ra.valor || !T(d).radar.encendido || T(d).estructura.radar.roto ? "El radar no está operativo." : "");
export async function buscar(d) {
  const m = impedimentoBuscar(d); if (m) return N.aviso(m);
  const { entradaRefuerzo, proximoRefuerzo } = await import("./mision.mjs"); let n = proximoRefuerzo(d.parent);
  if (n === 0) return N.aviso("Esta Misión ya no espera más Refuerzos.");
  if (n === null) { const r = await N.pedir(d.actor, { titulo: "Búsqueda de Radar", html: `<label class="campo">Rondas que faltan para los Refuerzos <input type="number" name="n" min="1" max="8" value="1" autofocus></label>`, opciones: [{ id: "si", nombre: "Buscar", icono: "fa-solid fa-satellite-dish" }] }); if (!r) return; n = Math.max(1, +r.n || 1); }
  const c = N.condiciones(d.parent), q = await chequear(d.actor, { titulo: "Búsqueda de Radar", ks: ["ra"], pen: [{ t: `${n} ${n === 1 ? "Ronda" : "Rondas"} x 2`, v: n * 2 }, ...(c.radar ? [{ t: "Interferencia en Radar", v: c.radar }] : [])] });
  if (!q) return; await gastar(d); if (!q.exito) return;
  const e = await entradaRefuerzo(d.parent); await N.gm("localizar", { escena: d.parent.id, dato: { caza: d.uuid, x: e.x, y: e.y, nombre: e.nombre } });
  return N.tarjeta({ actor: d.actor, titulo: "Refuerzo localizado", sub: `Entrará por el borde ${e.nombre}, punto ${e.punto}.`, texto: "Al aparecer quedará fijado en el radar de este caza si tiene una ranura libre, aunque esté fuera de sus 180º frontales.", tono: "exito" });
}
export async function datalink(d, o, uuid) {
  if (!puedeActuar(d)) return;
  if (!o || o.actor?.type !== "caza" || N.rival(d, o) || o.id === d.id) return N.aviso("Marca como objetivo a un caza aliado para compartir el blanco.");
  const s = T(o); if (s.radar.objetivos.includes(uuid)) return N.aviso("Ese aliado ya tiene fijado el blanco."); if (s.radar.objetivos.length >= s.maxFijados) return N.aviso("El aliado no tiene ranuras de Radar libres.");
  await poner(o, { "system.radar.objetivos": [...s.radar.objetivos, uuid] }); await gastar(d);
  return N.tarjeta({ actor: d.actor, titulo: "Data Link", sub: `${nombre(o)} recibe el blanco ${fromUuidSync(uuid)?.name ?? ""}.`, fx: N.fx("enlace", d, o), tono: "exito" });
}
export async function eyectar(d) {
  if (N.pvp()) return N.aviso("La Eyección está inhabilitada en los Enfrentamientos PvP.");
  if (!puedeActuar(d) || !await N.confirmar(d.actor, "Eyección", `<p>El caza se pierde y el piloto queda «Armado y preparado».</p>`, "Eyectarse", "Seguir a bordo")) return;
  await gastar(d); const p = N.pilotoDe(d.actor); if (p) await N.escribir(p, { "system.eyectado": true }); return derribar(d, "Eyección");
}
export async function ordenRadio(d, o) {
  if (!puedeActuar(d)) return;
  if (!o || N.rival(d, o) || !(o.actor.type === "activo" || o.actor.system.anj)) return N.aviso("Marca como objetivo a un ANJ aliado.");
  const r = await N.pedir(d.actor, { titulo: `Orden a ${nombre(o)}`, html: `<label class="campo">Objetivo <select name="tipo">${Object.entries(R.OBJETIVOS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>`, opciones: [{ id: "si", nombre: "Transmitir", icono: "fa-solid fa-tower-broadcast" }] });
  if (!r) return; await poner(o, { "system.objetivo.tipo": r.tipo }); await gastar(d);
  return N.tarjeta({ actor: d.actor, titulo: "Orden de Radio", sub: `${nombre(o)}: ${R.OBJETIVOS[r.tipo]} durante la siguiente Ronda.`, fx: N.fx("enlace", d, o) });
}

/* --- Guerra Electrónica (p. 31) --- */
export async function guerraElectronica(d, pod, o) {
  if (!puedeActuar(d)) return; const nota = { titulo: `POD ${pod.toUpperCase()}`, actor: d.actor };
  if (pod === "ewsd") { await poner(d, { "system.turno.ewsd": true }); await gastar(d); return N.tarjeta({ ...nota, fx: N.fx("onda", d, null, { mm: 15 }), sub: "+3 al Penalizador de los misiles que le lancen hasta la siguiente Fase de Cabina." }); }
  if (pod === "ews") { const p = N.pieza(d), L = N.enemigos(d).filter(e => G.distancia(p, N.pieza(e)) <= G.PULGADAS.VN3); for (const e of L) await poner(e, { "system.turno.ews": true }); await gastar(d); return N.tarjeta({ ...nota, fx: N.fx("onda", d, null, { mm: G.PULGADAS.VN3 }), sub: L.length ? `Penalizador de 2 hasta fin de Ronda: ${L.map(nombre).join(", ")}.` : "Ningún enemigo dentro de VN 3." }); }
  if (!o) return N.aviso("Marca a un enemigo como objetivo.");
  if (!enVista(d, o)) return N.aviso("El enemigo no está en los 180º frontales.");
  const mod = estadoRadar(d, o), cm = await contramedidas(o, "chaff", { misil: false, motivo: `${nombre(d)} emplea un POD EWD contra ${nombre(o)}.`, prob: probRadar(d, mod), fx: N.fx("amenaza", d, o) });
  const r = await chequear(d.actor, { titulo: `EWD contra ${nombre(o)}`, ks: ["ra"], pen: [...mod.pen, ...cm], bono: mod.bono, obligado: true, fx: q => N.fx("haz", d, o, { ok: q.exito, texto: q.exito ? "Interferido" : "Sin efecto" }) }); await gastar(d);
  if (r?.exito) { await poner(o, { "system.turno.ewd": true }); return N.tarjeta({ ...nota, sub: `${nombre(o)}: Penalizador de 4 a Radar y Aviónica hasta la siguiente Fase de Cabina.`, tono: "exito" }); }
}

/* ============ Ataques ============ */
const ALCANCE = { VN3: G.PULGADAS.VN3, C: G.PULGADAS.MISIL, M: G.PULGADAS.MISIL, L: G.PULGADAS.MISIL, P: 0 };
export const conoLibre = d => d.actor.type === "activo" && !["dron", "pesado"].includes(T(d).cat);      // los ANJ que no vuelan como cazas atacan a todo su Alcance
/** Solución de tiro: {motivo, d, larga, dentro, pen} */
export function solucion(d, arma, o) {
  const p = N.pieza(d), q = N.pieza(o), libre = conoLibre(d), c = libre ? { dentro: true, d: G.distancia(p, q) } : G.enCono(p, q), s = T(o), tierra = T(d).alt === 0;
  let alcance = ALCANCE[arma.a] ?? 0; if (tierra && s.alt === 3) alcance *= 2 / 3;                        // p. 43: los ANJ en tierra pierden la última fracción contra Alt 3
  const motivo = R.impedimento({ arma, tirador: { alt: T(d).alt, tierra }, blanco: { alt: s.alt }, d: c.d, dentro: c.dentro, conoLibre: libre, fijado: T(d).radar?.objetivos.includes(o.uuid), alcance, misilRecta: G.PULGADAS.MISIL });
  const larga = ["C", "VN3"].includes(arma.a) && c.d > (ALCANCE[arma.a] * 2) / 3, arena = N.condiciones(d.parent).arena === "violenta" && larga && s.alt === 0;
  return { motivo: motivo || (arena ? "Tormenta violenta: no se puede disparar a tierra a Larga Distancia." : ""), d: c.d, dentro: c.dentro, larga, pen: penalizadores(d, arma, o, larga) };
}
function penalizadores(d, arma, o, larga) {
  const zo = N.zonasDe(o), zd = N.zonasDe(d), s = T(o), misil = arma.tipo !== "canon", t = s.turno;
  return [...R.modDisparo({ g: arma.g, larga, escena: N.condiciones(d.parent), tirador: { turbulencias: zd.turbulencias, tierra: T(d).alt === 0 }, blanco: { vn: s.vn, alt: s.alt, cobertura: zo.cobertura || (N.condiciones(d.parent).arena === "leve" && s.alt === 0), nubes: zo.nubes, furtivo: o.actor.type === "caza" && s.capacidades.furtivo.tiene } }),
    ...(t.defensa ? [{ t: "Maniobra evasiva del blanco", v: t.defensa }] : []), ...(misil && t.ewsd ? [{ t: "POD EWSD", v: 3 }] : []), ...(misil && N.insignia(o.actor, "bailarin") ? [{ t: "Insignia Bailarín", v: 1 }] : [])];
}
/** Solución de tiro con su probabilidad, antes de Contramedidas. La usan la hoja, la barra de cabina y los bots */
export function tiro(d, item, o) {
  const w = item.system, s = solucion(d, w, o), motivo = T(o).cat === "zona" && w.categoria !== "canon" ? "Solo el Cañón afecta a los Marcadores de Zona." : s.motivo;
  return { ...s, motivo, prob: motivo ? null : pronostico(d.actor, ["av"], s.pen, 0, bonosArma(d.actor, w.categoria), { sinPasivo: sinPasivo(d, w.categoria, o) }) };
}
export const sinConsumo = d => esAuto(d.actor);
const bonosArma = (a, cat) => [...(cat === "canon" && N.insignia(a, "duelista") ? [{ t: "Insignia Duelista", v: 1 }] : []), ...(cat === "bvr" && N.insignia(a, "francotirador") ? [{ t: "Insignia Francotirador", v: 1 }] : [])];
const sinPasivo = (d, cat, o) => d.actor.type === "caza" && cat === "canon" && !T(d).radar.objetivos.includes(o.uuid);
export const atacar = conCierre(async function (d, item, o) {
  const arma = item.system, cat = arma.categoria, auto = esAuto(d.actor);
  if (cat === "pod") return guerraElectronica(d, arma.pod, o);
  if (cat === "bomba") return N.aviso("Las bombas guiadas se sueltan al sobrevolar el blanco en la Fase de Movimiento.");
  if (!o?.actor) return N.aviso("Elige un blanco en la barra de cabina, o márcalo con la tecla T sobre la ficha enemiga.");
  if (!N.rival(d, o)) return N.aviso("El blanco no es enemigo.");
  if (d.actor.type === "caza" && !puedeActuar(d, cat)) return;
  if (!auto && arma.quedan < 1) return N.aviso(`No quedan Unidades de ${item.name}.`);
  if (T(o).cat === "zona" && cat !== "canon") return N.aviso("Los Marcadores de Zona solo pueden dispararse con el Cañón.");
  const s = solucion(d, arma, o); if (s.motivo) return N.aviso(s.motivo);
  Vista.cono(d, ALCANCE[arma.a], 2500);
  if (d.actor.type === "caza") { await gastar(d, cat); if (!auto) await item.update({ "system.usadas": arma.usadas + 1 }); }
  if (cat === "bvr") return lanzarMisil(d, item, o);
  if (N.pvp() && o.actor.type === "caza" && !T(o).turno.actuado && G.distanciaFrontal(N.pieza(d), N.pieza(o)) <= G.PULGADAS.MISIL) { await poner(o, { "system.turno.respuesta": d.uuid }); await N.tarjeta({ actor: o.actor, titulo: "Ataque simultáneo", sub: `${nombre(o)} puede responder al ataque de ${nombre(d)} si se dan las condiciones, aunque le Derriben.` }); }
  return resolver(d, { ...arma, nombre: item.name, categoria: cat }, o, s.pen);
});
/** Resolución de Ataques (p. 25-26) */
async function resolver(d, arma, o, pen) {
  const a = d.actor, auto = esAuto(a), misil = arma.tipo !== "canon", cat = arma.categoria;
  if (misil) pen = [...pen, ...await contramedidas(o, arma.a === "P" ? null : R.contramedida(arma.g), { semiactivo: arma.g === "SA", motivo: `${nombre(d)} ataca a ${nombre(o)} con ${arma.nombre}.`, prob: v => pronostico(a, ["av"], [...pen, { v }], 0, bonosArma(a, cat)), fx: N.fx("amenaza", d, o) })];
  const opc = { titulo: `${arma.nombre} contra ${nombre(o)}`, ks: ["av"], pen, mas: bonosArma(a, cat), sinPasivo: sinPasivo(d, cat, o), repetir: repeticionTalento(a, "conviccion"), obligado: true, fx: q => N.fx(cat === "bvr" ? "texto" : cat === "canon" ? "canon" : "misil", d, o, { ok: q.exito, texto: q.exito ? "" : "Falla" }) };
  let r = await chequear(a, opc);
  if (r.exito && auto) { const p = N.talento(o.actor, "salvacion"); if (p && await N.confirmar(o.actor, "Salvación", `<p>${N.esc(nombre(d))} ha impactado. ¿Obligarle a repetir la tirada?</p>`, "Repetir", "No usar")) { await N.escribir(p, { "system.talentoUsado": true }); r = await chequear(a, opc); } }
  if (cat !== "bvr") await N.esperar(900);                                     // que el disparo llegue antes que su Daño
  await alEncuentro(o, d);
  if (!r.exito) return false;
  let n = arma.d + (r.critico && !auto ? 1 : 0) + (N.insignia(a, "as") ? 1 : 0);
  const p = N.talento(a, "destruccion"); if (p && !auto && await N.confirmar(a, "Destrucción", "<p>Impacto. ¿Sumar 1d6 al Daño con el talento Destrucción?</p>", "Sumar 1d6", "No usar")) { await N.escribir(p, { "system.talentoUsado": true }); n++; }
  await danar(o, { dados: n, atacante: d, arma, origen: arma.nombre }); return true;
}
async function alEncuentro(o, d) { const s = T(o); if (o.actor.type === "caza" && s.anj && !s.alEncuentro && !s.rasgos.includes("obstinado")) await poner(o, { "system.alEncuentro": d.uuid }); }

/* --- Misiles de Medio y Largo Alcance (p. 24-27) --- */
async function lanzarMisil(d, item, o) {
  const p = N.pieza(d), q = N.pieza(o), f = G.frontal(p), h = p.h + Math.max(-G.CONO, Math.min(G.CONO, G.norm(G.rumbo(f, q) - p.h))), arma = item.system;
  const ini = { x: f.x, y: f.y, h, w: 0, l: 0 }, t = G.plantilla("misil", "recta"), fin = G.poses(ini, t)[2], v = G.vec(h);
  Vista.trazo(d.parent, G.eje(ini, t), "misil", 2500);
  const doc = { parent: d.parent, width: 1, height: 1 }, pos = N.aToken(doc, { x: fin.x + v[0] * 10, y: fin.y + v[1] * 10, h });
  await N.gm("misil", { escena: d.parent.id, datos: { name: `${item.name} (${arma.a === "M" ? "Medio" : "Largo"} Alcance)`, ...pos, width: 1, height: 1, texture: { src: `systems/${N.ID}/assets/fichas/misil-${T(d).bando}.svg` }, displayName: 30, disposition: T(d).bando === "azul" ? 1 : -1, elevation: 0,
    flags: { [N.ID]: { misil: { atacante: d.uuid, objetivo: o.uuid, rondas: arma.a === "M" ? 1 : 2, movido: false, arma: { nombre: item.name, tipo: arma.tipo, categoria: "bvr", g: arma.g, a: arma.a, d: arma.d } } } } } });
  await alEncuentro(o, d);
  return N.tarjeta({ actor: d.actor, titulo: "Misil en rumbo", fx: N.fx("lanzamiento", d), sub: `${item.name} hacia ${nombre(o)}. Volará ${arma.a === "M" ? "1 Ronda" : "2 Rondas"}${arma.g === "SA" ? " y necesita que el blanco siga dentro del Cono de Ataque" : ""}.` });
}
/** Elige la PR de Misil: la decide el atacante; en ANJ se toma la que impacta o la que más se acerca */
async function planMisil(m, ejesBlanco, finBlanco) {
  const f = N.misilDe(m), at = await fromUuid(f.atacante), o = await fromUuid(f.objetivo), p = N.pieza(m);
  if (f.arma.g === "SA" && (!at?.actor || at.actor.system.estado === "derribado" || !G.enCono(N.pieza(at), N.pieza(o)).dentro)) {
    await N.gm("retirar", { uuid: m.uuid }); await N.tarjeta({ actor: at?.actor, titulo: "Misil Semiactivo inoperativo", sub: "El blanco no está dentro del Cono de Ataque del caza que lo guía.", tono: "fallo" }); return null;
  }
  const op = G.todas("misil").map(x => { const eje = G.eje(p, x.tpl, x.lado), pos = G.poses(p, x.tpl, x.lado); return { ...x, pos, fr: G.fraccionImpacto(eje, ejesBlanco), eje, d: G.dist(pos[2], finBlanco) + Math.abs(G.norm(G.rumbo(pos[2], finBlanco) - pos[2].h)) }; });
  op.sort((a, b) => (a.fr || 9) - (b.fr || 9) || a.d - b.d); let el = op[0];
  if (at?.actor && !esAuto(at.actor) && !N.ajuste("misilAuto")) {
    const n = x => `${{ recta: "Recta", suave: "Suave", cerrada: "Cerrada" }[x.tpl.id]}${x.tpl.id === "recta" ? "" : x.lado < 0 ? " izquierda" : " derecha"}${x.fr ? ` (coincide en la fracción ${x.fr})` : ""}`;
    const r = await N.pedir(at.actor, { titulo: `Guiar ${f.arma.nombre}`, html: `<label class="campo">Plantilla de Rumbo de Misil <select name="i">${op.map((x, i) => `<option value="${i}">${n(x)}</option>`).join("")}</select></label>`, opciones: [{ id: "si", nombre: "Mover misil", icono: "fa-solid fa-rocket" }] });
    if (r) el = op[+r.i] ?? el;
  }
  return { m, at, ...el };
}
async function cerrarMisil(pl, o) {
  const f = N.misilDe(pl.m); if (!f) return;
  if (pl.fr && T(o).estado !== "derribado" && pl.at?.actor) { await N.gm("retirar", { uuid: pl.m.uuid }); return resolver(pl.at, f.arma, o, penalizadores(pl.at, f.arma, o, false)); }
  if (f.rondas <= 1) { await N.gm("retirar", { uuid: pl.m.uuid }); return N.tarjeta({ actor: pl.at?.actor, titulo: "Misil sin combustible", sub: `${f.arma.nombre} se retira del juego.`, tono: "fallo" }); }
  return N.escribir(pl.m, { [`flags.${N.ID}.misil`]: { ...f, rondas: f.rondas - 1, movido: true } });
}
/** Para un caza perseguido: fracción (1 a 3) en la que un misil puede coincidir con su recorrido, o 0 si los esquiva todos */
export function misilesContra(d) {
  const M = N.amenazas(d).misiles.filter(m => !N.misilDe(m).movido).flatMap(m => G.todas("misil").map(x => G.eje(N.pieza(m), x.tpl, x.lado)));
  return ejes => M.reduce((n, e) => { const f = G.fraccionImpacto(e, ejes); return f && (!n || f < n) ? f : n; }, 0);
}
/** Misiles cuyo blanco no se ha movido en la fase */
export async function misilesPendientes(escena) {
  for (const m of N.misiles(escena).filter(m => !N.misilDe(m).movido)) {
    const o = await fromUuid(N.misilDe(m).objetivo); if (!o?.actor || o.actor.system.estado === "derribado") { await N.gm("retirar", { uuid: m.uuid }); continue; }
    const p = N.pieza(o), quieto = [0, 1, 2].map(() => [{ x: p.x - 5, y: p.y }, { x: p.x + 5, y: p.y }]), pl = await planMisil(m, quieto, p); if (!pl) continue;
    await recorrer([{ d: m, tr: G.trayecto(N.pieza(m), pl.tpl, pl.lado).slice(0, pl.fr || 3) }], [{ ejes: pl.eje, color: "misil" }]);
    await cerrarMisil(pl, o);
  }
}

/* ============ Daño (p. 29-30) ============ */
export async function danar(o, { dados, atacante = null, arma = null, origen = "Daño" }) {
  const a = o.actor, s = a.system; let n = dados, bl = 0;
  if (a.type === "caza") { bl = Math.min(s.blindaje.value, n); n -= bl; if (bl) await N.escribir(a, { "system.blindaje.value": s.blindaje.value - bl }); }
  if (n < 1) return N.tarjeta({ actor: a, titulo: `Impacto: ${origen}`, sub: `El Blindaje absorbe los ${dados} dados.`, fx: N.fx("impacto", o, null, { nivel: 0, texto: "Blindaje" }), tono: "neutro" });
  const t = await N.dados(`${n}d6`), mod = (arma?.tipo === "canon" && N.insignia(atacante?.actor, "canonero") ? 1 : 0) - (N.insignia(a, "veterano") ? 1 : 0), caras = t.caras.map(c => c + mod);
  if (a.type === "activo") {
    const d = R.danoActivo(caras);
    if (s.cat === "zona") { if (d && atacante) await N.escribir(a, { "system.bando": T(atacante).bando }); return N.tarjeta({ actor: a, titulo: "Marcador de Zona", fx: N.fx("impacto", o, null, { nivel: 1, texto: d ? "Zona tomada" : "Sin efecto" }), sub: `Dados: ${caras.join(", ")}`, dado: d, rolls: [t.roll], resultado: d ? `Pasa al bando ${T(atacante).bando}` : "Sin efecto", tono: d ? "exito" : "neutro" }); }
    const total = s.estr.value + d; await N.escribir(a, { "system.estr.value": Math.min(s.estr.max, total) });
    await N.tarjeta({ actor: a, titulo: `Impacto: ${origen}`, fx: N.fx(total >= s.estr.max ? "derribo" : "impacto", o, null, { nivel: d ? 2 : 1, texto: total >= s.estr.max ? "Destruido" : d ? `Estructura -${d}` : "Sin daño" }), sub: `Dados: ${caras.join(", ")}`, dado: d, rolls: [t.roll], resultado: total >= s.estr.max ? "Destruido" : `Estructura ${Math.max(0, s.estr.max - total)} de ${s.estr.max}`, tono: total >= s.estr.max ? "critico" : d ? "exito" : "neutro" });
    if (total >= s.estr.max) await retirarFicha(o); return;
  }
  const res = caras.map(R.danoCaza);
  await N.tarjeta({ actor: a, titulo: `Impacto: ${origen}`, fx: N.fx("impacto", o, null, { nivel: res.includes("catastrofico") ? 3 : res.includes("estructural") ? 2 : 1, texto: res.some(x => x !== "nada") ? "" : "Sin daño" }), sub: `${bl ? `Blindaje resta ${bl}. ` : ""}Dados: ${caras.join(", ")}`, dado: n, rolls: [t.roll], resultado: res.includes("catastrofico") ? "Daño Catastrófico" : res.includes("estructural") ? `Daño Estructural${res.filter(x => x === "estructural").length > 1 ? ` x${res.filter(x => x === "estructural").length}` : ""}` : "Sin consecuencias", tono: res.includes("catastrofico") ? "critico" : res.includes("estructural") ? "fallo" : "neutro" });
  if (res.includes("catastrofico")) return derribar(o, "Daño Catastrófico", atacante);
  for (const x of res) if (x === "estructural" && T(o).estado !== "derribado") await danoEstructural(o, atacante);
}
export async function danoEstructural(o, atacante = null, forzado = null) {
  const a = o.actor, s = a.system, t = forzado ? null : await N.dados("1d6"), sis = forzado ? R.SISTEMAS.find(x => x.id === forzado) : R.SISTEMAS[t.total - 1];
  const previos = Object.fromEntries(R.SISTEMAS.map(x => [x.id, s.estructura[x.id].n])), cae = R.derriboEstructural(previos, sis.id, s.capacidades.auxiliares.tiene);
  await N.escribir(a, { [`system.estructura.${sis.id}.n`]: s.estructura[sis.id].n + 1 });
  await N.tarjeta({ actor: a, titulo: `Daño Estructural: ${sis.nombre}`, fx: N.fx("texto", o, null, { texto: sis.nombre }), sub: sis.atr ? `${R.ATR[sis.atr]}: Penalizador de ${s.atributos[sis.atr].p} y sin Bonificador Pasivo.` : "Efecto especial.", dado: t?.total, rolls: t ? [t.roll] : [], tono: "fallo" });
  if (cae) return derribar(o, s.capacidades.auxiliares.tiene ? "Mismo Daño Estructural por segunda vez" : "Segundo Daño Estructural", atacante);
  if (sis.atr) {
    const r = await chequear(a, { titulo: `Resistir daño en ${sis.nombre}`, ks: [sis.atr], auto: true, repetir: !s.anj && s.capacidades.auxiliares.tiene && !s.capacidades.auxiliares.usado ? [{ nombre: "Sistemas Auxiliares", si: () => !a.system.capacidades.auxiliares.usado, pagar: () => N.escribir(a, { "system.capacidades.auxiliares.usado": true }) }] : [] });
    if (r.exito) return;
  }
  const x = { [`system.estructura.${sis.id}.roto`]: true };
  if (sis.id === "motor") { const vn = a.system.vn - 2; x["system.vn"] = 1; if (vn < 1 && a.system.estado === "vuelo") x["system.estado"] = "perdida"; }
  if (sis.id === "control") x["system.estado"] = "barrena";
  if (sis.id === "compresores") x["system.alt"] = 1;
  if (sis.id === "radar") x["system.radar.objetivos"] = [];
  await N.escribir(a, x); let extra = "";
  if (sis.id === "armas") { const L = a.items.filter(i => i.type === "arma" && !i.system.perdida).map(i => ({ i, r: Math.random() })).sort((p, q) => p.r - q.r).slice(0, 2).map(p => p.i); for (const i of L) await N.escribir(i, { "system.perdida": true }); extra = L.length ? ` Se pierden: ${L.map(i => i.name).join(" y ")}.` : ""; }
  await N.tarjeta({ actor: a, titulo: `${sis.nombre} inutilizado`, fx: N.fx("texto", o, null, { texto: "Inutilizado" }), sub: sis.efecto + extra, tono: "critico" });
}
async function retirarFicha(o) {
  if (o.documentName !== "Token") return;
  await N.escribir(o, { alpha: 0.3 });
  for (const d of o.parent.tokens.filter(t => t.actor?.type === "caza" && t.actor.system.radar.objetivos.includes(o.uuid))) await poner(d, { "system.radar.objetivos": T(d).radar.objetivos.filter(u => u !== o.uuid) });
}
export async function derribar(o, motivo, atacante = null) {
  const a = o.actor; if (a.type !== "caza") return;
  await N.escribir(a, { "system.estado": "derribado", "system.bombas": [] }); const p = N.pilotoDe(a); if (p) await N.escribir(p, { "system.derribado": true });
  if (atacante && !esAuto(atacante.actor)) { const q = N.pilotoDe(atacante.actor); if (q) await N.escribir(q, { "system.derribos": q.system.derribos + 1 }); }
  await retirarFicha(o); await N.tarjeta({ actor: a, titulo: `${o.name} Derribado`, sub: motivo, fx: N.fx("derribo", o, null, { texto: "Derribado" }), tono: "critico" });
  const quedan = b => N.fichas(o.parent).filter(d => d.actor.type === "caza" && T(d).bando === b).length;
  if (N.pvp() && N.combate() && ["azul", "rojo"].includes(a.system.bando) && !quedan(a.system.bando)) await N.tarjeta({ titulo: "Supremacía Aérea", sub: `El bando ${a.system.bando === "azul" ? "rojo" : "azul"} suma 5 PV (máximo 30) y el rival resta 5 (mínimo 0). La partida acaba al concluir la Ronda.`, tono: "critico" });
}
