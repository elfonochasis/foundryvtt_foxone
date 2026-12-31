/* Panel de Misión: Ronda, fases, activaciones y herramientas del Director */
import { ACTIVOS, AREAS, CAZAS, ESCENARIOS, MISIONES } from "./contenido.mjs";
import * as G from "./geometria.mjs";
import * as N from "./nucleo.mjs";
import * as M from "./mision.mjs";
import * as A from "./anj.mjs";
import * as R from "./reglas.mjs";
import * as Auto from "./autopiloto.mjs";
const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const op = (o, v) => Object.entries(o).map(([k, n]) => `<option value="${k}" ${k === v ? "selected" : ""}>${n}</option>`).join("");
export class Panel extends N.ConScroll(HandlebarsApplicationMixin(ApplicationV2)) {
  static DEFAULT_OPTIONS = { id: "fox-panel", classes: ["fox-one", "fox-panel"], window: { title: "Panel de Misión", icon: "fa-solid fa-jet-fighter", resizable: true }, position: { width: 420, height: 720 },
    actions: { iniciar: M.iniciar, avanzar: function () { return this.ocupar(M.avanzar); }, terminar: async () => { if (await N.confirmar(null, "Terminar combate", "<p>Se borra la secuencia de Ronda. Las fichas se quedan en la escena.</p>", "Terminar", "Cancelar")) await game.combat?.delete(); },
      anj: function (e, t) { return this.ocupar(async () => { const d = A.siguiente(canvas.scene, N.fase(), t.dataset.bando); if (!d) return ui.notifications.info("No quedan ANJ por activar en esta fase."); d.object && canvas.animatePan({ ...d.object.center, duration: 250 }); await A.activarTurno(d); }); },
      auto: (e, t) => game.settings.set(N.ID, "anjAuto", t.dataset.modo), bots: () => dialogoBots(),
      ver: (e, t) => { const o = canvas.tokens.get(t.dataset.id); if (!o) return; canvas.animatePan({ ...o.center, duration: 250 }); o.control({ releaseOthers: true }); }, hoja: (e, t) => canvas.scene.tokens.get(t.dataset.id)?.actor?.sheet.render({ force: true }),
      libre: () => dialogoLibre(), desplegar: () => dialogoMision(), mapa: () => dialogoMapa(), refuerzo: () => dialogoFicha(), zona: () => dialogoZona(), condiciones: () => dialogoCondiciones(), pvp: () => dialogoPvP(), aleatorio: async () => { const p = await M.posicionAleatoria(canvas.scene); const k = N.pxmm(canvas.scene); canvas.ping?.({ x: p.x * k, y: p.y * k }); await N.tarjeta({ titulo: "Posicionamiento Aleatorio", sub: `Vertical ${p.caras[0]}, horizontal ${p.caras[1]}` }); },
      iniciativa: async () => { const c = N.combate(); await c?.setFlag(N.ID, "iniciativaImpar", (c.getFlag(N.ID, "iniciativaImpar") ?? "azul") === "azul" ? "rojo" : "azul"); },
      pv: async (e, t) => { const p = { azul: 0, rojo: 0, ...canvas.scene.getFlag(N.ID, "pv") }; p[t.dataset.bando] = Math.max(0, Math.min(30, p[t.dataset.bando] + Number(t.dataset.n))); await canvas.scene.setFlag(N.ID, "pv", p); } } };
  static PARTS = { panel: { template: `systems/${N.ID}/templates/panel.hbs` } };
  async ocupar(fn) { if (this._o) return; this._o = true; this.element.classList.add("ocupada"); try { await fn(); } finally { this._o = false; this.element?.classList.remove("ocupada"); this.render(); } }
  async _prepareContext() {
    const e = canvas.scene, c = N.combate(), f = N.fase(), F = e ? N.fichas(e) : [], campo = f === "cabina" ? "actuado" : "movido", cond = N.condiciones(e);
    const bandos = ["azul", "rojo", "gris"].map(b => ({ b, nombre: { azul: "Azul", rojo: "Rojo", gris: "Neutral" }[b], L: F.filter(d => d.actor.system.bando === b).map(d => { const s = d.actor.system; return { id: d.id, nombre: d.name, img: d.texture.src, hecho: c && s.turno[campo], estado: s.estado === "perdida" ? "Pérdida" : s.estado === "barrena" ? "Barrena" : "", datos: d.actor.type === "caza" ? `VN ${s.vn}, Alt ${s.alt}` : s.alt ? `Alt ${s.alt}` : "Tierra", mio: d.actor.isOwner, bot: N.esBot(d.actor) }; }) })).filter(x => x.L.length);
    const t = Auto.turno(e), pvp = N.pvp(); let turno = "";
    if (t && !t.quien) turno = "Todos han actuado.";
    else if (t && pvp) { const i = M.bandoIniciativa(c.round), o = t.quien === "azul" ? "rojo" : "azul", n = f === "movimiento" && t.quedan[o] ? R.activacionesSeguidas(t.quedan[t.quien], t.quedan[o], t.quien === i) : 1; turno = `Turno del bando ${t.quien}${t.responde ? `: ${t.responde} puede responder al ataque` : t.d ? `: ${t.d.name}` : ""}.${n > 1 ? ` Activa ${n} cazas seguidos.` : ""} Iniciativa: ${i}.`; }
    else if (t) turno = { jugador: "Turno de un jugador.", enemigo: "Turno de un ANJ enemigo.", aliado: "Turno de un ANJ aliado." }[t.quien];
    if (turno && t?.quien && f === "cabina" && !t.d) turno += " Quien no gaste todos sus PA debe pulsar «Terminar activación».";
    const et = [cond.noche && `Nocturna (${cond.noche})`, cond.viento && "Viento Cruzado", cond.radar && "Interferencia en Radar", cond.av && "Tormenta Solar", cond.extremo && "Clima Extremo", cond.arena && `Tormenta de arena ${cond.arena}`].filter(Boolean).join(", ");
    const m = MISIONES[cond.mision], orden = m && { lema: m.lema, filas: [["Fecha", m.fecha], ["Condición", m.vuelo], ["Dificultad", cond.dificultad || m.dif], ["Área", AREAS[m.area]], ["Objetivo", m.objetivo], ["Reglas", m.reglas]].filter(f => f[1]).map(([t, v]) => ({ t, v })) };
    return { gm: game.user.isGM, orden, escena: e?.name, combate: !!c, ronda: c?.round, f, movimiento: f === "movimiento", bandos, turno, tocaAnj: t?.quien === "enemigo", tocaAliado: t?.quien === "aliado", completa: !!t && !t.quien, medida: e && `${Math.round(M.mesa(e).lado) / 10} x ${Math.round(M.mesa(e).lado) / 10} cm`, pvp, modos: Object.entries(Auto.MODOS).map(([modo, nombre]) => ({ modo, nombre, activo: N.ajuste("anjAuto") === modo })), pv: { azul: 0, rojo: 0, ...e?.getFlag(N.ID, "pv") }, mision: MISIONES[cond.mision]?.nombre ?? ESCENARIOS[cond.escenario]?.nombre, condiciones: et,
      misiles: e ? N.misiles(e).map(m => ({ nombre: m.name, id: m.id, img: m.texture.src, blanco: (() => { try { return fromUuidSync(N.misilDe(m).objetivo)?.name; } catch { return ""; } })(), rondas: N.misilDe(m).rondas })) : [], hayAliados: F.some(d => d.actor.system.bando === "azul" && d.actor.system.anj) };
  }
}
export const panel = () => (Panel.unico ??= new Panel()).render({ force: true });
const pide = (titulo, html, nombre, icono) => N.pedir(null, { titulo, html, opciones: [{ id: "si", nombre, icono }] });
const escuadrones = () => Object.fromEntries([["", "No desplegar"], ...game.actors.filter(a => a.type === "escuadron").map(a => [a.id, a.name])]);
const DIF = { C: "C", B: "B", A: "A", S: "S" };
async function dialogoLibre() {
  const r = await pide("Batalla Libre", `<label class="campo">Dificultad <select name="d">${op(DIF)}</select></label><label class="campo">Operación <select name="o"><option value="">Al azar (1d20)</option>${op(Object.fromEntries(Object.entries(MISIONES).filter(([, m]) => m.libre).map(([k, m]) => [k, m.nombre])))}</select></label><label class="campo">Escuadrón <select name="e">${op(escuadrones())}</select></label><p class="pista">Tira condiciones, coloca Nubes y Turbulencias y despliega a los enemigos en una escena nueva con el mapa de la Operación.</p>`, "Generar", "fa-solid fa-dice");
  if (r) { const g = await M.batallaLibre(r.d, r.o); if (g) await M.desplegar(g.id, { ...g, escuadron: r.e }); }
}
async function dialogoMision() {
  const r = await pide("Desplegar Misión Oficial", `<label class="campo">Misión <select name="m">${op(Object.fromEntries(Object.entries(MISIONES).filter(([, m]) => !m.libre).map(([k, m]) => [k, `${m.nombre} (${m.dif}, ${AREAS[m.area]})`])))}</select></label><label class="campo">Escuadrón <select name="e">${op(escuadrones())}</select></label><p class="pista">Crea una escena nueva con el mapa de la Misión y la abre para toda la mesa. Si has importado tu propia versión de ese mapa, usa la tuya.</p>`, "Desplegar", "fa-solid fa-map-location-dot");
  if (r) { await M.escenaMision(r.m); await M.desplegar(r.m, { escuadron: r.e }); }
}
const elegirImagen = () => new Promise(r => new foundry.applications.apps.FilePicker.implementation({ type: "imagevideo", callback: r }).render({ force: true }));
async function dialogoMapa() {
  const src = await elegirImagen(); if (!src) return;
  const t = await foundry.canvas.loadTexture(src).catch(() => null); if (!t?.width) return N.aviso("No se ha podido leer esa imagen.");
  const px = { ancho: t.width, alto: t.height }, nombre = decodeURIComponent(src.split("/").pop().split("?")[0]).replace(/\.\w+$/, "").replace(/[_-]+/g, " ");
  const r = await pide("Importar mapa", `<figure class="muestra"><img src="${N.esc(src)}" alt=""><figcaption>${px.ancho} x ${px.alto} px</figcaption></figure><label class="campo">Nombre <input type="text" name="n" value="${N.esc(nombre)}"></label>
    <label class="campo">La imagen muestra <select name="t">${op({ jugable: "Solo la zona de juego (90 cm)", tapete: "Tapete oficial con borde (100 cm)", otra: "Otra medida" })}</select></label>
    <div class="medidas"><label class="campo">Ancho real de la imagen (cm) <input type="number" name="w" value="90" min="1" max="300" step="any"></label><label class="campo">Borde no jugable (cm) <input type="number" name="b" value="0" min="0" step="any"></label></div>
    <label class="campo">Usar en las Misiones de <select name="a">${op({ "": "Ninguna", ...AREAS })}</select></label><p class="pista">La zona jugable es cuadrada. Si la imagen no lo es, queda centrada.</p>`, "Crear escena", "fa-solid fa-map"); if (!r) return;
  const [ancho, borde] = { jugable: [90, 0], tapete: [100, 5] }[r.t] ?? [Number(r.w), Number(r.b)], medidas = M.medirMapa({ px, ancho, borde });
  if (!medidas) return N.aviso("Revisa las medidas: el borde no deja zona jugable.");
  await M.importarMapa({ src, nombre: r.n.trim() || nombre, area: r.a, ...medidas });
}
async function dialogoBots() {
  if (!canvas.scene) return N.aviso("Abre una escena antes de añadir bots.");
  const L = { "": "Al azar", ...Object.fromEntries(Object.entries(CAZAS).filter(([, c]) => c.vc).map(([k, c]) => [k, `${c.nombre} (${c.clase}, ${c.vc})`])) };
  const r = await pide("Añadir bots", `<label class="campo">Bando <select name="b">${op({ rojo: "Rojo", azul: "Azul" })}</select></label><label class="campo">Modalidad <select name="m">${op(Object.fromEntries(Object.entries(R.MODALIDADES).map(([k, m]) => [k, `${m.nombre} (${m.clases.join("/")}, ${m.vc})`])))}</select></label>${[1, 2, 3, 4].map(i => `<label class="campo">Caza ${i} <select name="c${i}">${op(L)}</select></label>`).join("")}<p class="pista">Déjalos todos al azar para un Escuadrón que cumpla la Modalidad, o elige los 4. Prepara antes el Escenario: de él depende la zona de despliegue.</p>`, "Desplegar bots", "fa-solid fa-robot"); if (!r) return;
  const el = [r.c1, r.c2, r.c3, r.c4].filter(Boolean); if (el.length && el.length < 4) return N.aviso("Elige los 4 cazas o déjalos todos al azar.");
  const claves = el.length ? el : M.escuadronAzar(r.m); if (!claves) return N.aviso("No hay cazas suficientes para esa Modalidad.");
  const { errores } = R.validarPvP(claves.map(k => CAZAS[k]), r.m); if (errores.length) return N.aviso(errores.join(" "));
  await M.desplegarBots(canvas.scene, r.b, claves);
}
async function dialogoFicha() {
  const T = { ...Object.fromEntries(Object.entries(ACTIVOS).map(([k, a]) => [k, a.nombre])), ...Object.fromEntries(Object.entries(CAZAS).map(([k, a]) => [k, `${a.nombre} (${a.clase})`])) };
  const r = await pide("Añadir ANJ", `<label class="campo">Activo <select name="k">${op(T)}</select></label><label class="campo">Bando <select name="b">${op({ rojo: "Rojo", azul: "Azul", gris: "Neutral" })}</select></label><label class="campo">Entrada <select name="p">${op({ borde: "Refuerzo por un borde al azar", azar: "Posicionamiento Aleatorio", centro: "Centro de la mesa" })}</select></label>`, "Colocar", "fa-solid fa-plus"); if (!r) return;
  const e = canvas.scene, m = M.mesa(e), q = { x: m.x + m.lado / 2, y: m.y + m.lado / 2 }, p = r.p === "borde" ? await M.entradaRefuerzo(e) : r.p === "azar" ? await M.posicionAleatoria(e) : q;
  await M.colocar(e, r.k, { ...p, h: G.rumbo(p, q) || 0, bando: r.b }); if (r.p !== "centro") await N.tarjeta({ titulo: "Despliegue", sub: `${T[r.k]}: ${p.nombre ? `borde ${p.nombre}, punto ${p.punto}` : `vertical ${p.caras[0]}, horizontal ${p.caras[1]}`}` });
}
async function dialogoZona() {
  const r = await pide("Añadir zona", `<label class="campo">Tipo <select name="t">${op({ nubes: "Nubes", turbulencias: "Turbulencias", peligroso: "Terreno Peligroso", cobertura: "Cobertura" })}</select></label><label class="campo">Altitud <select name="a">${op({ 0: "Todas", 1: "1", 2: "2", 3: "3" })}</select></label><label class="campo">Posición <select name="p">${op({ azar: "Posicionamiento Aleatorio", clic: "Elegir en el mapa" })}</select></label><p class="pista">Puedes mover y editar el contorno desde la capa de Regiones.</p>`, "Colocar", "fa-solid fa-cloud"); if (!r) return;
  const e = canvas.scene, k = N.pxmm(e); let p; if (r.p === "clic") { const c = await (await import("./lienzo.mjs")).elegirPunto("Haz clic en el centro de la zona."); p = { x: c.x / k, y: c.y / k }; } else p = await M.posicionAleatoria(e);
  await M.crearZona(e, r.t, { ...p, alt: ["nubes", "turbulencias"].includes(r.t) ? +r.a : 0, i: Math.floor(Math.random() * 2) });
}
async function dialogoCondiciones() {
  const e = canvas.scene, c = N.condiciones(e), s = (n, t, v) => `<label class="campo">${t} <input type="number" min="0" max="9" name="${n}" value="${v ?? 0}"></label>`;
  const r = await pide("Condiciones de la escena", `${s("noche", "Operación Nocturna (Guiado Visual)", c.noche)}${s("viento", "Penalizador a Maniobra", c.viento)}${s("radar", "Penalizador a Radar", c.radar)}${s("av", "Penalizador a Aviónica", c.av)}<label class="opcion"><input type="checkbox" name="extremo" ${c.extremo ? "checked" : ""}> <span>Clima Extremo (3 a Radar)</span></label>`, "Guardar condiciones", "fa-solid fa-check");
  if (r) await e.setFlag(N.ID, "condiciones", { ...c, noche: +r.noche, viento: +r.viento, radar: +r.radar, av: +r.av, extremo: !!r.extremo });
}
async function dialogoPvP() {
  const r = await pide("Escenario PvP", `<label class="campo">Escenario <select name="k">${op(Object.fromEntries(Object.entries(ESCENARIOS).map(([k, s]) => [k, s.nombre])))}</select></label>`, "Preparar", "fa-solid fa-flag"); if (!r) return;
  const e = canvas.scene, s = ESCENARIOS[r.k], m = M.mesa(e), p = (x, y) => ({ x: m.x + x * m.lado, y: m.y + y * m.lado });
  await e.setFlag(N.ID, "condiciones", { ...N.condiciones(e), escenario: r.k, mision: "" }); await e.setFlag(N.ID, "pv", { azul: 0, rojo: 0 });
  if (r.k === "suministros") { await M.colocar(e, "globo", { ...p(0.5, 0.5), alt: 4, bando: "gris" }); await M.colocar(e, "globo", { ...await M.posicionAleatoria(e), alt: 4, bando: "gris" }); }
  if (r.k === "dominio") for (const [x, y, b] of [[0.08, 0.08, "rojo"], [0.92, 0.08, "gris"], [0.5, 0.5, "gris"], [0.08, 0.92, "gris"], [0.92, 0.92, "azul"]]) await M.colocar(e, "zona", { ...p(x, y), bando: b });
  await N.tarjeta({ titulo: s.nombre, sub: `${s.turnos} Rondas`, texto: `<b>Despliegue.</b> ${N.esc(s.despliegue)}<br><b>Victoria.</b> ${N.esc(s.victoria)}` });
}
