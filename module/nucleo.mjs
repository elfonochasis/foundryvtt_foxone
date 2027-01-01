/* Servicios comunes: permisos, diálogos, tarjetas de chat, adaptación token <-> milímetros y zonas de la escena */
import * as G from "./geometria.mjs";
import { t as tr } from "./i18n.mjs";
export const ID = "fox-one";
export const esc = s => foundry.utils.escapeHTML ? foundry.utils.escapeHTML(String(s ?? "")) : Handlebars.escapeExpression(String(s ?? ""));
export const ajuste = k => game.settings.get(ID, k);
export const pvp = () => ajuste("modo") === "pvp";
export const icono = n => `systems/${ID}/assets/iconos/${n}.svg`;
export const aviso = t => { ui.notifications.warn(t); return null; };

/* --- Escritura: directa si el usuario es propietario; si no, la ejecuta el GM activo --- */
const PERMITIDO = /^(system\.|x$|y$|rotation$|alpha$|elevation$|hidden$|flags\.fox-one)/;
const OPS = {
  actualizar: async ({ uuid, datos, op }) => {
    const d = await fromUuid(uuid);
    if (!d || ![tr("fox-one.UI.Actor"), tr("fox-one.UI.Token"), tr("fox-one.UI.Item")].includes(d.documentName) || !Object.keys(foundry.utils.flattenObject(datos)).every(k => PERMITIDO.test(k))) throw new Error(tr("fox-one.UI.OperacionNoPermitida"));
    await d.update(datos, op ?? {}); return true;
  },
  misil: async ({ escena, datos }) => { if (!datos?.flags?.[ID]?.misil) throw new Error(tr("fox-one.UI.OperacionNoPermitida")); const [t] = await game.scenes.get(escena).createEmbeddedDocuments("Token", [datos]); return t.uuid; },
  localizar: async ({ escena, dato: { caza, x, y, nombre } }) => { const e = game.scenes.get(escena); await e.setFlag(ID, "localizados", [...e.getFlag(ID, "localizados") ?? [], { caza, x, y, nombre }]); return true; },
  retirar: async ({ uuid }) => { const d = await fromUuid(uuid); if (d?.getFlag?.(ID, "misil")) await d.delete(); return true; }
};
export async function gm(op, args) {
  if (game.user.isGM) return OPS[op](args);
  if (!game.users.activeGM) { aviso(tr("fox-one.UI.HaceFaltaUnDirectorDeJuego")); throw new Error(tr("fox-one.UI.FoxOneNoHayGmActivo")); }
  return game.users.activeGM.query(`${ID}.op`, { op, args }, { timeout: 30000 });
}
export async function escribir(doc, datos, op) { return doc.isOwner ? doc.update(datos, op ?? {}) : gm("actualizar", { uuid: doc.uuid, datos, op }); }

/* --- Decisiones del rival: se preguntan al propietario conectado del Activo --- */
export const responsable = actor => { if (!actor) return game.user; const act = game.users.filter(u => u.active); return act.find(u => !u.isGM && u.character?.id === actor?.id) ?? act.find(u => !u.isGM && actor?.testUserPermission(u, "OWNER")) ?? game.users.activeGM ?? game.user; };
async function preguntar({ titulo, html, icono: ic = "fa-solid fa-jet-fighter", opciones, fx: e }) {
  if (e) Hooks.callAll(`${ID}.fx`, e);
  return foundry.applications.api.DialogV2.wait({ window: { title: titulo, icon: ic }, classes: ["fox-one", "fox-dialogo"], content: html, rejectClose: false, modal: false,
    buttons: opciones.map((o, i) => ({ action: o.id, label: o.nombre, icon: o.icono, default: i === 0, callback: (ev, b) => ({ id: o.id, ...Object.fromEntries(new FormData(b.form)) }) })) });
}
/** Caza que juega solo en PvP. Es un Activo Jugador a todos los efectos: gasta Fuel, armas y Contramedidas */
export const esBot = actor => actor?.type === "caza" && !!actor.system.bot && pvp();
/** datos.bot: respuesta que da un bot, sin preguntar a nadie */
export async function pedir(actor, { bot = null, ...datos }) {
  if (esBot(actor)) return bot;
  const u = responsable(actor);
  if (u.id === game.user.id) return preguntar(datos);
  const espera = ui.notifications.info(tr("fox-one.UI.EsperandoLaDecisionDeName", { name: u.name }), { permanent: true });
  try { return await u.query(`${ID}.preguntar`, datos, { timeout: 90000 }); } catch { ui.notifications.info(tr("fox-one.UI.NameNoHaRespondidoSeContinua", { name: u.name })); return null; } finally { ui.notifications.remove(espera); }
}
export function registrarConsultas() {
  CONFIG.queries[`${ID}.op`] = ({ op, args }) => { if (!game.user.isGM || !OPS[op]) throw new Error(tr("fox-one.UI.OperacionNoPermitida")); return OPS[op](args); };
  CONFIG.queries[`${ID}.preguntar`] = preguntar;
}
export const confirmar = (actor, titulo, html, si = tr("fox-one.UI.Si"), no = "No") => pedir(actor, { titulo, html, bot: { id: "si" }, opciones: [{ id: "si", nombre: si, icono: "fa-solid fa-check" }, { id: "no", nombre: no, icono: "fa-solid fa-xmark" }] }).then(r => r?.id === "si");

/* --- Chat --- */
export async function tarjeta({ actor, titulo, sub = "", filas = [], dado, resultado, tono = "neutro", texto = "", rolls = [], fx }) {
  const f = filas.map(p => `<li><span>${esc(p.t)}</span><b>${p.v > 0 && !p.crudo ? "+" : ""}${esc(p.v)}</b></li>`).join("");
  const content = `<article class="fox-tarjeta tono-${tono}"><header>${actor?.img ? `<img src="${esc(actor.img)}" alt="">` : ""}<div><h3>${esc(titulo)}</h3><p>${esc(sub)}</p></div>${dado !== undefined ? `<strong class="dado" aria-label="${tr("fox-one.UI.ResultadoDelDado")}">${esc(dado)}</strong>` : ""}</header>${f ? `<ul>${f}</ul>` : ""}${resultado ? `<p class="veredicto">${esc(resultado)}</p>` : ""}${texto ? `<p class="detalle">${texto}</p>` : ""}</article>`;
  return ChatMessage.implementation.create({ content, rolls, speaker: ChatMessage.implementation.getSpeaker({ actor }), ...(fx ? { flags: { [ID]: { fx } } } : {}), sound: rolls.length ? CONFIG.sounds.dice : undefined });
}
export const dados = async formula => { const r = await new Roll(formula).evaluate(); return { roll: r, total: r.total, caras: r.dice.flatMap(d => d.results.map(x => x.result)) }; };

/* --- Token <-> mm. Una casilla de la escena equivale a una peana de 20 mm --- */
export const pxmm = esc_ => esc_.grid.size / G.BASE;
export function pieza(doc) {
  const k = pxmm(doc.parent), w = doc.width * G.BASE, l = doc.height * G.BASE;
  return { x: doc._source.x / k + w / 2, y: doc._source.y / k + l / 2, h: doc._source.rotation, w, l };
}
export const aToken = (doc, p) => { const k = pxmm(doc.parent); return { x: Math.round((p.x - doc.width * G.BASE / 2) * k), y: Math.round((p.y - doc.height * G.BASE / 2) * k), rotation: Math.round(((p.h % 360) + 360) % 360 * 10) / 10 }; };
/** Datos de un efecto visual entre dos fichas. Viaja en la tarjeta de chat para que lo vea toda la mesa */
export const fx = (tipo, d, o = null, x = {}) => d?.parent?.grid ? { tipo, escena: d.parent.id, de: pieza(d), a: o && pieza(o), ...x } : undefined;
export const misilDe = d => d?.getFlag?.(ID, "misil") ?? null;
export const enJuego = d => !!d?.actor && ["caza", "activo"].includes(d.actor.type) && d.actor.system.estado !== "derribado" && !d.hidden;
export const fichas = escena => escena.tokens.filter(enJuego);
export const rival = (a, b) => a.actor.system.bando !== b.actor.system.bando && (b.actor.system.bando !== "gris" || ["zona", "globo"].includes(b.actor.system.cat));
export const enemigos = d => fichas(d.parent).filter(o => o.id !== d.id && rival(d, o));
/** Quién le tiene en el radar y qué misiles le persiguen */
export const amenazas = d => ({ radar: enemigos(d).filter(o => o.actor.system.radar?.objetivos.includes(d.uuid)), misiles: misiles(d.parent).filter(m => misilDe(m).objetivo === d.uuid) });
export const misiles = escena => escena.tokens.filter(d => misilDe(d));
export const condiciones = escena => escena?.getFlag(ID, "condiciones") ?? {};
export const ficha = actor => actor?.token ?? actor?.getActiveTokens?.(true, true)[0] ?? null;

/* --- Zonas (Regiones de la escena marcadas como Nubes, Turbulencias, Terreno Peligroso o Cobertura) --- */
const poligonos = (region, k) => region.shapes.filter(s => s.type === "polygon" && !s.hole).map(s => { const P = []; for (let i = 0; i < s.points.length; i += 2) P.push({ x: s.points[i] / k, y: s.points[i + 1] / k }); return P; });
export function zonas(escena, p, alt) {
  const r = { nubes: false, turbulencias: false, peligroso: false, cobertura: false }, k = pxmm(escena);
  for (const reg of escena.regions) {
    const z = reg.getFlag(ID, "zona"); if (!z) continue;
    const P = poligonos(reg, k), dentro = P.length ? P.some(q => G.dentro(p, q)) : !!reg.object?.testPoint?.({ x: p.x * k, y: p.y * k }, 0);
    const nivel = !z.alt || z.alt === alt;
    if (z.tipo === "nubes" && nivel && (P.length ? P.some(q => G.contenida(p, q)) : dentro)) r.nubes = true;
    if (z.tipo === "turbulencias" && nivel && dentro) r.turbulencias = true;
    if (z.tipo === "peligroso" && dentro && alt <= 1) { r.cobertura = true; if (alt === 1) r.peligroso = true; }
    if (z.tipo === "cobertura" && dentro && alt <= 1) r.cobertura = true;
  }
  return r;
}
export const zonasDe = d => zonas(d.parent, pieza(d), d.actor.system.alt);

/* --- Ronda y fase --- */
export const combate = () => game.combat?.started ? game.combat : null;
export const fase = () => combate()?.getFlag(ID, "fase") ?? (combate() ? "movimiento" : null);
export const enFase = f => { const x = fase(); return !x || x === f; };
export const pilotoDe = actor => { try { const p = actor?.system?.piloto ? fromUuidSync(actor.system.piloto) : null; return p?.system ? p : null; } catch { return null; } };
export const talento = (actor, k) => { const p = pilotoDe(actor); return p && p.system.talento === k && !p.system.talentoUsado ? p : null; };
export const insignia = (actor, k) => !!pilotoDe(actor)?.system.insignias?.[k];
export const esperar = ms => new Promise(r => setTimeout(r, ms));
/** Conserva el desplazamiento vertical de la ventana al volver a dibujarla */
export const ConScroll = Base => class extends Base {
  async _preRender(c, o) { await super._preRender(c, o); this._scroll = this.element?.querySelector(".window-content")?.scrollTop ?? 0; }
  async _onRender(c, o) { await super._onRender(c, o); const w = this.element.querySelector(".window-content"); if (w && this._scroll) w.scrollTop = this._scroll; }
};
