/* Hojas de Caza, ANJ, Piloto, Escuadrón y Arma */
import * as R from "./reglas.mjs";
import * as G from "./geometria.mjs";
import * as N from "./nucleo.mjs";
import * as J from "./juego.mjs";
import * as C from "./campania.mjs";
import * as Vista from "./lienzo.mjs";
import { pronostico, chequear } from "./chequeo.mjs";
import { activar } from "./anj.mjs";
import { listaGiros, listaEspeciales } from "./vuelo.mjs";
import { abrirBarra, Cabina } from "./cabina.mjs";
import { fichaSrc } from "./mision.mjs";
import { MULTIROL, MULTIROL_LAB, MULTIROL_AVANZADO, ARMAS } from "./contenido.mjs";
import { t as tr } from "./i18n.mjs";
import { delFormulario } from "./guardado.mjs";
const { HandlebarsApplicationMixin } = foundry.applications.api, { ActorSheetV2, ItemSheetV2 } = foundry.applications.sheets;
const tpl = n => `systems/${N.ID}/templates/${n}.hbs`, pips = r => Array.from({ length: Math.min(200, Math.max(r.max, r.value)) }, (_, i) => ({ n: i + 1, lleno: i < r.value }));
const orden = x => x.atr ? Object.keys(R.ATR).indexOf(x.atr.k) : 9;                       // como en la Hoja de Caza impresa: Contramedidas, al final
const objetivo = () => game.user.targets.first()?.document ?? null;
const enriquecer = (h, d) => foundry.applications.ux.TextEditor.implementation.enrichHTML(h ?? "", { relativeTo: d, secrets: d.isOwner });

class HojaActor extends N.ConScroll(HandlebarsApplicationMixin(ActorSheetV2)) {
  /** Lo que el esquema rechazaría se ajusta o se queda como estaba: un solo valor malo no puede dejar la hoja sin guardar. */
  _processFormData(ev, form, fd) { return delFormulario(this, super._processFormData(ev, form, fd)); }
  static DEFAULT_OPTIONS = { classes: ["fox-one", "fox-hoja"], window: { resizable: true }, form: { submitOnChange: true, closeOnSubmit: false }, position: { width: 880, height: 820 },
    actions: { verImagen: function () { new foundry.applications.apps.ImagePopout({ src: this.actor.img, window: { title: this.actor.name } }).render({ force: true }); }, bando: function (e, t) { return this.actor.update({ "system.bando": t.dataset.bando }); },
      abrir: (e, t) => C.doc(t.dataset.uuid)?.sheet.render({ force: true }), item: function (e, t) { this.actor.items.get(t.closest("[data-item]").dataset.item)?.sheet.render({ force: true }); }, borrarItem: function (e, t) { this.actor.items.get(t.closest("[data-item]").dataset.item)?.delete(); } } };
  async _prepareContext(o) { const c = await super._prepareContext(o), a = this.actor; return { ...c, actor: a, s: a.system, editable: this.isEditable, gm: game.user.isGM, notas: await enriquecer(a.system.notas, a), bandos: ["azul", "rojo"].map(b => ({ b, activo: a.system.bando === b })) }; }
  get ficha() { return N.ficha(this.actor); }
  /** Ejecuta una acción sobre la ficha; evita dobles clics mientras se resuelve */
  async accion(fn) { if (this._ocupada) return; const d = this.ficha; if (!d) return N.aviso(tr("fox-one.UI.NameNoTieneFichaEnLa", { name: this.actor.name })); this._ocupada = true; this.element.classList.add("ocupada"); try { return await fn(d); } catch (e) { console.error(e); if (!/no hay GM/.test(e.message)) ui.notifications.error(tr("fox-one.UI.NoSePudoCompletarLaAccion", { message: e.message })); } finally { this._ocupada = false; this.element?.classList.remove("ocupada"); if (this.rendered) this.render(); } }
}

const act = fn => function (e, t) { return this.accion(d => fn.call(this, d, t)); };
export class HojaCaza extends HojaActor {
  static DEFAULT_OPTIONS = { classes: ["hoja-caza"], position: { width: 1160, height: 860 }, actions: {
    pip: function (e, t) { const k = t.dataset.recurso, n = +t.dataset.n, v = this.actor.system[k].value; return this.actor.update({ [`system.${k}.value`]: n === v ? n - 1 : n }); },
    planVN: function (e, t) { this.plan = { vn: +t.dataset.v, alt: this.plan?.alt ?? this.actor.system.alt }; Vista.borrar(); this.render(); }, planAlt: function (e, t) { this.plan = { ...this.plan, vn: this.plan?.vn ?? this.actor.system.vn, alt: +t.dataset.v }; this.render(); },
    elegir: function (e, t) { const p = this.plan = { vn: this.plan?.vn ?? this.navegacion().vn, alt: this.plan?.alt ?? this.actor.system.alt, tpl: t.dataset.tpl, lado: +t.dataset.lado, especial: t.dataset.especial }; if (this.ficha && !N.pvp()) this.previsualizar(p); this.render(); },
    ejecutar: act(async function (d) { const p = this.plan; if (!p?.tpl && !p?.especial) return; if (p.especial) await J.maniobraEspecial(d, p.especial); else await J.maniobrar(d, p); if (d.actor.system.turno.movido || !N.combate()) this.plan = null; }),
    volar: function () { const d = this.ficha; if (!d) return N.aviso(tr("fox-one.UI.ColocaLaFichaEnLaEscena")); if (abrirBarra(d)) this.minimize(); },
    bot: function () { return this.actor.update({ "system.bot": !this.actor.system.bot }); },
    recuperar: act((d, t) => J.recuperar(d, t.dataset.fuel === "1")), cono: function () { const d = this.ficha; if (d) Vista.cono(d, G.PULGADAS.MISIL, 4000); },
    fijar: act(d => { const o = objetivo(); return o?.actor ? J.fijar(d, o) : N.aviso(tr("fox-one.UI.MarcaUnBlancoTeclaTSobre")); }), soltar: function (e, t) { return J.soltarBlanco(this.actor, t.dataset.uuid); },
    buscar: act(d => J.buscar(d)), radar: act(d => J.conmutarRadar(d)), eyectar: act(d => J.eyectar(d)), radio: act(d => J.ordenRadio(d, objetivo())), terminar: act(d => J.terminar(d)), bombas: act(d => J.resolverBombas(d)),
    datalink: act((d, t) => J.datalink(d, objetivo(), t.dataset.uuid)), concentracion: act(d => J.concentracion(d)), predestinado: act(d => J.predestinado(d)), anj: act(d => activar(d)),
    disparar: act(function (d, t) { return J.atacar(d, this.actor.items.get(t.closest("[data-item]").dataset.item), objetivo()); }),
    unidad: function (e, t) { const i = this.actor.items.get(t.closest("[data-item]").dataset.item), n = +t.dataset.n, u = i.system.usadas; return i.update({ "system.usadas": n === u ? n - 1 : n }); },
    chequeo: function (e, t) { return chequear(this.actor, { titulo: tr("fox-one.UI.ChequeoDeAtr2", { atr: R.ATR[t.dataset.atr] }), ks: [t.dataset.atr] }); },
    sistema: function (e, t) { const k = t.dataset.sis, s = this.actor.system.estructura[k]; return this.actor.update({ [`system.estructura.${k}`]: s.roto ? { n: 0, roto: false } : s.n ? { n: s.n, roto: true } : { n: 1, roto: false } }); },
    capacidad: function (e, t) { const k = t.dataset.cap, s = this.actor.system.capacidades[k]; if (s.tiene && R.CAPACIDADES[k].uso) return this.actor.update({ [`system.capacidades.${k}.usado`]: !s.usado }); },
    reponer: function () { return C.reponer(this.actor); }, configurar: function () { return configurarArmas(this.actor); }, editar: function () { this.edicion = !this.edicion; this.render(); }, revivir: function () { return this.actor.update({ "system.estado": "vuelo", "system.vn": 1, "system.alt": Math.max(1, this.actor.system.alt) }).then(() => this.ficha?.update({ alpha: 1 })); }
  } };
  static PARTS = { hoja: { template: tpl("caza"), templates: [tpl("giros")] } };
  navegacion() { const op = J.opcionesNavegacion(this.actor), s = this.actor.system, vn = op.vn.includes(this.plan?.vn) ? this.plan.vn : op.vn.includes(s.vn) ? s.vn : op.vn[0], alt = op.alt.includes(this.plan?.alt) ? this.plan.alt : op.alt.includes(s.alt) ? s.alt : op.alt[0]; return { op, vn, alt }; }
  previsualizar(p) { const s = this.actor.system; if (p.especial) Vista.previsualizar(this.ficha, G.plantilla(p.especial === "tijeras" ? s.vn : 1, "recta"), 1, ["spartida", "immelmann"].includes(p.especial) ? 180 : 0); else Vista.previsualizar(this.ficha, G.plantilla(p.vn, p.tpl), p.lado); }
  async _prepareContext(o) {
    const c = await super._prepareContext(o), a = this.actor, s = a.system, { op, vn, alt } = this.navegacion(), d = this.ficha, obj = objetivo(), f = N.fase(), cond = N.condiciones(d?.parent), prohibe = J.girosProhibidos(a); if (this.plan) Object.assign(this.plan, { vn, alt });
    const sel = this.plan ?? {}, giros = listaGiros(a, vn, alt, { viento: cond.viento, sel });
    const p = N.pilotoDe(a), hayObj = d && obj?.actor && obj.id !== d.id, enemigo = hayObj && N.rival(d, obj);
    return Object.assign(c, { edicion: this.edicion && this.isEditable, fase: f, faseMov: !f || f === "movimiento", faseCab: !f || f === "cabina", enEscena: !!d, puedeCabina: Cabina.puede(d), puedeVolar: !!d && !s.turno.movido && s.estado !== "derribado" && (!f || f === "movimiento"), piloto: p, pvp: N.pvp(), obj: hayObj ? { nombre: obj.name, img: obj.texture.src, enemigo } : null,
      altsBarra: [1, 2, 3].map(v => v <= s.alt), hayCapacidades: Object.values(s.capacidades).some(x => x.tiene), recursos: [["blindaje", "Blindaje", "blindaje"], ["fuel", "Fuel", "fuel"], ["bengalas", "Bengalas", "bengalas"], ["chaff", "Chaff", "chaff"]].map(([k, n, i]) => ({ k, n, i, ...s[k], pips: pips(s[k]) })),
      ranuras: Array.from({ length: Math.min(200, s.maxFijados) }, (_, i) => { const u = s.radar.objetivos[i], t = u && C.doc(u); return u ? { uuid: u, nombre: t?.name ?? tr("fox-one.UI.BlancoPerdido") } : null; }), sinRadar: !s.atributos.ra.valor,
      sistemas: R.SISTEMAS.map((x, i) => ({ ...x, i: i + 1, ...s.estructura[x.id], atr: x.atr && { k: x.atr, n: R.ATR[x.atr], ...s.atributos[x.atr], vacio: !s.atributos[x.atr].valor }, p: x.atr ? `P${s.atributos[x.atr].p}` : "ESP" })).sort((x, y) => orden(x) - orden(y)),
      armas: a.items.filter(i => i.type === "arma").sort((x, y) => x.sort - y.sort).map(i => { const w = i.system, q = enemigo && w.categoria !== "pod" ? J.tiro(d, i, obj) : null; return { id: i.id, nombre: i.name, img: i.img, w, at: w.tipo === "at", marcas: Array.from({ length: Math.min(200, w.disparos) }, (_, n) => ({ n: n + 1, usada: n < w.usadas })), motivo: q?.motivo, prob: q?.prob ?? null, larga: q?.larga, bomba: w.categoria === "bomba", pod: w.categoria === "pod" }; }),
      excede: s.peso > s.carga, capacidades: Object.entries(R.CAPACIDADES).map(([k, x]) => ({ k, ...x, ...s.capacidades[k] })), vns: [1, 2, 3].map(v => ({ v, lleno: v <= s.vn, ok: op.vn.includes(v), sel: v === vn, real: v === s.vn })), alts: [3, 2, 1].map(v => ({ v, ok: op.alt.includes(v), sel: v === alt, real: v === s.alt })), posc: op.posc(vn), giros,
      especiales: listaEspeciales(a, { viento: cond.viento, sel }),
      listo: !!(sel.tpl || sel.especial), descontrol: ["perdida", "barrena"].includes(s.estado), derribado: s.estado === "derribado", talentoPA: !!N.talento(a, "concentracion"), talentoRonda: !!N.talento(a, "predestinado"), pas: Array.from({ length: Math.min(200, s.paMax) }, (_, i) => i < s.paQuedan), mejoras: s.mejoras.map(m => R.MEJORAS[m]?.letra + " " + R.MEJORAS[m]?.nombre).join(", "),
      pilotos: this.edicion ? game.actors.filter(x => x.type === "piloto" && x.system.vivo).map(x => ({ uuid: x.uuid, nombre: x.name, sel: x.uuid === s.piloto })) : [], rasgos: s.rasgos.map(k => R.RASGOS[k]).filter(Boolean) });
  }
  async _onRender(c, o) {
    await super._onRender(c, o); if (N.pvp()) return;
    for (const b of this.element.querySelectorAll("[data-action=elegir]")) { const ver = () => { if (this.ficha) this.previsualizar({ vn: this.navegacion().vn, tpl: b.dataset.tpl, lado: +b.dataset.lado, especial: b.dataset.especial }); }, fin = () => this.plan?.tpl || this.plan?.especial ? this.ficha && this.previsualizar(this.plan) : Vista.borrar(); b.addEventListener("pointerenter", ver); b.addEventListener("focus", ver); b.addEventListener("pointerleave", fin); b.addEventListener("blur", fin); }
  }
  _onClose(o) { super._onClose(o); Vista.borrar(); }
}
/** Configuración de armamento (p. 33 y 65-66) */
async function configurarArmas(a) {
  const s = a.system, multi = s.capacidades.multirol.tiene, esc = C.doc(s.escuadron), propias = a.items.filter(i => i.type === "arma"), claves = new Set(propias.map(i => i.system.clave));
  if (multi) { MULTIROL.forEach(k => claves.add(k)); if (!esc || esc.system.instalaciones.laboratorio) MULTIROL_LAB.forEach(k => claves.add(k)); if (!esc || esc.system.instalaciones.avanzado) MULTIROL_AVANZADO.forEach(k => claves.add(k)); }
  const lista = [...claves].filter(k => ARMAS[k]).map(k => `<option value="${k}">${tr("fox-one.UI.NombrePPesoP2P3", { nombre: ARMAS[k].nombre, p: ARMAS[k].tipo === "at" ? "*" : "", p2: ARMAS[k].p, p3: ARMAS[k].tipo === "aa" || ARMAS[k].tipo === "at" ? tr("fox-one.UI.PorUnidad") : "" })}</option>`).join("");
  const r = await N.pedir(null, { titulo: tr("fox-one.UI.CambiarArmamento"), html: `<label class="campo">${tr("fox-one.UI.Ranura")} <select name="slot">${propias.map(i => `<option value="${i.id}">${tr("fox-one.UI.SustituirNamePesoPeso", { name: N.esc(i.name), peso: i.system.peso })}</option>`).join("")}${propias.length < 6 ? `<option value="">${tr("fox-one.UI.RanuraLibre")}</option>` : ""}</select></label><label class="campo">${tr("fox-one.UI.Arma")} <select name="clave"><option value="">${tr("fox-one.UI.VaciarRanura")}</option>${lista}</select></label><label class="campo">${tr("fox-one.UI.Unidades")} <select name="n"><option>2</option><option>1</option></select></label><p class="pista">${tr("fox-one.UI.CargaPesoDeCargaMaximo2", { peso: s.peso, carga: s.carga })}</p>`, opciones: [{ id: "si", nombre: tr("fox-one.UI.Aplicar"), icono: "fa-solid fa-screwdriver-wrench" }] });
  if (!r) return; const vieja = a.items.get(r.slot), w = ARMAS[r.clave], n = w && ["canon", "pod"].includes(w.tipo) ? 1 : +r.n, peso = w ? w.p * n : 0;
  if (s.peso - (vieja?.system.peso ?? 0) + peso > s.carga) return N.aviso(tr("fox-one.UI.LaConfiguracionPesaPesoYLa", { peso: s.peso - (vieja?.system.peso ?? 0) + peso, carga: s.carga }));
  if (vieja) await vieja.delete(); if (w) await a.createEmbeddedDocuments("Item", [datosArma(r.clave, w, n, { sort: vieja?.sort ?? 1e6 })]);
}
export const iconoArma = w => ({ canon: "canon", pod: "guerra-electronica" })[w.tipo] ?? (w.a === "P" ? "bomba" : w.g === "V" ? "cohetes" : w.a === "C" ? (w.tipo === "at" ? "misil-tierra" : "misil-corto") : "misil-largo");
export const datosArma = (clave, w, n, extra = {}) => ({ name: w.nombre, type: "arma", img: N.icono(iconoArma(w)), sort: 0, system: { clave, tipo: w.tipo, pod: w.pod ?? "", g: w.g, a: w.a, d: w.d, peso: w.p * n, unidades: n, avanzada: !!w.avanzada }, ...extra });

export class HojaActivo extends HojaActor {
  static DEFAULT_OPTIONS = { classes: ["hoja-activo"], position: { width: 620, height: 720 }, actions: { anj: act(d => activar(d)), disparar: act(function (d, t) { return J.atacar(d, this.actor.items.get(t.closest("[data-item]").dataset.item), objetivo()); }),
    estr: function (e, t) { const n = +t.dataset.n, v = this.actor.system.estr.value; return this.actor.update({ "system.estr.value": n === v ? n - 1 : n }); }, rasgo: function (e, t) { return rasgo(this.actor, t.dataset.rasgo); },
    fijarObjetivo: function () { const o = objetivo(); return o ? this.actor.update({ "system.objetivo.blanco": o.uuid }) : N.aviso(tr("fox-one.UI.MarcaAntesUnBlanco")); }, punto: async function () { const p = await Vista.elegirPunto(tr("fox-one.UI.HazClicEnElPuntoDe")); return this.actor.update({ "system.objetivo.puntos": [...this.actor.system.objetivo.puntos, p] }); }, limpiarPuntos: function () { return this.actor.update({ "system.objetivo.puntos": [], "system.objetivo.blanco": "" }); } } };
  static PARTS = { hoja: { template: tpl("activo") } };
  async _prepareContext(o) {
    const c = await super._prepareContext(o), a = this.actor, s = a.system, d = this.ficha, obj = objetivo(), enemigo = d && obj?.actor && N.rival(d, obj);
    return Object.assign(c, { quedan: Math.max(0, s.estr.max - s.estr.value), estr: Array.from({ length: Math.min(200, s.estr.max) }, (_, i) => ({ n: i + 1, danado: i < s.estr.value })), categoria: { tierra: tr("fox-one.UI.UnidadDeTierra"), navio: tr("fox-one.UI.Navio"), estructura: tr("fox-one.UI.Estructura"), helicoptero: tr("fox-one.UI.Helicoptero"), dron: tr("fox-one.UI.Dron"), pesado: tr("fox-one.UI.BombarderoOAvionDeCarga"), globo: tr("fox-one.UI.Globo"), zona: tr("fox-one.Datos._.MarcadorDeZona") }[s.cat], armas: a.items.map(i => { const q = enemigo ? J.solucion(d, i.system, obj) : null; return { id: i.id, nombre: i.name, img: i.img, w: i.system, at: i.system.tipo === "at", motivo: q?.motivo, prob: q && !q.motivo ? pronostico(a, ["av"], q.pen) : null }; }),
      objetivos: R.OBJETIVOS, blanco: C.doc(s.objetivo.blanco)?.name, rasgos: Object.entries(R.RASGOS).map(([k, r]) => ({ k, ...r, activo: s.rasgos.includes(k) })), obj: obj && enemigo ? obj.name : "", recompensa: C.cr(s.recompensa) });
  }
}
const rasgo = (a, k) => a.update({ "system.rasgos": a.system.rasgos.includes(k) ? a.system.rasgos.filter(x => x !== k) : [...a.system.rasgos, k] });
HojaCaza.DEFAULT_OPTIONS.actions.rasgo = function (e, t) { return rasgo(this.actor, t.dataset.rasgo); };

export class HojaPiloto extends HojaActor {
  static DEFAULT_OPTIONS = { classes: ["hoja-piloto"], position: { width: 760, height: 760 }, actions: { insignia: function (e, t) { const k = t.dataset.k; return this.actor.update({ [`system.insignias.${k}`]: !this.actor.system.insignias[k] }); }, talentoUsado: function () { return this.actor.update({ "system.talentoUsado": !this.actor.system.talentoUsado }); }, supervivencia: function () { return C.tirarSupervivencia(C.doc(this.actor.system.escuadron), this.actor); }, retrato: function () { return new foundry.applications.apps.FilePicker.implementation({ type: "image", current: this.actor.img, callback: p => this.actor.update({ img: p }) }).render({ force: true }); } } };
  static PARTS = { hoja: { template: tpl("piloto") } };
  async _prepareContext(o) { const c = await super._prepareContext(o), s = this.actor.system; return Object.assign(c, { talentos: Object.entries(R.TALENTOS).map(([k, t]) => ({ k, ...t, sel: s.talento === k })), insignias: Object.entries(R.INSIGNIAS).map(([k, i]) => ({ k, ...i, tiene: s.insignias[k] })), escuadron: C.doc(s.escuadron), atrs: { "": "Ninguno", ...R.ATR } }); }
}
export class HojaEscuadron extends HojaActor {
  static DEFAULT_OPTIONS = { classes: ["hoja-escuadron"], position: { width: 980, height: 840 }, actions: { instalacion: function (e, t) { return C.construir(this.actor, t.dataset.k); }, base: function () { return C.mejorarBase(this.actor); }, piloto: function () { return C.nuevoPiloto(this.actor); }, logistica: function () { return C.faseLogistica(this.actor); },
    vender: function (e, t) { return C.vender(this.actor, C.doc(t.dataset.uuid)); }, reparar: function (e, t) { return C.reparar(this.actor, C.doc(t.dataset.uuid)); }, amc: function (e, t) { return C.amc(this.actor, C.doc(t.dataset.uuid)); }, inoperativo: function (e, t) { const a = C.doc(t.dataset.uuid); return a.update({ "system.inoperativo": !a.system.inoperativo }).then(() => this.render()); }, quitar: function (e, t) { return C.quitar(this.actor, t.dataset.campo, t.dataset.uuid); }, retrato: HojaPiloto.DEFAULT_OPTIONS.actions.retrato, emblema: async function () { const t = await N.dados("3d6"); return N.tarjeta({ actor: this.actor, titulo: tr("fox-one.UI.EmblemaDeEscuadron"), sub: tr("fox-one.UI.RepeticionDeContramedidasP", { p: t.caras.join(", ") }), dado: t.total, rolls: [t.roll] }); } } };
  static PARTS = { hoja: { template: tpl("escuadron") } };
  async _prepareContext(o) {
    const c = await super._prepareContext(o), e = this.actor, s = e.system, L = C.cazas(e), P = C.pilotos(e), mant = L.filter(a => !a.system.inoperativo).reduce((t, a) => t + a.system.mantenimiento, 0), v = R.validarPvP(L.map(a => ({ clase: a.system.clase, vc: a.system.vc })), s.modalidad in R.MODALIDADES ? s.modalidad : "estandar");
    return Object.assign(c, { creditos: s.creditos.toLocaleString("es"), hangar: L.map(a => ({ a, uuid: a.uuid, piloto: N.pilotoDe(a)?.name, rep: C.costeReparacion(e, a), repTxt: C.cr(C.costeReparacion(e, a).total) })), pilotos: P.map(p => ({ p, uuid: p.uuid, talento: R.TALENTOS[p.system.talento]?.nombre ?? tr("fox-one.UI.SinTalento"), insignias: Object.keys(R.INSIGNIAS).filter(k => p.system.insignias[k]).map(k => R.INSIGNIAS[k].nombre).join(", ") })), mant, excede: mant > s.capacidad, instalaciones: Object.entries(R.COSTE_INSTALACION).map(([clase, v]) => ({ clase, coste: C.cr(v), ok: R.ORDEN.indexOf(s.clase) >= R.ORDEN.indexOf(clase), L: Object.entries(R.INSTALACIONES).filter(([, i]) => i.clase === clase).map(([k, i]) => ({ k, ...i, tiene: s.instalaciones[k] })) })), modalidades: Object.entries(R.MODALIDADES).map(([k, m]) => ({ k, ...m, sel: k === s.modalidad })), pvp: v, maxVC: R.MODALIDADES[s.modalidad]?.vc, servicio: s.servicio.map((x, i) => ({ ...x, n: i + 1 })).reverse() });
  }
  async _onDropActor(ev, a) { if (!this.isEditable) return; if (a.type === "caza") return C.incorporar(this.actor, a); if (a.type === "piloto") return C.alistar(this.actor, a); return N.aviso(tr("fox-one.UI.SoloSePuedenAnadirCazasY")); }
}
export class HojaArma extends N.ConScroll(HandlebarsApplicationMixin(ItemSheetV2)) {
  /** Lo que el esquema rechazaría se ajusta o se queda como estaba: un solo valor malo no puede dejar la hoja sin guardar. */
  _processFormData(ev, form, fd) { return delFormulario(this, super._processFormData(ev, form, fd)); }
  static DEFAULT_OPTIONS = { classes: ["fox-one", "fox-hoja", "hoja-arma"], window: { resizable: true }, form: { submitOnChange: true, closeOnSubmit: false }, position: { width: 520, height: 540 } };
  static PARTS = { hoja: { template: tpl("arma") } };
  async _prepareContext(o) { const c = await super._prepareContext(o), i = this.item; return { ...c, item: i, s: i.system, editable: this.isEditable, desc: await enriquecer(i.system.descripcion, i), tipos: { aa: tr("fox-one.UI.AireAire"), at: tr("fox-one.UI.AireTierra"), canon: tr("fox-one.UI.Canon"), pod: tr("fox-one.UI.GuerraElectronica") }, guiados: { IR: tr("fox-one.UI.InfrarrojoIr"), A: tr("fox-one.UI.RadarActivoA"), SA: tr("fox-one.UI.RadarSemiactivoSa"), V: tr("fox-one.UI.VisualV"), L: tr("fox-one.UI.LaserL"), "-": tr("fox-one.UI.Ninguno") }, alcances: { VN3: tr("fox-one.UI.PrRectaDeVn3"), C: tr("fox-one.UI.CortoC"), M: tr("fox-one.UI.MedioM"), L: tr("fox-one.UI.LargoL"), P: tr("fox-one.UI.ProximidadP"), "-": tr("fox-one.UI.Ninguno") }, reglas: { canon: tr("fox-one.UI.MismaAltitudQueElBlancoAlt"), aasm: tr("fox-one.UI.AltitudIgualODiferenciadaEn1"), agsm: tr("fox-one.UI.ExigeVolarAAlt1O"), bvr: tr("fox-one.UI.BlancoFijadoDentroDelConoY"), bomba: tr("fox-one.UI.SeSueltaAlSobrevolarElBlanco"), pod: { ews: tr("fox-one.UI.PenalizadorDe2ALosEnemigos"), ewd: tr("fox-one.UI.ChequeoDeRadarPenalizadorDe4"), ewsd: tr("fox-one.UI.N3AlPenalizadorDeLosMisiles") }[i.system.pod] }[i.system.categoria] }; }
}
export async function cambioBando(actor) { for (const t of actor.getActiveTokens(false, true)) if (/assets\/fichas\//.test(t.texture.src)) await t.update({ "texture.src": fichaSrc(actor), disposition: actor.system.bando === "azul" ? 1 : actor.system.bando === "rojo" ? -1 : 0 }); }
