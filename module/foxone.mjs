/* Fox One: Air Combat Wargame para Foundry VTT (v13 y v14) */
import * as D from "./datos.mjs";
import * as N from "./nucleo.mjs";
import * as H from "./hojas.mjs";
import * as Vista from "./lienzo.mjs";
import * as J from "./juego.mjs";
import * as M from "./mision.mjs";
import * as A from "./anj.mjs";
import * as C from "./campania.mjs";
import { Barra } from "./vuelo.mjs";
import { abrirBarra, barraDe } from "./cabina.mjs";
import * as Auto from "./autopiloto.mjs";
import { Panel, panel } from "./panel.mjs";
import { registrarSoporte } from "./soporte.mjs";
import { t as tr, D as Dtxt } from "./i18n.mjs";

registrarSoporte({ id: "fox-one", tipo: "system", titulo: Dtxt("fox-one.Datos._.FoxOneAirCombatWargame", "Fox One: Air Combat Wargame"), repo: "https://github.com/elfonochasis/foundryvtt_foxone" });

const { ID } = N;

Hooks.once("init", () => {
  const aj = (k, name, hint, type, def, extra = {}) => game.settings.register(ID, k, { name, hint, scope: "world", config: true, type, default: def, ...extra });
  aj("modo", tr("fox-one.UI.ModoDeJuego"), tr("fox-one.UI.PveContraAnjPvpManualPvp"), String, "pve", { choices: { pve: "PvE", pvp: "PvP" }, onChange: () => { refrescar(); Auto.revisar(); } });
  aj("anjAuto", tr("fox-one.UI.MovimientoAutomaticoDeLosAnjPve"), tr("fox-one.UI.LosAnjSeActivanSolosEn"), String, "no", { choices: Auto.MODOS, onChange: () => { refrescar(); Auto.revisar(); } });
  aj("autoPausa", tr("fox-one.UI.PausaEntreActivacionesAutomaticasSegundo"), tr("fox-one.UI.TiempoQueEsperanLosAnjY"), Number, 1, { range: { min: 0, max: 5, step: 0.5 } });
  aj("misilAuto", tr("fox-one.UI.GuiadoAutomaticoDeMisiles"), tr("fox-one.UI.ElSistemaEligeLaPlantillaDe"), Boolean, false);
  aj("sinDialogo", tr("fox-one.UI.ChequeosRapidos"), tr("fox-one.UI.TiraSinAbrirElDialogoDe"), Boolean, false, { scope: "client" });
  aj("vueloAuto", tr("fox-one.UI.BarraAutomaticaEnTuTurno"), tr("fox-one.UI.CuandoTeTocaSeleccionaTuSiguiente"), Boolean, true, { scope: "client" });
  aj("efectos", tr("fox-one.UI.EfectosDeCombate"), tr("fox-one.UI.DisparosMisilesContramedidasRadarEImpact"), Boolean, true, { scope: "client" });
  aj("faseAuto", tr("fox-one.UI.AvanceAutomaticoDeFase"), tr("fox-one.UI.CuandoTodosHanActuadoElSistema"), Boolean, true, { onChange: () => Auto.revisar() });
  aj("panelInicio", tr("fox-one.UI.AbrirElPanelDeMisionAl"), "", Boolean, true, { scope: "client" });
  CONFIG.Actor.dataModels = { caza: D.CazaData, activo: D.ActivoData, piloto: D.PilotoData, escuadron: D.EscuadronData };
  CONFIG.Item.dataModels = { arma: D.ArmaData };
  CONFIG.Actor.trackableAttributes = { caza: { bar: ["blindaje", "fuel", "bengalas", "chaff"], value: ["vn", "alt"] }, activo: { bar: ["estr"], value: ["alt"] } };
  CONFIG.Combat.initiative = { formula: "1d20", decimals: 0 };
  N.registrarConsultas();
  const { DocumentSheetConfig: S } = foundry.applications.apps, reg = (doc, hoja, types, label) => S.registerSheet(doc, ID, hoja, { types, makeDefault: true, label });
  S.unregisterSheet(Actor, "core", foundry.appv1.sheets.ActorSheet); S.unregisterSheet(Item, "core", foundry.appv1.sheets.ItemSheet);
  reg(Actor, H.HojaCaza, ["caza"], tr("fox-one.UI.HojaDeCaza")); reg(Actor, H.HojaActivo, ["activo"], tr("fox-one.UI.HojaDeAnj")); reg(Actor, H.HojaPiloto, ["piloto"], tr("fox-one.UI.HojaDePiloto")); reg(Actor, H.HojaEscuadron, ["escuadron"], tr("fox-one.UI.HojaDeEscuadron")); reg(Item, H.HojaArma, ["arma"], tr("fox-one.UI.HojaDeArma"));
  Handlebars.registerHelper("fox-gi", n => new Handlebars.SafeString(`<i class="gi" style="mask-image:url(${N.icono(n)})" aria-hidden="true"></i>`)); Handlebars.registerHelper("fox-eq", (a, b) => a === b);
  game.foxone = { panel, volar: abrirBarra, maniobrar: J.maniobrar, atacar: J.atacar, danar: J.danar, danoEstructural: J.danoEstructural, desplegar: M.desplegar, batallaLibre: M.batallaLibre, activarANJ: A.activar, reponer: C.reponer };
});
Hooks.once("ready", () => { if (N.ajuste("panelInicio")) panel(); });

/* --- Refresco de vistas abiertas --- */
const abiertas = () => [...foundry.applications.instances.values()].filter(a => a.rendered && (a instanceof Panel || a instanceof H.HojaCaza || a instanceof H.HojaActivo || a instanceof H.HojaEscuadron || a instanceof Barra) && !a._ocupada && !a._o);
const refrescar = foundry.utils.debounce(() => { for (const a of abiertas()) if (!a.element.contains(document.activeElement) || !/^(INPUT|TEXTAREA|SELECT|PROSE-MIRROR)$/.test(document.activeElement.tagName)) a.render(); Vista.marcadores(); }, 120);
for (const h of ["updateCombat", "createCombat", "deleteCombat", "updateScene", "createToken", "deleteToken", "updateToken", "updateActor", "updateItem", "createItem", "deleteItem"]) Hooks.on(h, refrescar);
Hooks.on("targetToken", u => { if (u.id === game.user.id) refrescar(); });
Hooks.once("ready", () => document.fonts.load('700 20px "Saira Condensed"'));            // el lienzo no espera a las fuentes del CSS
Hooks.on("canvasReady", () => { Vista.preparar(); refrescar(); });
Hooks.on("canvasTearDown", () => Barra.cerrar());
Hooks.on(`${ID}.fx`, e => Vista.efecto(e));
Hooks.on("hoverToken", (t, dentro) => Vista.relaciones(dentro ? t.document : null));
Hooks.on("createChatMessage", m => { const e = m.getFlag(ID, "fx"); if (e) Vista.efecto(e); });
Hooks.on("updateToken", (d, ch, o) => { for (const t of o.foxTrazos ?? []) Vista.trazo(d.parent, t.ejes, t.color); if (d === Barra.ficha && !Barra.unica._o) Barra.unica.render(); });
/* La barra sigue a la selección: aparece con tu caza listo para actuar y se va al soltarlo */
const manejable = d => !!d && !d.actor?.system.anj && !N.esBot(d.actor) && !!barraDe(d);
const autoBarra = foundry.utils.debounce(() => { const t = canvas.tokens?.controlled ?? [], d = t[0]?.document; if (t.length === 1 && N.ajuste("vueloAuto") && N.combate() && manejable(d)) abrirBarra(d); else if (Barra.unica && !Barra.unica._o && (!Barra.unica.constructor.puede(Barra.ficha) || !t.some(x => x.document === Barra.ficha))) Barra.cerrar(); }, 60);
/** Te toca: selecciona tu siguiente caza. No quita la selección si estás mirando otra ficha */
const seguir = foundry.utils.debounce(() => {
  const c = N.combate(), e = canvas.scene; if (!c || !e || !N.ajuste("vueloAuto") || Barra.unica || game.paused || c.getFlag(ID, "transicion")) return;
  const sel = canvas.tokens.controlled[0]?.document; if (sel && (manejable(sel) || !sel.actor?.isOwner || sel.actor.type !== "caza" || sel.actor.system.anj)) return;
  const d = Auto.misTurnos(e).find(manejable); d?.object?.control({ releaseOthers: true });
}, 700);
for (const h of ["updateCombat", "updateActor", "canvasReady", "pauseGame"]) Hooks.on(h, seguir);
Hooks.on("controlToken", autoBarra); Hooks.on("updateCombat", (c, ch) => { if (ch.round !== undefined || ch.flags?.[ID]?.fase) autoBarra(); });
Hooks.on("renderTokenHUD", (hud, html) => { const d = hud.object?.document, raiz = html instanceof HTMLElement ? html : html[0]; if (!d || !barraDe(d)) return; const b = document.createElement("button"); b.type = "button"; b.className = "control-icon"; b.dataset.tooltip = tr("fox-one.UI.ActuarBarraDeVueloODe"); b.innerHTML = `<i class="fa-solid fa-jet-fighter-up" inert></i>`; b.addEventListener("click", () => { hud.close(); abrirBarra(d); }); raiz.querySelector(".col.left")?.append(b); });
Hooks.on("drawToken", t => Vista.distintivos(t));
Hooks.on("updateActor", (a, ch) => { for (const t of a.getActiveTokens()) Vista.distintivos(t); });
Hooks.on("updateActor", (a, ch, o, uid) => { if (uid === game.user.id && foundry.utils.hasProperty(ch, "system.bando")) H.cambioBando(a); });

for (const h of ["updateCombat", "createToken", "deleteToken", "updateToken", "updateActor", "canvasReady", "pauseGame"]) Hooks.on(h, Auto.revisar);

/* --- Valores por defecto y límites --- */
Hooks.on("preCreateActor", (a, datos) => {
  const caza = a.type === "caza", img = !datos.img || datos.img === "icons/svg/mystery-man.svg";
  const x = { ...(img ? { img: N.icono({ caza: "caza", activo: "instalacion", piloto: "piloto", escuadron: "escuadron" }[a.type]) } : {}) };
  if (!datos.prototypeToken?.texture?.src && ["caza", "activo"].includes(a.type)) x.prototypeToken = { texture: { src: M.fichaSrc(a) }, actorLink: caza, displayName: 30, disposition: a.system.bando === "rojo" ? -1 : 1, lockRotation: false };
  a.updateSource(x);
});
Hooks.on("preCreateItem", item => {
  const a = item.parent; if (!a || item.type !== "arma") return;
  if (["piloto", "escuadron"].includes(a.type)) return false; if (a.type !== "caza") return;
  if (a.items.filter(i => i.type === "arma").length >= 6) { N.aviso(tr("fox-one.UI.LaHojaDeCazaSoloTiene")); return false; }
  if (a.system.peso + item.system.peso > a.system.carga) { N.aviso(tr("fox-one.UI.NameSuperaLaCargaPesoDe", { name: item.name, peso: a.system.peso + item.system.peso, carga: a.system.carga })); return false; }
});
Hooks.on("preUpdateActor", (a, ch) => { const r = foundry.utils.getProperty(ch, "system.radar.objetivos"); if (r && a.type === "caza" && r.length > a.system.maxFijados) return false; });

/* --- Accesos: controles de escena, atajo y directorio --- */
Hooks.on("getSceneControlButtons", c => { const t = c.tokens?.tools; if (t) t.foxpanel = { name: "foxpanel", title: tr("fox-one.UI.PanelDeMisionFoxOne"), icon: "fa-solid fa-jet-fighter", button: true, order: 90, visible: true, onChange: () => panel() }; });
Hooks.once("init", () => {
  game.keybindings.register(ID, "panel", { name: tr("fox-one.UI.AbrirElPanelDeMision"), editable: [{ key: "KeyM", modifiers: ["Shift"] }], onDown: () => { panel(); return true; } });
  game.keybindings.register(ID, "vuelo", { name: tr("fox-one.UI.AbrirOCerrarLaBarraDe"), editable: [{ key: "KeyV", modifiers: ["Shift"] }], onDown: () => { const t = canvas.tokens.controlled[0]; if (Barra.ficha) Barra.cerrar(); else if (t) abrirBarra(t.document); return !!t; } });
  game.keybindings.register(ID, "cono", { name: tr("fox-one.UI.MostrarElConoDeAtaqueDe"), editable: [{ key: "KeyC", modifiers: ["Shift"] }], onDown: () => { const t = canvas.tokens.controlled[0]; if (t) Vista.cono(t.document, 0, 3000); return !!t; } });
});
Hooks.on("hotbarDrop", (b, d, slot) => { if (d.type !== "Item") return; fromUuid(d.uuid).then(async i => { if (i?.type !== "arma" || !i.parent) return; const m = await Macro.implementation.create({ name: i.name, type: "script", img: i.img, command: `const i = await fromUuid("${d.uuid}"); const f = i.parent.token ?? i.parent.getActiveTokens(true, true)[0]; if (f) game.foxone.atacar(f, i, game.user.targets.first()?.document);` }); await game.user.assignHotbarMacro(m, slot); }); return false; });
