/* Barra de cabina: elegir blanco y gastar los PA sobre el propio mapa */
import * as G from "./geometria.mjs";
import * as R from "./reglas.mjs";
import * as N from "./nucleo.mjs";
import * as J from "./juego.mjs";
import * as Vista from "./lienzo.mjs";
import { ayudas, esAuto } from "./chequeo.mjs";
import { alerta, Barra, Vuelo } from "./vuelo.mjs";
import { t as tr } from "./i18n.mjs";
const T = d => d.actor.system, BVR = "bvr";
const armasDe = d => d.actor.items.filter(i => i.type === "arma").sort((a, b) => a.sort - b.sort);

/** Qué puede hacer la ficha contra cada enemigo, de la mejor opción a la peor */
export function blancos(d) {
  return N.enemigos(d).map(o => {
    const armas = armasDe(d).map(i => {
      const w = i.system, pod = w.categoria === "pod", t = w.categoria === "bomba" ? { motivo: tr("fox-one.UI.SeSueltaAlSobrevolarUnBlanco"), prob: null } : pod ? { motivo: w.pod === "ewd" && !J.enVista(d, o) ? tr("fox-one.UI.FueraDeLos180Frontales") : "", prob: null } : J.tiro(d, i, o);
      return { id: i.id, item: i, nombre: i.name, pod, verbo: pod ? "Activar" : w.categoria === BVR ? "Lanzar" : "Disparar", ...t, motivo: w.perdida ? tr("fox-one.UI.Inutilizada") : !pod && w.quedan < 1 ? tr("fox-one.UI.SinUnidades") : w.categoria === "bomba" ? t.motivo : J.impedimentoActuar(d, pod ? null : w.categoria) || t.motivo, quedan: pod ? null : w.quedan };
    }).sort((a, b) => !!a.motivo - !!b.motivo);
    const mejor = Math.max(-1, ...armas.filter(a => !a.motivo && a.prob !== null).map(a => a.prob)), fijado = T(d).radar.objetivos.includes(o.uuid), sinRadar = T(o).alt === 0 || T(o).cat === "zona" ? tr("fox-one.UI.ElRadarNoSirveContraEste") : J.impedimentoActuar(d) || J.impedimentoFijar(d, o);
    return { o, id: o.id, nombre: o.name, img: o.texture.src, armas, mejor, fijado, sinRadar, probRadar: sinRadar ? null : J.pronosticoFijar(d, o), d: G.distancia(N.pieza(d), N.pieza(o)), datos: tr("fox-one.UI.PAltAlt", { p: o.actor.type === "caza" ? `VN ${T(o).vn}, ` : "", alt: T(o).alt }) };
  }).map(b => ({ ...b, cm: Math.round(b.d / 10), tono: b.mejor >= 0 ? "tiro" : b.probRadar !== null ? "radar" : "nada" })).sort((a, b) => b.mejor - a.mejor || (b.probRadar ?? -1) - (a.probRadar ?? -1) || a.d - b.d);
}

export class Cabina extends Barra {
  static DEFAULT_OPTIONS = { id: "fox-cabina", actions: {
    blanco: function (e, t) { this.elegir(this.ficha.parent.tokens.get(t.dataset.id)); }, soltar: function () { return this.hacer(() => J.soltarBlanco(this.ficha.actor, this.objetivo.uuid)); },
    disparar: function (e, t) { const o = this.objetivo; return this.hacer(() => J.atacar(this.ficha, this.ficha.actor.items.get(t.dataset.id), o)); }, fijar: function () { const o = this.objetivo; return this.hacer(() => J.fijar(this.ficha, o)); },
    terminar: function () { return this.hacer(() => J.terminar(this.ficha)); }, bombas: function () { return this.hacer(() => J.resolverBombas(this.ficha)); }, buscar: function () { return this.hacer(() => J.buscar(this.ficha)); }, radar: function () { return this.hacer(() => J.conmutarRadar(this.ficha)); }, eyectar: function () { return this.hacer(() => J.eyectar(this.ficha)); },
    concentracion: function () { return this.hacer(() => J.concentracion(this.ficha)); }, predestinado: function () { return this.hacer(() => J.predestinado(this.ficha)); },
    radio: function (e, t) { const o = this.ficha.parent.tokens.get(t.dataset.id); return this.hacer(() => J.ordenRadio(this.ficha, o)); }, datalink: function (e, t) { const o = this.ficha.parent.tokens.get(t.dataset.id), u = this.objetivo.uuid; return this.hacer(() => J.datalink(this.ficha, o, u)); } } };
  static PARTS = { barra: { template: `systems/${N.ID}/templates/cabina.hbs` } };
  static puede(d) { const s = d?.actor?.system; return !!s && d.actor.type === "caza" && d.actor.isOwner && N.fase() === "cabina" && !s.turno.actuado && (!!s.turno.respuesta || (s.estado === "vuelo" && s.paQuedan > 0)); }
  reiniciar() { this._nuevo = true; }
  /** Blanco elegido; mientras no se elija, el marcado en Foundry o el mejor */
  get objetivo() { return this.L.find(b => b.o === this._blanco)?.o ?? this.L[0]?.o ?? null; }
  elegir(o) { this._blanco = o; o?.object?.setTarget?.(true, { releaseOthers: true }); this._nuevo = true; this.render(); }
  /** Siguiente paso, en una frase */
  guia(b) {
    const s = T(this.ficha), pa = `${s.paQuedan} PA`;
    if (s.turno.respuesta) return tr("fox-one.UI.TeHanAtacadoPuedesResponderAhora");
    if (s.bombas.length) return tr("fox-one.UI.HasSoltadoBombasResuelvelasAntesDe");
    if (!b) return tr("fox-one.UI.NoHayEnemigosEnLaEscena");
    if (s.turno.ataques && b.mejor >= 0) return `${tr("fox-one.UI.PuedesLanzarUnSegundoMisilA")} <b>${N.esc(b.nombre)}</b> ${tr("fox-one.UI.ConElPaQueTeQueda")}`;
    if (s.turno.ataques) return tr("fox-one.UI.YaHasAtacadoPPaPara", { p: s.paQuedan > 1 ? tr("fox-one.UI.TeQuedan") : tr("fox-one.UI.TeQueda"), pa });
    if (b.mejor >= 0) return `${tr("fox-one.UI.PuedesDispararA")} <b>${N.esc(b.nombre)}</b>${tr("fox-one.UI.EligeUnArmaGasta1Pa")}`;
    if (b.probRadar !== null) return `${tr("fox-one.UI.NingunArmaPuedeAlcanzarA")} <b>${N.esc(b.nombre)}</b> ${tr("fox-one.UI.TodaviaFijarloEnElRadarPermite", { p: ayudas(this.ficha.actor, ["ra"]) })}`;
    return `${tr("fox-one.UI.NoPuedesActuarContra")} <b>${N.esc(b.nombre)}</b> ${tr("fox-one.UI.DesdeAquiEligeOtroBlancoO")}`;
  }
  detalle(a, b) {
    if (a.motivo) return `<b>${N.esc(a.nombre)}</b>: ${N.esc(a.motivo)}`; if (a.pod) return `<b>${N.esc(a.nombre)}</b>${tr("fox-one.UI.Gasta1Pa")}`;
    const cm = { bengalas: tr("fox-one.UI.Bengalas"), chaff: tr("fox-one.UI.Chaff") }[R.contramedida(a.item.system.g)]; return `<b>${N.esc(a.nombre)}</b> ${tr("fox-one.UI.ContraNombreProbPP2P3", { nombre: N.esc(b.nombre), prob: a.prob, p: a.pen.map(p => `${N.esc(p.t)} +${p.v}`).join(", ") || tr("fox-one.UI.SinPenalizadores"), p2: cm ? tr("fox-one.UI.AunPuedeRestarConCm", { cm }) : tr("fox-one.UI.NoAdmiteContramedidas"), p3: ayudas(this.ficha.actor, ["av"]) })}`;
  }
  async _prepareContext() {
    const d = this.ficha, a = d.actor, s = T(d); this.L = blancos(d); if (s.turno.respuesta) this._blanco ??= fromUuidSync(s.turno.respuesta); this._blanco ??= this.L.find(b => b.o === game.user.targets.first()?.document)?.o;
    const o = this.objetivo, b = this.L.find(x => x.o === o), otros = N.fichas(d.parent).filter(x => x.id !== d.id && T(x).bando === s.bando), sinPA = J.impedimentoActuar(d), cazas = otros.filter(x => x.actor.type === "caza"), libres = cazas.filter(x => !T(x).radar.objetivos.includes(o?.uuid) && T(x).radar.objetivos.length < T(x).maxFijados);
    return { nombre: d.name, alerta: alerta(d), pa: s.paQuedan, pas: Array.from({ length: Math.min(200, s.paMax) }, (_, i) => i < s.paQuedan), recursos: tr("fox-one.UI.BengalasValueChaffValue2", { value: s.bengalas.value, value2: s.chaff.value }), bombas: s.bombas.length, L: this.L.map(x => ({ ...x, activo: x.o === o })), b, guia: this.guia(b), acabar: !s.bombas.length && (!b || (b.mejor < 0 && b.probRadar === null)), sinPA, pvp: N.pvp(), radarOn: s.radar.encendido, conRadar: !!s.atributos.ra.valor, sinBuscar: J.impedimentoBuscar(d),
      concentracion: !!N.talento(a, "concentracion"), predestinado: !!N.talento(a, "predestinado"), radios: otros.filter(x => esAuto(x.actor)).map(x => ({ id: x.id, nombre: x.name })),
      hayAliados: cazas.length > 0, sinEnlace: sinPA || (!b?.fijado ? tr("fox-one.UI.EligeUnBlancoQueTengasFijado") : libres.length ? "" : tr("fox-one.UI.NingunAliadoPuedeRecibirEsteBlanco")), enlaces: b?.fijado ? libres.map(x => ({ id: x.id, nombre: x.name })) : [] };
  }
  async _onRender(c, o) {
    await super._onRender(c, o); if (!this.vigente()) return;
    const z = this.element.querySelector(".parte p"); for (const e of this.element.querySelectorAll("[data-arma]")) { const a = c.b.armas.find(x => x.id === e.dataset.arma), on = () => { z.innerHTML = this.detalle(a, c.b); Vista.cono(this.ficha, J.alcanceDe(a.item)); }, off = () => { z.innerHTML = c.guia; Vista.cono(this.ficha); }; e.addEventListener("pointerenter", on); e.addEventListener("pointerleave", off); e.addEventListener("focusin", on); e.addEventListener("focusout", off); }
    this.element.querySelector(".blancos [aria-pressed=true]")?.scrollIntoView({ block: "nearest", inline: "nearest" });
    this.encuadrar(c.b ? [N.pieza(c.b.o)] : []);
    Vista.abrirBlancos(this.ficha, c.L.map(x => ({ o: x.o, tono: x.tono, elegido: x.activo, texto: x.mejor >= 0 ? `${x.mejor} %` : x.fijado ? tr("fox-one.UI.Fijado2") : x.probRadar !== null ? tr("fox-one.UI.RadarProbradar", { probRadar: x.probRadar }) : `${x.cm} cm` })), t => this.elegir(t));
  }
}
/** Barra que corresponde a la ficha en este momento, o null */
export const barraDe = d => [Vuelo, Cabina].find(B => B.puede(d)) ?? null;
export function abrirBarra(d) { const B = barraDe(d); if (!B) { N.aviso(tr("fox-one.UI.PNoPuedeActuarAhora", { p: d?.name ?? tr("fox-one.UI.LaFicha") })); return false; } B.abrir(d); return true; }
