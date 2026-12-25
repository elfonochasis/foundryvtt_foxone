/* Fox One: Air Combat Wargame para Foundry VTT (v13 y v14) */
import * as D from "./datos.mjs";
import * as N from "./nucleo.mjs";
import * as H from "./hojas.mjs";
import * as Vista from "./lienzo.mjs";
import * as J from "./juego.mjs";
import * as M from "./mision.mjs";
import * as A from "./anj.mjs";
import * as C from "./campania.mjs";
import { volar, Vuelo } from "./vuelo.mjs";
import * as Auto from "./autopiloto.mjs";
import { Panel, panel } from "./panel.mjs";
import { registrarSoporte } from "./soporte.mjs";

registrarSoporte({ id: "fox-one", tipo: "system", titulo: "Fox One: Air Combat Wargame", repo: "https://github.com/elfonochasis/foundryvtt_foxone" });

const { ID } = N;

Hooks.once("init", () => {
  const aj = (k, name, hint, type, def, extra = {}) => game.settings.register(ID, k, { name, hint, scope: "world", config: true, type, default: def, ...extra });
  aj("modo", "Modo de juego", "PvE: contra ANJ. PvP: Manual PvP Alpha 1.2 (Iniciativa, sin vista previa de plantillas, sin Eyección, ataque simultáneo).", String, "pve", { choices: { pve: "PvE", pvp: "PvP" }, onChange: () => { refrescar(); Auto.revisar(); } });
  aj("anjAuto", "Movimiento automático de los ANJ (PvE)", "Los ANJ se activan solos en su turno, según la secuencia del Reglamento: jugador, ANJ enemigo más cercano y ANJ aliado. También se cambia en el Panel de Misión.", String, "no", { choices: Auto.MODOS, onChange: () => { refrescar(); Auto.revisar(); } });
  aj("autoPausa", "Pausa entre activaciones automáticas (segundos)", "Tiempo que esperan los ANJ y los bots antes de actuar.", Number, 1, { range: { min: 0, max: 5, step: 0.5 } });
  aj("misilAuto", "Guiado automático de misiles", "El sistema elige la Plantilla de Rumbo de los misiles de los jugadores en vez de preguntar al atacante.", Boolean, false);
  aj("sinDialogo", "Chequeos rápidos", "Tira sin abrir el diálogo de chequeo. No podrás declarar capacidades de un solo uso ni ajustes situacionales.", Boolean, false, { scope: "client" });
  aj("vueloAuto", "Barra de vuelo automática", "Al seleccionar tu caza en la Fase de Movimiento se despliega el abanico de plantillas sobre el mapa.", Boolean, true, { scope: "client" });
  aj("panelInicio", "Abrir el Panel de Misión al entrar", "", Boolean, true, { scope: "client" });
  CONFIG.Actor.dataModels = { caza: D.CazaData, activo: D.ActivoData, piloto: D.PilotoData, escuadron: D.EscuadronData };
  CONFIG.Item.dataModels = { arma: D.ArmaData };
  CONFIG.Actor.trackableAttributes = { caza: { bar: ["blindaje", "fuel", "bengalas", "chaff"], value: ["vn", "alt"] }, activo: { bar: ["estr"], value: ["alt"] } };
  CONFIG.Combat.initiative = { formula: "1d20", decimals: 0 };
  N.registrarConsultas();
  const { DocumentSheetConfig: S } = foundry.applications.apps, reg = (doc, hoja, types, label) => S.registerSheet(doc, ID, hoja, { types, makeDefault: true, label });
  S.unregisterSheet(Actor, "core", foundry.appv1.sheets.ActorSheet); S.unregisterSheet(Item, "core", foundry.appv1.sheets.ItemSheet);
  reg(Actor, H.HojaCaza, ["caza"], "Hoja de Caza"); reg(Actor, H.HojaActivo, ["activo"], "Hoja de ANJ"); reg(Actor, H.HojaPiloto, ["piloto"], "Hoja de Piloto"); reg(Actor, H.HojaEscuadron, ["escuadron"], "Hoja de Escuadrón"); reg(Item, H.HojaArma, ["arma"], "Hoja de Arma");
  Handlebars.registerHelper("fox-gi", n => new Handlebars.SafeString(`<i class="gi" style="mask-image:url(${N.icono(n)})" aria-hidden="true"></i>`)); Handlebars.registerHelper("fox-eq", (a, b) => a === b);
  game.foxone = { panel, volar, maniobrar: J.maniobrar, atacar: J.atacar, danar: J.danar, danoEstructural: J.danoEstructural, desplegar: M.desplegar, batallaLibre: M.batallaLibre, activarANJ: A.activar, reponer: C.reponer };
});
Hooks.once("ready", () => { if (N.ajuste("panelInicio")) panel(); });

/* --- Refresco de vistas abiertas --- */
const abiertas = () => [...foundry.applications.instances.values()].filter(a => a.rendered && (a instanceof Panel || a instanceof H.HojaCaza || a instanceof H.HojaActivo || a instanceof H.HojaEscuadron || a instanceof Vuelo) && !a._ocupada && !a._o);
const refrescar = foundry.utils.debounce(() => { for (const a of abiertas()) if (!a.element.contains(document.activeElement) || !/^(INPUT|TEXTAREA|SELECT|PROSE-MIRROR)$/.test(document.activeElement.tagName)) a.render(); Vista.marcadores(); }, 120);
for (const h of ["updateCombat", "createCombat", "deleteCombat", "updateScene", "createToken", "deleteToken", "updateToken", "updateActor", "updateItem", "createItem", "deleteItem"]) Hooks.on(h, refrescar);
Hooks.on("targetToken", u => { if (u.id === game.user.id) refrescar(); });
Hooks.once("ready", () => Promise.all([600, 700].map(p => document.fonts.load(`${p} 20px "Barlow Semi Condensed"`))));            // el lienzo no espera a las fuentes del CSS
Hooks.on("canvasReady", () => { Vista.preparar(); refrescar(); });
Hooks.on("canvasTearDown", () => Vuelo.cerrar());
Hooks.on("updateToken", (d, ch, o) => { for (const t of o.foxTrazos ?? []) Vista.trazo(d.parent, t.ejes, t.color); if (d === Vuelo.ficha && !Vuelo.unica._o) Vuelo.unica.render(); });
/* La barra de vuelo sigue a la selección: aparece con tu caza listo para mover y se va al soltarlo */
const autoVuelo = foundry.utils.debounce(() => { const t = canvas.tokens?.controlled ?? []; if (t.length === 1 && N.ajuste("vueloAuto") && N.combate() && !t[0].actor?.system.anj && !N.esBot(t[0].actor) && Vuelo.puede(t[0].document)) volar(t[0].document); else if (!Vuelo.puede(Vuelo.ficha) || !t.some(x => x.document === Vuelo.ficha)) Vuelo.cerrar(); }, 60);
Hooks.on("controlToken", autoVuelo); Hooks.on("updateCombat", (c, ch) => { if (ch.round !== undefined || ch.flags?.[ID]?.fase) autoVuelo(); });
Hooks.on("renderTokenHUD", (hud, html) => { const d = hud.object?.document, raiz = html instanceof HTMLElement ? html : html[0]; if (!d || !Vuelo.puede(d)) return; const b = document.createElement("button"); b.type = "button"; b.className = "control-icon"; b.dataset.tooltip = "Volar: abanico de plantillas"; b.innerHTML = `<i class="fa-solid fa-jet-fighter-up" inert></i>`; b.addEventListener("click", () => { hud.close(); volar(d); }); raiz.querySelector(".col.left")?.append(b); });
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
  if (a.items.filter(i => i.type === "arma").length >= 6) { N.aviso("La Hoja de Caza solo tiene 6 ranuras de Armamento."); return false; }
  if (a.system.peso + item.system.peso > a.system.carga) { N.aviso(`${item.name} supera la Carga: ${a.system.peso + item.system.peso} de ${a.system.carga}.`); return false; }
});
Hooks.on("preUpdateActor", (a, ch) => { const r = foundry.utils.getProperty(ch, "system.radar.objetivos"); if (r && a.type === "caza" && r.length > a.system.maxFijados) return false; });

/* --- Accesos: controles de escena, atajo y directorio --- */
Hooks.on("getSceneControlButtons", c => { const t = c.tokens?.tools; if (t) t.foxpanel = { name: "foxpanel", title: "Panel de Misión (Fox One)", icon: "fa-solid fa-jet-fighter", button: true, order: 90, visible: true, onChange: () => panel() }; });
Hooks.once("init", () => {
  game.keybindings.register(ID, "panel", { name: "Abrir el Panel de Misión", editable: [{ key: "KeyM", modifiers: ["Shift"] }], onDown: () => { panel(); return true; } });
  game.keybindings.register(ID, "vuelo", { name: "Abrir o cerrar la barra de vuelo del caza seleccionado", editable: [{ key: "KeyV", modifiers: ["Shift"] }], onDown: () => { const t = canvas.tokens.controlled[0]; if (Vuelo.ficha) Vuelo.cerrar(); else if (t) volar(t.document); return !!t; } });
  game.keybindings.register(ID, "cono", { name: "Mostrar el Cono de Ataque de la ficha seleccionada", editable: [{ key: "KeyC", modifiers: ["Shift"] }], onDown: () => { const t = canvas.tokens.controlled[0]; if (t) Vista.cono(t.document, 0, 3000); return !!t; } });
});
Hooks.on("hotbarDrop", (b, d, slot) => { if (d.type !== "Item") return; fromUuid(d.uuid).then(async i => { if (i?.type !== "arma" || !i.parent) return; const m = await Macro.implementation.create({ name: i.name, type: "script", img: i.img, command: `const i = await fromUuid("${d.uuid}"); const f = i.parent.token ?? i.parent.getActiveTokens(true, true)[0]; if (f) game.foxone.atacar(f, i, game.user.targets.first()?.document);` }); await game.user.assignHotbarMacro(m, slot); }); return false; });
