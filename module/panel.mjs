/* Panel de Misión: Ronda, fases, activaciones y herramientas del Director */
import { ACTIVOS, AREAS, CAZAS, ESCENARIOS, MISIONES } from "./contenido.mjs";
import * as G from "./geometria.mjs";
import * as N from "./nucleo.mjs";
import * as M from "./mision.mjs";
import * as A from "./anj.mjs";
import * as R from "./reglas.mjs";
import * as Auto from "./autopiloto.mjs";
import { t as tr } from "./i18n.mjs";
const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const op = (o, v) => Object.entries(o).map(([k, n]) => `<option value="${k}" ${k === v ? "selected" : ""}>${n}</option>`).join("");
export class Panel extends N.ConScroll(HandlebarsApplicationMixin(ApplicationV2)) {
  static DEFAULT_OPTIONS = { id: "fox-panel", classes: ["fox-one", "fox-panel"], window: { title: "fox-one.UI.PanelDeMision", icon: "fa-solid fa-jet-fighter", resizable: true }, position: { width: 420, height: 720 },
    actions: { iniciar: M.iniciar, avanzar: function () { return this.ocupar(M.avanzar); }, terminar: async () => { if (await N.confirmar(null, tr("fox-one.UI.TerminarCombate"), `<p>${tr("fox-one.UI.SeBorraLaSecuenciaDeRonda")}</p>`, "Terminar", "Cancelar")) await game.combat?.delete(); },
      anj: function (e, t) { return this.ocupar(async () => { const d = A.siguiente(canvas.scene, N.fase(), t.dataset.bando); if (!d) return ui.notifications.info(tr("fox-one.UI.NoQuedanAnjPorActivarEn")); d.object && canvas.animatePan({ ...d.object.center, duration: 250 }); await A.activarTurno(d); }); },
      auto: (e, t) => game.settings.set(N.ID, "anjAuto", t.dataset.modo), bots: () => dialogoBots(),
      ver: (e, t) => { const o = canvas.tokens.get(t.dataset.id); if (!o) return; canvas.animatePan({ ...o.center, duration: 250 }); o.control({ releaseOthers: true }); }, hoja: (e, t) => canvas.scene.tokens.get(t.dataset.id)?.actor?.sheet.render({ force: true }),
      libre: () => dialogoLibre(), desplegar: () => dialogoMision(), mapa: () => dialogoMapa(), refuerzo: () => dialogoFicha(), zona: () => dialogoZona(), condiciones: () => dialogoCondiciones(), pvp: () => dialogoPvP(), aleatorio: async () => { const p = await M.posicionAleatoria(canvas.scene); const k = N.pxmm(canvas.scene); canvas.ping?.({ x: p.x * k, y: p.y * k }); await N.tarjeta({ titulo: tr("fox-one.UI.PosicionamientoAleatorio"), sub: tr("fox-one.UI.VerticalPHorizontalP2", { p: p.caras[0], p2: p.caras[1] }) }); },
      iniciativa: async () => { const c = N.combate(); await c?.setFlag(N.ID, "iniciativaImpar", (c.getFlag(N.ID, "iniciativaImpar") ?? "azul") === "azul" ? "rojo" : "azul"); },
      pv: async (e, t) => { const p = { azul: 0, rojo: 0, ...canvas.scene.getFlag(N.ID, "pv") }; p[t.dataset.bando] = Math.max(0, Math.min(30, p[t.dataset.bando] + Number(t.dataset.n))); await canvas.scene.setFlag(N.ID, "pv", p); } } };
  static PARTS = { panel: { template: `systems/${N.ID}/templates/panel.hbs` } };
  async ocupar(fn) { if (this._o) return; this._o = true; this.element.classList.add("ocupada"); try { await fn(); } finally { this._o = false; this.element?.classList.remove("ocupada"); this.render(); } }
  async _prepareContext() {
    const e = canvas.scene, c = N.combate(), f = N.fase(), F = e ? N.fichas(e) : [], campo = f === "cabina" ? "actuado" : "movido", cond = N.condiciones(e);
    const bandos = ["azul", "rojo", "gris"].map(b => ({ b, nombre: { azul: tr("fox-one.UI.Azul"), rojo: tr("fox-one.UI.Rojo"), gris: tr("fox-one.UI.Neutral") }[b], L: F.filter(d => d.actor.system.bando === b).map(d => { const s = d.actor.system; return { id: d.id, nombre: d.name, img: d.texture.src, hecho: c && s.turno[campo], estado: s.estado === "perdida" ? "Pérdida" : s.estado === "barrena" ? "Barrena" : "", datos: d.actor.type === "caza" ? tr("fox-one.UI.VnVnAltAlt", { vn: s.vn, alt: s.alt }) : s.alt ? tr("fox-one.UI.AltAlt2", { alt: s.alt }) : "Tierra", mio: d.actor.isOwner, bot: N.esBot(d.actor) }; }) })).filter(x => x.L.length);
    const t = Auto.turno(e), pvp = N.pvp(); let turno = "";
    if (t && !t.quien) turno = tr("fox-one.UI.TodosHanActuado");
    else if (t && pvp) { const i = M.bandoIniciativa(c.round), o = t.quien === "azul" ? "rojo" : "azul", n = f === "movimiento" && t.quedan[o] ? R.activacionesSeguidas(t.quedan[t.quien], t.quedan[o], t.quien === i) : 1; turno = tr("fox-one.UI.TurnoDelBandoQuienPP2", { quien: t.quien, p: t.responde ? tr("fox-one.UI.RespondePuedeResponderAlAtaque", { responde: t.responde }) : t.d ? `: ${t.d.name}` : "", p2: n > 1 ? tr("fox-one.UI.ActivaNCazasSeguidos", { n }) : "", i }); }
    else if (t) turno = { jugador: tr("fox-one.UI.TurnoDeUnJugador"), enemigo: tr("fox-one.UI.TurnoDeUnAnjEnemigo"), aliado: tr("fox-one.UI.TurnoDeUnAnjAliado") }[t.quien];
    if (turno && t?.quien && f === "cabina" && !t.d) turno += tr("fox-one.UI.QuienNoGasteTodosSusPa");
    const et = [cond.noche && tr("fox-one.UI.NocturnaNoche", { noche: cond.noche }), cond.viento && tr("fox-one.UI.VientoCruzado"), cond.radar && tr("fox-one.UI.InterferenciaEnRadar"), cond.av && tr("fox-one.UI.TormentaSolar"), cond.extremo && tr("fox-one.UI.ClimaExtremo"), cond.arena && tr("fox-one.UI.TormentaDeArenaArena", { arena: cond.arena })].filter(Boolean).join(", ");
    const m = MISIONES[cond.mision], orden = m && { lema: m.lema, filas: [["Fecha", m.fecha], [tr("fox-one.UI.Condicion"), m.vuelo], ["Dificultad", cond.dificultad || m.dif], [tr("fox-one.UI.Area"), AREAS[m.area]], ["Objetivo", m.objetivo], ["Reglas", m.reglas]].filter(f => f[1]).map(([t, v]) => ({ t, v })) };
    return { gm: game.user.isGM, orden, escena: e?.name, combate: !!c, ronda: c?.round, f, movimiento: f === "movimiento", bandos, turno, tocaAnj: t?.quien === "enemigo", tocaAliado: t?.quien === "aliado", completa: !!t && !t.quien, medida: e && `${Math.round(M.mesa(e).lado) / 10} x ${Math.round(M.mesa(e).lado) / 10} cm`, pvp, modos: Object.entries(Auto.MODOS).map(([modo, nombre]) => ({ modo, nombre, activo: N.ajuste("anjAuto") === modo })), pv: { azul: 0, rojo: 0, ...e?.getFlag(N.ID, "pv") }, mision: MISIONES[cond.mision]?.nombre ?? ESCENARIOS[cond.escenario]?.nombre, condiciones: et,
      misiles: e ? N.misiles(e).map(m => ({ nombre: m.name, id: m.id, img: m.texture.src, blanco: (() => { try { return fromUuidSync(N.misilDe(m).objetivo)?.name; } catch { return ""; } })(), rondas: N.misilDe(m).rondas })) : [], hayAliados: F.some(d => d.actor.system.bando === "azul" && d.actor.system.anj) };
  }
}
export const panel = () => (Panel.unico ??= new Panel()).render({ force: true });
const pide = (titulo, html, nombre, icono) => N.pedir(null, { titulo, html, opciones: [{ id: "si", nombre, icono }] });
const escuadrones = () => Object.fromEntries([["", tr("fox-one.UI.NoDesplegar")], ...game.actors.filter(a => a.type === "escuadron").map(a => [a.id, a.name])]);
const DIF = { C: "C", B: "B", A: "A", S: "S" };
async function dialogoLibre() {
  const r = await pide(tr("fox-one.UI.BatallaLibre"), `<label class="campo">${tr("fox-one.UI.Dificultad")} <select name="d">${op(DIF)}</select></label><label class="campo">${tr("fox-one.UI.Operacion")} <select name="o"><option value="">${tr("fox-one.UI.AlAzar1d20")}</option>${op(Object.fromEntries(Object.entries(MISIONES).filter(([, m]) => m.libre).map(([k, m]) => [k, m.nombre])))}</select></label><label class="campo">${tr("fox-one.UI.Escuadron")} <select name="e">${op(escuadrones())}</select></label><p class="pista">${tr("fox-one.UI.TiraCondicionesColocaNubesYTurbulencias")}</p>`, "Generar", "fa-solid fa-dice");
  if (r) { const g = await M.batallaLibre(r.d, r.o); if (g) await M.desplegar(g.id, { ...g, escuadron: r.e }); }
}
async function dialogoMision() {
  const r = await pide(tr("fox-one.UI.DesplegarMisionOficial"), `<label class="campo">${tr("fox-one.UI.Mision")} <select name="m">${op(Object.fromEntries(Object.entries(MISIONES).filter(([, m]) => !m.libre).map(([k, m]) => [k, `${m.nombre} (${m.dif}, ${AREAS[m.area]})`])))}</select></label><label class="campo">${tr("fox-one.UI.Escuadron")} <select name="e">${op(escuadrones())}</select></label><p class="pista">${tr("fox-one.UI.CreaUnaEscenaNuevaConEl")}</p>`, "Desplegar", "fa-solid fa-map-location-dot");
  if (r) { await M.escenaMision(r.m); await M.desplegar(r.m, { escuadron: r.e }); }
}
const elegirImagen = () => new Promise(r => new foundry.applications.apps.FilePicker.implementation({ type: "imagevideo", callback: r }).render({ force: true }));
async function dialogoMapa() {
  const src = await elegirImagen(); if (!src) return;
  const t = await foundry.canvas.loadTexture(src).catch(() => null); if (!t?.width) return N.aviso(tr("fox-one.UI.NoSeHaPodidoLeerEsa"));
  const px = { ancho: t.width, alto: t.height }, nombre = decodeURIComponent(src.split("/").pop().split("?")[0]).replace(/\.\w+$/, "").replace(/[_-]+/g, " ");
  const r = await pide(tr("fox-one.UI.ImportarMapa"), `<figure class="muestra"><img src="${N.esc(src)}" alt=""><figcaption>${tr("fox-one.UI.AnchoXAltoPx", { ancho: px.ancho, alto: px.alto })}</figcaption></figure><label class="campo">${tr("fox-one.UI.Nombre")} <input type="text" name="n" value="${N.esc(nombre)}"></label>
    <label class="campo">${tr("fox-one.UI.LaImagenMuestra")} <select name="t">${op({ jugable: tr("fox-one.UI.SoloLaZonaDeJuego90"), tapete: tr("fox-one.UI.TapeteOficialConBorde100Cm"), otra: tr("fox-one.UI.OtraMedida") })}</select></label>
    <div class="medidas"><label class="campo">${tr("fox-one.UI.AnchoRealDeLaImagenCm")} <input type="number" name="w" value="90" min="1" max="300" step="any"></label><label class="campo">${tr("fox-one.UI.BordeNoJugableCm")} <input type="number" name="b" value="0" min="0" step="any"></label></div>
    <label class="campo">${tr("fox-one.UI.UsarEnLasMisionesDe")} <select name="a">${op({ "": "Ninguna", ...AREAS })}</select></label><p class="pista">${tr("fox-one.UI.LaZonaJugableEsCuadradaSi")}</p>`, tr("fox-one.UI.CrearEscena"), "fa-solid fa-map"); if (!r) return;
  const [ancho, borde] = { jugable: [90, 0], tapete: [100, 5] }[r.t] ?? [Number(r.w), Number(r.b)], medidas = M.medirMapa({ px, ancho, borde });
  if (!medidas) return N.aviso(tr("fox-one.UI.RevisaLasMedidasElBordeNo"));
  await M.importarMapa({ src, nombre: r.n.trim() || nombre, area: r.a, ...medidas });
}
async function dialogoBots() {
  if (!canvas.scene) return N.aviso(tr("fox-one.UI.AbreUnaEscenaAntesDeAnadir"));
  const L = { "": tr("fox-one.UI.AlAzar"), ...Object.fromEntries(Object.entries(CAZAS).filter(([, c]) => c.vc).map(([k, c]) => [k, `${c.nombre} (${c.clase}, ${c.vc})`])) };
  const r = await pide(tr("fox-one.UI.AnadirBots"), `<label class="campo">${tr("fox-one.UI.Bando")} <select name="b">${op({ rojo: tr("fox-one.UI.Rojo"), azul: tr("fox-one.UI.Azul") })}</select></label><label class="campo">${tr("fox-one.UI.Modalidad")} <select name="m">${op(Object.fromEntries(Object.entries(R.MODALIDADES).map(([k, m]) => [k, `${m.nombre} (${m.clases.join("/")}, ${m.vc})`])))}</select></label>${[1, 2, 3, 4].map(i => `<label class="campo">${tr("fox-one.UI.CazaI", { i })} <select name="c${i}">${op(L)}</select></label>`).join("")}<p class="pista">${tr("fox-one.UI.DejalosTodosAlAzarParaUn")}</p>`, tr("fox-one.UI.DesplegarBots"), "fa-solid fa-robot"); if (!r) return;
  const el = [r.c1, r.c2, r.c3, r.c4].filter(Boolean); if (el.length && el.length < 4) return N.aviso(tr("fox-one.UI.EligeLos4CazasODejalos"));
  const claves = el.length ? el : M.escuadronAzar(r.m); if (!claves) return N.aviso(tr("fox-one.UI.NoHayCazasSuficientesParaEsa"));
  const { errores } = R.validarPvP(claves.map(k => CAZAS[k]), r.m); if (errores.length) return N.aviso(errores.join(" "));
  await M.desplegarBots(canvas.scene, r.b, claves);
}
async function dialogoFicha() {
  const T = { ...Object.fromEntries(Object.entries(ACTIVOS).map(([k, a]) => [k, a.nombre])), ...Object.fromEntries(Object.entries(CAZAS).map(([k, a]) => [k, `${a.nombre} (${a.clase})`])) };
  const r = await pide(tr("fox-one.UI.AnadirAnj"), `<label class="campo">${tr("fox-one.UI.Activo")} <select name="k">${op(T)}</select></label><label class="campo">${tr("fox-one.UI.Bando")} <select name="b">${op({ rojo: tr("fox-one.UI.Rojo"), azul: tr("fox-one.UI.Azul"), gris: tr("fox-one.UI.Neutral") })}</select></label><label class="campo">${tr("fox-one.UI.Entrada")} <select name="p">${op({ borde: tr("fox-one.UI.RefuerzoPorUnBordeAlAzar"), azar: tr("fox-one.UI.PosicionamientoAleatorio"), centro: tr("fox-one.UI.CentroDeLaMesa") })}</select></label>`, "Colocar", "fa-solid fa-plus"); if (!r) return;
  const e = canvas.scene, m = M.mesa(e), q = { x: m.x + m.lado / 2, y: m.y + m.lado / 2 }, p = r.p === "borde" ? await M.entradaRefuerzo(e) : r.p === "azar" ? await M.posicionAleatoria(e) : q;
  await M.colocar(e, r.k, { ...p, h: G.rumbo(p, q) || 0, bando: r.b }); if (r.p !== "centro") await N.tarjeta({ titulo: tr("fox-one.UI.Despliegue"), sub: `${T[r.k]}: ${p.nombre ? `borde ${p.nombre}, punto ${p.punto}` : `vertical ${p.caras[0]}, horizontal ${p.caras[1]}`}` });
}
async function dialogoZona() {
  const r = await pide(tr("fox-one.UI.AnadirZona"), `<label class="campo">${tr("fox-one.UI.Tipo")} <select name="t">${op({ nubes: tr("fox-one.UI.Nubes"), turbulencias: tr("fox-one.UI.Turbulencias"), peligroso: tr("fox-one.UI.TerrenoPeligroso"), cobertura: tr("fox-one.UI.Cobertura") })}</select></label><label class="campo">${tr("fox-one.UI.Altitud")} <select name="a">${op({ 0: "Todas", 1: "1", 2: "2", 3: "3" })}</select></label><label class="campo">${tr("fox-one.UI.Posicion")} <select name="p">${op({ azar: tr("fox-one.UI.PosicionamientoAleatorio"), clic: tr("fox-one.UI.ElegirEnElMapa") })}</select></label><p class="pista">${tr("fox-one.UI.PuedesMoverYEditarElContorno")}</p>`, "Colocar", "fa-solid fa-cloud"); if (!r) return;
  const e = canvas.scene, k = N.pxmm(e); let p; if (r.p === "clic") { const c = await (await import("./lienzo.mjs")).elegirPunto(tr("fox-one.UI.HazClicEnElCentroDe")); p = { x: c.x / k, y: c.y / k }; } else p = await M.posicionAleatoria(e);
  await M.crearZona(e, r.t, { ...p, alt: ["nubes", "turbulencias"].includes(r.t) ? +r.a : 0, i: Math.floor(Math.random() * 2) });
}
async function dialogoCondiciones() {
  const e = canvas.scene, c = N.condiciones(e), s = (n, t, v) => `<label class="campo">${t} <input type="number" min="0" max="9" name="${n}" value="${v ?? 0}"></label>`;
  const r = await pide(tr("fox-one.UI.CondicionesDeLaEscena"), `${s("noche", tr("fox-one.UI.OperacionNocturnaGuiadoVisual"), c.noche)}${s("viento", tr("fox-one.UI.PenalizadorAManiobra"), c.viento)}${s("radar", tr("fox-one.UI.PenalizadorARadar"), c.radar)}${s("av", tr("fox-one.UI.PenalizadorAAvionica"), c.av)}<label class="opcion"><input type="checkbox" name="extremo" ${c.extremo ? "checked" : ""}> <span>${tr("fox-one.UI.ClimaExtremo3ARadar")}</span></label>`, tr("fox-one.UI.GuardarCondiciones"), "fa-solid fa-check");
  if (r) await e.setFlag(N.ID, "condiciones", { ...c, noche: +r.noche, viento: +r.viento, radar: +r.radar, av: +r.av, extremo: !!r.extremo });
}
async function dialogoPvP() {
  const r = await pide(tr("fox-one.UI.EscenarioPvp"), `<label class="campo">${tr("fox-one.UI.Escenario")} <select name="k">${op(Object.fromEntries(Object.entries(ESCENARIOS).map(([k, s]) => [k, s.nombre])))}</select></label>`, "Preparar", "fa-solid fa-flag"); if (!r) return;
  const e = canvas.scene, s = ESCENARIOS[r.k], m = M.mesa(e), p = (x, y) => ({ x: m.x + x * m.lado, y: m.y + y * m.lado });
  await e.setFlag(N.ID, "condiciones", { ...N.condiciones(e), escenario: r.k, mision: "" }); await e.setFlag(N.ID, "pv", { azul: 0, rojo: 0 });
  if (r.k === "suministros") { await M.colocar(e, "globo", { ...p(0.5, 0.5), alt: 4, bando: "gris" }); await M.colocar(e, "globo", { ...await M.posicionAleatoria(e), alt: 4, bando: "gris" }); }
  if (r.k === "dominio") for (const [x, y, b] of [[0.08, 0.08, "rojo"], [0.92, 0.08, "gris"], [0.5, 0.5, "gris"], [0.08, 0.92, "gris"], [0.92, 0.92, "azul"]]) await M.colocar(e, "zona", { ...p(x, y), bando: b });
  await N.tarjeta({ titulo: s.nombre, sub: `${s.turnos} Rondas`, texto: `<b>${tr("fox-one.UI.Despliegue2")}</b> ${N.esc(s.despliegue)}<br><b>${tr("fox-one.UI.Victoria")}</b> ${N.esc(s.victoria)}` });
}
