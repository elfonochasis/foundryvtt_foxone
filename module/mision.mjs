/* Secuencia de Ronda, despliegue, refuerzos, zonas y generador de Batalla Libre */
import { ACTIVOS, AREAS, bordesTapete, datosEscena, enTapete, CAZAS, ESCENARIOS, MISIONES, OPOSICION } from "./contenido.mjs";
import * as G from "./geometria.mjs";
import * as R from "./reglas.mjs";
import * as N from "./nucleo.mjs";
import { misilesPendientes } from "./juego.mjs";
import { t as tr } from "./i18n.mjs";
const { ID } = N;

export const fichaSrc = (actor, bando = actor.system.bando) => { const s = actor.system, t = bando === "rojo" ? "roja" : bando === "gris" ? "gris" : "azul"; return `systems/${ID}/assets/fichas/${actor.type === "caza" ? `caza-${R.letra(s.clase || "C").toLowerCase()}` : actor.getFlag(ID, "icono") ?? "instalacion"}-${t}.svg`; };

/* ============ Ronda ============ */
const TURNO0 = { movido: false, actuado: false, ews: false }, TURNO_CAZA = { ...TURNO0, pa: 0, ataques: 0, categoria: "", extraPA: false, sinPA: false, sinNaranja: false, defensa: 0, avPen: 0, predestinado: false, respuesta: "", enCurso: false };
export async function iniciar() {
  if (!canvas.scene) return N.aviso(tr("fox-one.UI.AbreUnaEscenaAntesDeEmpezar"));
  const F = N.fichas(canvas.scene); if (!F.length) return N.aviso(tr("fox-one.UI.ColocaLasFichasEnLaEscena"));
  const c = game.combat ?? await Combat.implementation.create({ scene: canvas.scene.id, active: true }), faltan = F.filter(d => !c.combatants.some(x => x.tokenId === d.id));
  if (faltan.length) await c.createEmbeddedDocuments("Combatant", faltan.map(d => ({ tokenId: d.id, sceneId: canvas.scene.id, actorId: d.actorId, initiative: 0 })));
  await enTransicion(c, async () => {
    await limpiar(canvas.scene, true); await canvas.scene.setFlag(ID, "localizados", []); await c.setFlag(ID, "fase", "movimiento"); if (!c.started) await c.startCombat();
    if (N.pvp()) await iniciativa(c);
    await inicioRonda(1);
  });
}
/** Mientras se prepara una fase nadie juega solo: el piloto automático espera a que acabe */
async function enTransicion(c, fn) { await c.setFlag(ID, "transicion", true); try { return await fn(); } finally { await c.setFlag(ID, "transicion", false); } }
async function iniciativa(c) {
  const a = await N.dados("1d20"); let b = await N.dados("1d20"); while (b.total === a.total) b = await N.dados("1d20");
  const gana = a.total > b.total ? "azul" : "rojo"; await c.setFlag(ID, "iniciativaImpar", gana);
  await N.tarjeta({ titulo: tr("fox-one.UI.Iniciativa"), sub: tr("fox-one.UI.AzulTotalRojoTotal2", { total: a.total, total2: b.total }), resultado: tr("fox-one.UI.ElBandoGanaEligeColorY", { gana }), texto: tr("fox-one.UI.SeAsignaAlGanadorCambialoEn"), rolls: [a.roll, b.roll] });
}
async function limpiar(escena, todo = false) {
  for (const d of escena.tokens.filter(t => t.actor && ["caza", "activo"].includes(t.actor.type))) await d.actor.update({ "system.turno": { ...(d.actor.type === "caza" ? TURNO_CAZA : TURNO0), ...(todo ? { ewd: false, ...(d.actor.type === "caza" ? { ewsd: false } : {}) } : {}) } });
  for (const m of N.misiles(escena)) await m.update({ [`flags.${ID}.misil.movido`]: false });
}
/** Rondas hasta los próximos Refuerzos de la Misión, 0 si no quedan, null si no hay Misión */
export function proximoRefuerzo(e) {
  const c = N.condiciones(e), m = MISIONES[c.mision], r = N.combate()?.round ?? 0; if (!m) return null;
  const R_ = Object.entries(m.ref).filter(([k, L]) => +k > r && (Array.isArray(L) ? L : L[c.dificultad] ?? []).some(x => !x.endsWith("*"))).map(([k]) => +k - r); return R_.length ? Math.min(...R_) : 0;
}
/** Última Ronda de la partida, o 0 si no tiene límite */
const ultimaRonda = e => { const m = MISIONES[N.condiciones(e).mision]; return m ? (m.libre ? 7 : { silent: 7, broadsword: 8 }[N.condiciones(e).mision] ?? 0) : N.pvp() ? 6 : 0; };
/** ¿Puede avanzar la Fase sin el Director? No al final de la partida ni cuando un bando se queda sin nada que mover */
export function puedeSeguir(e) {
  const F = N.fichas(e), u = ultimaRonda(e); if (N.fase() === "cabina" && u && N.combate().round >= u) return false;
  return F.some(d => rolDe(d) === "jugador") && ["azul", "rojo"].every(b => F.some(d => d.actor.system.bando === b));
}
export async function avanzar({ auto = false } = {}) {
  const c = N.combate(); if (!c) return iniciar();
  const escena = canvas.scene, f = N.fase(), F = N.fichas(escena), pend = F.filter(d => !N.pvp() || d.actor.type === "caza").filter(d => f === "movimiento" ? !d.actor.system.turno.movido && (d.actor.type === "caza" || d.actor.system.movil.tiene) : !d.actor.system.turno.actuado && (d.actor.type === "caza" ? d.actor.system.paQuedan > 0 : d.actor.system.operativo));
  if (auto && pend.length) return false;
  if (pend.length && !await N.confirmar(null, tr("fox-one.UI.FaltanActivaciones"), `<p>${tr("fox-one.UI.LengthPActuadoP2", { length: pend.length, p: pend.length === 1 ? tr("fox-one.UI.ActivoNoHa") : tr("fox-one.UI.ActivosNoHan"), p2: pend.map(d => N.esc(d.name)).join(", ") })}</p>`, tr("fox-one.UI.AvanzarIgualmente"), "Volver")) return;
  await enTransicion(c, () => cambiarFase(c, escena, f)); return true;
}
async function cambiarFase(c, escena, f) {
  if (f === "movimiento") {
    await misilesPendientes(escena); await c.setFlag(ID, "fase", "cabina");
    for (const d of N.fichas(escena)) if (d.actor.system.turno.ewd || d.actor.system.turno.ewsd) await d.actor.update({ "system.turno.ewd": false, ...(d.actor.type === "caza" ? { "system.turno.ewsd": false } : {}) });
    return N.tarjeta({ titulo: tr("fox-one.UI.FaseDeCabina"), sub: tr("fox-one.UI.RondaRoundCadaCazaDisponeDe", { round: c.round }) });
  }
  await limpiar(escena); await c.setFlag(ID, "fase", "movimiento"); await c.update({ round: c.round + 1, turn: 0 }); return inicioRonda(c.round);
}
async function inicioRonda(r) {
  const e = canvas.scene, c = N.condiciones(e), m = MISIONES[c.mision], avisos = [], fin = ultimaRonda(e);
  for (const d of N.fichas(e).filter(d => d.actor.system.cat === "globo" && r > 1)) { const alt = d.actor.system.alt - 1; await d.actor.update({ "system.alt": Math.max(0, alt), "system.turno.movido": true }); if (alt <= 0) { await d.update({ hidden: true }); avisos.push(`${d.name} toca tierra.`); } }
  if (c.mision === "broadsword") for (const d of N.fichas(e).filter(d => d.getFlag(ID, "globo"))) { const alt = d.actor.system.alt - 1; await d.actor.update({ "system.alt": Math.max(0, alt), "system.turno.movido": true, "system.turno.actuado": true }); if (alt <= 0) await d.unsetFlag(ID, "globo"); }
  if (c.mision === "pathfinder") { const t = await N.dados("1d6"), k = t.total <= 3 ? "" : t.total <= 5 ? "leve" : "violenta"; await e.setFlag(ID, "condiciones", { ...c, arena: k }); avisos.push(tr("fox-one.UI.TormentaDeArenaTotalP", { total: t.total, p: k === "" ? tr("fox-one.UI.Tranquilo") : k === "leve" ? tr("fox-one.UI.CoberturaParaLosAnjEnTierra") : tr("fox-one.UI.SinDisparosATierraALarga") })); }
  if (m?.globos && r % 2 === 0 && r <= 6) { const t = await N.dados("1d6"); if (t.total >= 4) { const p = await posicionAleatoria(e); await colocar(e, "globo", { ...p, bando: "gris" }); avisos.push(tr("fox-one.UI.ApareceUnGloboDeRecompensaTotal", { total: t.total })); } }
  const ref = m?.ref[r], L = Array.isArray(ref) ? ref : ref?.[c.dificultad];
  if (L?.length) { await refuerzos(e, L, m, c, r); avisos.push(tr("fox-one.UI.RefuerzosP", { p: L.map(k => nombreDe(k.replace("*", ""), c)).join(", ") })); }
  if (N.pvp() && c.escenario === "suministros") { const libre = !N.fichas(e).some(d => d.actor.system.cat === "globo" && G.dist(N.pieza(d), centro(e)) < 20); for (let i = 0; i < 2; i++) await colocar(e, "globo", { ...(i === 0 && libre ? centro(e) : await posicionAleatoria(e)), alt: 4, bando: "gris" }); avisos.push(tr("fox-one.UI.SeColocan2GlobosAAlt")); }
  // Refuerzos y Globos entran ya activados: no cuentan como turnos de la secuencia PvE
  const cuenta = k => Object.fromEntries(["enemigo", "aliado"].map(b => [b, e.tokens.filter(d => rolDe(d) === b && d.actor.system.turno[k]).length])); await N.combate()?.setFlag(ID, "previos", { movimiento: cuenta("movido"), cabina: cuenta("actuado") });
  if (fin && r === fin) avisos.push(tr("fox-one.UI.EsLaUltimaRonda"));
  await N.tarjeta({ titulo: tr("fox-one.UI.RondaR", { r }), sub: tr("fox-one.UI.FaseDeMovimientoP", { p: N.pvp() ? `. Iniciativa: ${bandoIniciativa(r)}` : "" }), texto: avisos.map(N.esc).join("<br>") });
}
/** Papel de una ficha en la secuencia PvE */
export const rolDe = d => !["caza", "activo"].includes(d.actor?.type) ? null : d.actor.type === "caza" && !d.actor.system.anj ? "jugador" : { rojo: "enemigo", azul: "aliado" }[d.actor.system.bando] ?? null;
export const bandoIniciativa = r => { const i = N.combate()?.getFlag(ID, "iniciativaImpar") ?? "azul"; return r % 2 ? i : i === "azul" ? "rojo" : "azul"; };

/* ============ Mesa: posicionamiento ============ */
export const mesa = e => e.getFlag(ID, "mesa") ?? (() => { const d = e.dimensions, k = N.pxmm(e), l = Math.min(d.sceneWidth, d.sceneHeight) / k; return { x: d.sceneX / k, y: d.sceneY / k, lado: l }; })();
const centro = e => { const m = mesa(e); return { x: m.x + m.lado / 2, y: m.y + m.lado / 2 }; };
const dentroMesa = (m, v, eje, r = 10) => Math.max(m[eje] + r, Math.min(m[eje] + m.lado - r, v));
/** 1d6 vertical y 1d6 horizontal sobre las 6 marcas de cada borde (p. 38) */
export async function posicionAleatoria(e, r = 10) { const t = await N.dados("2d6"), m = mesa(e), p = n => (n - 1) * m.lado / 5; return { x: dentroMesa(m, m.x + p(t.caras[1]), "x", r), y: dentroMesa(m, m.y + p(t.caras[0]), "y", r), caras: t.caras }; }
const BORDES = { N: "superior", S: "inferior", O: "izquierdo", E: "derecho" };
export async function entradaRefuerzo(e) {
  const mi = MISIONES[N.condiciones(e).mision], b = mi?.bordes.length ? bordesTapete(mi) : ["N", "S", "O", "E"], borde = b[Math.floor(Math.random() * b.length)], t = await N.dados("1d6"), m = mesa(e), q = (t.total - 1) * m.lado / 5;
  const p = { N: { x: m.x + q, y: m.y }, S: { x: m.x + q, y: m.y + m.lado }, O: { x: m.x, y: m.y + q }, E: { x: m.x + m.lado, y: m.y + q } }[borde];
  return { x: dentroMesa(m, p.x, "x"), y: dentroMesa(m, p.y, "y"), nombre: BORDES[borde], punto: t.total };
}

/* ============ Fichas ============ */
const nombreDe = (k, c) => k === "caza" ? CAZAS[c.oposicion]?.nombre ?? tr("fox-one.UI.CazaDificultad", { dificultad: c.dificultad }) : (CAZAS[k] ?? ACTIVOS[k]).nombre;
async function actorDe(k) {
  const f = game.actors.find(a => a.getFlag(ID, "clave") === k && a.getFlag(ID, "plantilla")); if (f) return f;
  const pack = game.packs.get(`${ID}.${CAZAS[k] ? "cazas" : "activos"}`), idx = await pack.getIndex({ fields: [`flags.${ID}.clave`] }), i = idx.find(x => foundry.utils.getProperty(x, `flags.${ID}.clave`) === k);
  const carpeta = game.folders.find(x => x.type === "Actor" && x.getFlag(ID, "anj")) ?? await Folder.create({ name: tr("fox-one.UI.FoxOneAnj"), type: "Actor", flags: { [ID]: { anj: true } } });
  return game.actors.importFromCompendium(pack, i._id, { folder: carpeta.id, [`flags.${ID}.plantilla`]: true });
}
/** Coloca un ANJ. op: x, y (mm), h, bando, alt, rasgos */
export async function colocar(e, clave, op) {
  const a = await actorDe(clave), caza = a.type === "caza", bando = op.bando ?? "rojo", doc = { parent: e, width: a.prototypeToken.width, height: a.prototypeToken.height };
  const n = e.tokens.filter(t => t.actorId === a.id).length + 1, sys = { bando, rasgos: op.rasgos ?? [], ...(op.alt !== undefined ? { alt: op.alt } : {}), ...(caza ? { anj: !op.bot, bot: !!op.bot } : {}), ...(op.blindaje ? { blindaje: { value: a.system.blindaje.max + op.blindaje, max: a.system.blindaje.max + op.blindaje } } : {}), ...(op.turno ? { turno: op.turno } : {}), ...(op.objetivo ? { objetivo: op.objetivo } : {}) };
  const t = await a.getTokenDocument({ ...N.aToken(doc, { x: op.x, y: op.y, h: op.h ?? 0 }), name: `${op.nombre ?? a.name} ${n}`, actorLink: false, disposition: bando === "azul" ? 1 : bando === "gris" ? 0 : -1, texture: { src: fichaSrc(a, bando) }, delta: { system: sys }, flags: { [ID]: op.globo ? { globo: true } : {} } }, { parent: e });
  const [tk] = await e.createEmbeddedDocuments("Token", [t.toObject()]); const c = N.combate(); if (c) await c.createEmbeddedDocuments("Combatant", [{ tokenId: tk.id, sceneId: e.id, actorId: a.id, initiative: 0 }]); return tk;
}
async function refuerzos(e, L, m, c, r) {
  const vistos = [...e.getFlag(ID, "localizados") ?? []]; if (vistos.length) await e.setFlag(ID, "localizados", []);
  for (const k of L) {
    const azar = k.endsWith("*"), visto = azar ? null : vistos.shift(), clave = k.replace("*", "") === "caza" ? c.oposicion : k.replace("*", ""), aero = m.aeroTanques && azar, p = azar ? await posicionAleatoria(e) : visto ?? await entradaRefuerzo(e), q = centro(e), globo = clave === "globo";
    const F = N.fichas(e).filter(d => d.actor.system.bando === "azul"), o = F.map(d => N.pieza(d)).sort((a, b) => G.dist(a, p) - G.dist(b, p))[0] ?? q;
    const tk = await colocar(e, clave, { x: p.x, y: p.y, h: G.rumbo(p, o), rasgos: m.rasgos?.[clave], alt: globo || aero ? 3 : undefined, globo: aero, nombre: globo && !m.libre ? tr("fox-one.UI.GloboVirico") : undefined, objetivo: blancoMision(e, m, clave, p), turno: azar ? undefined : { movido: true } });
    const cz = visto && e.tokens.find(t => t.uuid === visto.caza), ra = N.enJuego(cz) ? cz.actor.system : null;
    if (ra?.radar.encendido && !ra.estructura.radar.roto && tk.actor.system.alt > 0 && ra.radar.objetivos.length < ra.maxFijados) await cz.actor.update({ "system.radar.objetivos": [...ra.radar.objetivos, tk.uuid] });
  }
}
/** Objetivo «Atacar a» impreso en la Misión: el Activo aliado más cercano de ese tipo */
function blancoMision(e, m, clave, p) { const k = m.blancos?.[clave]; if (!k) return undefined; const o = N.fichas(e).filter(d => d.actor.system.bando === "azul" && d.actor.getFlag(ID, "clave") === k).sort((a, b) => G.dist(N.pieza(a), p) - G.dist(N.pieza(b), p))[0]; return o ? { tipo: "atacar", blanco: o.uuid, puntos: [] } : undefined; }
/** Crea la escena de una Misión con el mapa de su Área y la abre. Si el mundo ya tiene ese mapa (el último importado manda), usa su fondo; si no, el del compendio */
export async function escenaMision(id) {
  const m = MISIONES[id], S = game.scenes.filter(s => s.getFlag(ID, "area") === m.area && !s.getFlag(ID, "mision"));
  let src = S.filter(s => s.getFlag(ID, "importada")).at(-1) ?? S[0];
  if (!src) { const pack = game.packs.get(`${ID}.escenas`); src = await pack.getDocument((await pack.getIndex({ fields: [`flags.${ID}.area`] })).find(x => foundry.utils.getProperty(x, `flags.${ID}.area`) === m.area)._id); }
  const { _id, ...d } = src.toObject(), { area, mesa } = d.flags[ID];
  const e = await Scene.create({ ...d, name: m.nombre, active: false, navigation: true, folder: null, tokens: [], drawings: [], regions: [], notes: [], flags: { [ID]: { area, mesa, mision: id } } });
  return abrirEscena(e);
}
async function abrirEscena(e) { await e.activate(); if (canvas.scene?.id !== e.id || !canvas.ready) await new Promise(r => Hooks.once("canvasReady", r)); return e; }
/** Zona jugable cuadrada y centrada dentro de una imagen de `ancho` cm reales. px: tamaño de la imagen en píxeles */
export function medirMapa({ px, ancho, borde = 0 }) {
  const w = ancho * 10, h = w * px.alto / px.ancho, lado = Math.min(w, h) - borde * 20;
  return w > 0 && borde >= 0 && lado > 0 ? { ancho: w, alto: h, mesa: { x: (w - lado) / 2, y: (h - lado) / 2, lado } } : null;
}
/** Convierte una imagen en una escena a escala y la abre */
export async function importarMapa({ src, nombre, area = "", ...medidas }) {
  const e = await Scene.create(datosEscena({ nombre, src, area, importada: true, ...medidas }));
  if (e.levels && !e.initialLevel?.background?.src) await e.updateEmbeddedDocuments("Level", [{ _id: e.initialLevel.id, "background.src": src }]);      // v14 guarda el fondo en el Nivel
  try { await e.update({ thumb: (await e.createThumbnail()).thumb }); } catch (err) { console.warn(err); }                                              // sin miniatura la escena sirve igual
  return abrirEscena(e);
}
const NIVEL = { C: 0, B: 1, A: 2, S: 3 };
/** Despliega una Misión del capítulo 4 en la escena activa */
export async function desplegar(id, { dificultad, oposicion, escuadron } = {}) {
  const m = MISIONES[id], e = canvas.scene; if (!m || !e) return;
  const M = mesa(e), a = (x, y) => { const [fx, fy] = enTapete(m, x, y); return { x: dentroMesa(M, M.x + fx * M.lado, "x"), y: dentroMesa(M, M.y + fy * M.lado, "y") }; }, q = centro(e);
  await e.setFlag(ID, "condiciones", { ...N.condiciones(e), mision: id, dificultad: dificultad ?? m.dif[0], oposicion: oposicion ?? "", ...(m.libre ? {} : { noche: m.noche ?? 0, viento: m.viento ?? 0, radar: m.radar ?? 0, av: 0, arena: "" }) });
  const pts = m.puntos?.map(([n, x, y]) => ({ n, ...a(x, y) })) ?? [], k = N.pxmm(e);
  for (const [c, x, y] of m.aliados ?? []) {
    const p = a(x, y), dst = c === "ac130" ? { x: M.x + M.lado, y: M.y + M.lado } : pts.map(z => ({ ...z, d: G.dist(p, z) })).sort((i, j) => i.d - j.d)[0];
    await colocar(e, c, { ...p, h: G.rumbo(p, dst ?? q), bando: "azul", nombre: c === "ac130" ? tr("fox-one.UI.KillerWhale") : undefined, objetivo: dst ? { tipo: "desplazarse", blanco: "", puntos: [{ x: dst.x * k, y: dst.y * k }] } : undefined });
  }
  for (const [clave, x, y, d] of m.u) {
    if (m.libre && (d[0] === "=" ? d[1] !== dificultad : NIVEL[d] > NIVEL[dificultad])) continue;
    const c = clave === "caza" ? oposicion : clave, p = a(x, y);
    await colocar(e, c, { ...p, h: G.rumbo(p, q), rasgos: m.rasgos?.[c], objetivo: blancoMision(e, m, c, p), blindaje: CAZAS[c] ? m.blindaje : 0, bando: "rojo", nombre: c === "globo" ? tr("fox-one.UI.GloboVirico") : undefined });
  }
  for (const z of pts) await e.createEmbeddedDocuments("Drawing", [{ shape: { type: "e", width: 60, height: 60 }, x: z.x * k - 30, y: z.y * k - 30, text: z.n[0], fontSize: 36, textColor: "#ffffff", fillType: 1, fillColor: "#1d3a86", fillAlpha: 0.8, strokeColor: "#ffffff", strokeWidth: 3 }]);
  if (m.nubes || m.turb) await zonasAleatorias(e, m.nubes ?? 0, m.turb ?? 0);
  const esc = escuadron ? game.actors.get(escuadron) : null;
  if (esc) await desplegarEscuadron(e, esc, m.azul.map(([x, y]) => a(x, y)));
  await N.tarjeta({ titulo: m.nombre, sub: tr("fox-one.UI.AreaDificultadDif", { area: AREAS[m.area], dif: dificultad ?? m.dif }), texto: `<b>${tr("fox-one.UI.Objetivo2")}</b> ${N.esc(m.objetivo ?? tr("fox-one.UI.DestruirElMaximoDeUnidadesEnemigas"))}<br><b>${tr("fox-one.UI.Reglas")}</b> ${N.esc(m.reglas ?? m.datos ?? "Ninguna.")}` });
}
export async function desplegarEscuadron(e, esc, P) {
  const q = centro(e), V = esc.system.hangar.map(u => fromUuidSync(u)).filter(a => a?.type === "caza" && !a.system.inoperativo && !a.system.enAMC).slice(0, P.length);
  for (const [i, a] of V.entries()) {
    if (e.tokens.some(t => t.actorId === a.id)) continue; const p = P[i];
    const t = await a.getTokenDocument({ ...N.aToken({ parent: e, width: 1, height: 1 }, { ...p, h: G.rumbo(p, q) }), actorLink: true, texture: { src: fichaSrc(a) } }, { parent: e });
    await a.update({ "system.vn": 2, "system.alt": 2 }); await e.createEmbeddedDocuments("Token", [t.toObject()]);
  }
}

/* ============ Bots de PvP ============ */
/** Escuadrón al azar que cumple las Clases y el Valor de Combate de la Modalidad */
export function escuadronAzar(mod) {
  const P = Object.entries(CAZAS).filter(([, c]) => c.vc), M = R.MODALIDADES[mod];
  for (let i = 0; i < 2000; i++) { const L = []; for (const cl of M.clases) { const op = P.filter(([k, c]) => R.letra(c.clase) === cl && !L.includes(k)); if (op.length) L.push(op[Math.floor(Math.random() * op.length)][0]); } if (!R.validarPvP(L.map(k => CAZAS[k]), mod).errores.length) return L; }
  return null;
}
/** Zonas de despliegue de los mapas PvP, en mm desde la esquina superior izquierda de una mesa de 900 mm */
const FRANJA = { azul: [180, 360, 540, 720].map(x => [x, 850]), rojo: [720, 540, 360, 180].map(x => [x, 50]) };
const DESPLIEGUE = { suministros: { azul: [[865, 865], [810, 865], [865, 810], [810, 810]], rojo: [[35, 35], [90, 35], [35, 90], [90, 90]] }, dominio: { azul: [565, 640, 715, 785].map(x => [x, 850]), rojo: [115, 185, 260, 335].map(x => [x, 50]) } };
export async function desplegarBots(e, bando, claves) {
  const esc = N.condiciones(e).escenario, m = mesa(e), z = m.lado / 900, P = (DESPLIEGUE[esc] ?? FRANJA)[bando];
  for (const [i, k] of claves.entries()) { const p = { x: m.x + P[i][0] * z, y: m.y + P[i][1] * z }; await colocar(e, k, { ...p, h: esc === "suministros" ? G.rumbo(p, centro(e)) : bando === "azul" ? 0 : 180, bando, bot: true }); }
  await N.tarjeta({ titulo: tr("fox-one.UI.BotsDelBandoBando", { bando }), sub: claves.map(k => CAZAS[k].nombre).join(", ") });
}

/* ============ Zonas ============ */
/* Contornos de las Plantillas de Nubes y Turbulencias (p. 125 y 126), en mm */
const mm = P => P.map(([x, y]) => [x * 0.3624, y * 0.3624]);
const CONTORNO = {
  nubes: [mm([[285,70],[345,88],[420,125],[490,165],[517,230],[515,300],[490,370],[440,388],[350,385],[290,410],[245,448],[205,456],[160,435],[115,365],[90,300],[95,240],[120,200],[200,165],[222,130],[232,90]]), mm([[400,437],[450,455],[505,520],[520,600],[520,680],[485,740],[420,758],[340,762],[290,735],[230,712],[160,722],[100,705],[82,655],[95,600],[140,545],[205,503],[270,525],[330,490],[360,455]])],
  turbulencias: [mm([[300,69],[360,78],[420,110],[465,165],[484,235],[480,310],[450,370],[400,412],[330,434],[240,448],[170,425],[125,370],[90,310],[84,280],[92,230],[105,180],[135,135],[190,97],[245,75]]), mm([[385,461],[440,470],[485,505],[498,560],[504,600],[495,665],[460,715],[410,740],[340,744],[250,735],[180,715],[110,692],[82,665],[76,620],[95,570],[140,525],[195,490],[260,484],[320,470]])]
};
export async function crearZona(e, tipo, { x, y, alt = 0, i = 0 }) {
  const base = CONTORNO[tipo] ?? CONTORNO.nubes, P = base[i % base.length], k = N.pxmm(e), M = mesa(e), xs = P.map(p => p[0]), ys = P.map(p => p[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys), cx = Math.min(...xs) + w / 2, cy = Math.min(...ys) + h / 2;
  const X = Math.max(M.x + w / 2, Math.min(M.x + M.lado - w / 2, x)), Y = Math.max(M.y + h / 2, Math.min(M.y + M.lado - h / 2, y)), N_ = { nubes: tr("fox-one.UI.Nubes"), turbulencias: tr("fox-one.UI.Turbulencias"), peligroso: tr("fox-one.UI.TerrenoPeligroso"), cobertura: tr("fox-one.UI.Cobertura") }[tipo];
  return e.createEmbeddedDocuments("Region", [{ name: `${N_}${alt ? tr("fox-one.UI.AltAlt", { alt }) : ""}`, color: { nubes: "#dfe8ee", turbulencias: "#f26a21", peligroso: "#c22a1e", cobertura: "#5b8f3a" }[tipo], visibility: CONST.REGION_VISIBILITY.ALWAYS, shapes: [{ type: "polygon", hole: false, points: P.flatMap(([a, b]) => [Math.round((a - cx + X) * k), Math.round((b - cy + Y) * k)]) }], flags: { [ID]: { zona: { tipo, alt } } } }]);
}
export async function zonasAleatorias(e, nubes, turb) {
  const alt = async () => R.alturaZona((await N.dados("1d6")).total);
  if (nubes) { const a = await alt(); for (let i = 0; i < nubes; i++) await crearZona(e, "nubes", { ...await posicionAleatoria(e), alt: a, i }); }
  if (turb) { const a = await alt(); for (let i = 0; i < turb; i++) await crearZona(e, "turbulencias", { ...await posicionAleatoria(e), alt: a, i }); }
}

/* ============ Batalla Libre (p. 67-69) ============ */
export async function batallaLibre(dificultad, op = "") {
  const t = async (f, x) => { const r = await N.dados(f); x.push(r.roll); return r.total; }, rolls = [], ids = ["burning", "fleet", "earthquake", "jungle"];
  const n0 = op ? 0 : await t("1d20", rolls), id = op || ids[Math.ceil(n0 / 5) - 1], m = MISIONES[id], nz = await t("1d6", rolls), z = R.NUBES[nz], nh = await t("1d6", rolls), no = await t("1d6", rolls), ne = await t("1d6", rolls), ent = R.ENTORNO(ne), opo = OPOSICION[dificultad][no - 1];
  const e = await escenaMision(id);
  await e.setFlag(ID, "condiciones", { mision: id, dificultad, oposicion: opo, noche: nh > 3 ? 2 : 0, viento: ent.viento ?? 0, radar: ent.radar ?? 0, av: ent.av ?? 0 });
  await zonasAleatorias(e, z.n, z.u);
  await N.tarjeta({ titulo: tr("fox-one.UI.BatallaLibreNombre", { nombre: m.nombre }), sub: tr("fox-one.UI.DificultadDificultadArea", { dificultad, area: AREAS[m.area] }), rolls, filas: [...(n0 ? [{ t: tr("fox-one.UI.Operacion1d20"), v: n0, crudo: true }] : []), { t: tr("fox-one.UI.NubesYTurbulenciasNz", { nz }), v: z.t, crudo: true }, { t: tr("fox-one.UI.HoraNh", { nh }), v: nh > 3 ? "Nocturna" : "Diurna", crudo: true }, { t: tr("fox-one.UI.OposicionAereaNo", { no }), v: CAZAS[opo].nombre, crudo: true }, { t: tr("fox-one.UI.EntornoNe", { ne }), v: ent.t, crudo: true }, { t: tr("fox-one.UI.RecompensaBase"), v: `${R.RECOMPENSA_LIBRE[dificultad].toLocaleString("es")} Créditos`, crudo: true }] });
  return { id, dificultad, oposicion: opo };
}
/** Recompensa de la Misión: base + enemigos destruidos + aliados supervivientes (p. 54 y 59) */
export function recompensa(e) {
  const c = N.condiciones(e), m = MISIONES[c.mision], F = e.tokens.filter(t => ["caza", "activo"].includes(t.actor?.type)), L = [];
  if (m) L.push({ t: m.nombre, v: m.libre ? R.RECOMPENSA_LIBRE[c.dificultad] ?? 0 : m.recompensa });
  let g = 0;
  for (const d of F) { const s = d.actor.system; if (s.cat === "globo") { if (s.destruido && m?.globos) L.push({ t: d.name, globo: ++g, v: 0 }); continue; }
    const v = d.actor.type === "caza" ? R.RECOMPENSA_DERRIBO[R.letra(s.clase)] : s.recompensa; if (s.bando === "rojo" && s.estado === "derribado") L.push({ t: `${d.name} destruido`, v }); if (s.bando === "azul" && s.anj && s.estado !== "derribado") L.push({ t: `${d.name} a salvo`, v }); }
  return L;
}
export { ESCENARIOS };
