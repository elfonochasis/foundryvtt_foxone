/* Barra de cabina: elegir blanco y gastar los PA sobre el propio mapa */
import * as G from "./geometria.mjs";
import * as R from "./reglas.mjs";
import * as N from "./nucleo.mjs";
import * as J from "./juego.mjs";
import * as Vista from "./lienzo.mjs";
import { ayudas, esAuto } from "./chequeo.mjs";
import { alerta, Barra, Vuelo } from "./vuelo.mjs";
const T = d => d.actor.system, BVR = "bvr";
const armasDe = d => d.actor.items.filter(i => i.type === "arma").sort((a, b) => a.sort - b.sort);

/** Qué puede hacer la ficha contra cada enemigo, de la mejor opción a la peor */
export function blancos(d) {
  return N.enemigos(d).map(o => {
    const armas = armasDe(d).map(i => {
      const w = i.system, pod = w.categoria === "pod", t = w.categoria === "bomba" ? { motivo: "Se suelta al sobrevolar un blanco en la Fase de Movimiento.", prob: null } : pod ? { motivo: w.pod === "ewd" && !J.enVista(d, o) ? "Fuera de los 180º frontales." : "", prob: null } : J.tiro(d, i, o);
      return { id: i.id, item: i, nombre: i.name, pod, verbo: pod ? "Activar" : w.categoria === BVR ? "Lanzar" : "Disparar", ...t, motivo: w.perdida ? "Inutilizada." : !pod && w.quedan < 1 ? "Sin Unidades." : w.categoria === "bomba" ? t.motivo : J.impedimentoActuar(d, pod ? null : w.categoria) || t.motivo, quedan: pod ? null : w.quedan };
    }).sort((a, b) => !!a.motivo - !!b.motivo);
    const mejor = Math.max(-1, ...armas.filter(a => !a.motivo && a.prob !== null).map(a => a.prob)), fijado = T(d).radar.objetivos.includes(o.uuid), sinRadar = T(o).alt === 0 || T(o).cat === "zona" ? "El radar no sirve contra este blanco." : J.impedimentoActuar(d) || J.impedimentoFijar(d, o);
    return { o, id: o.id, nombre: o.name, img: o.texture.src, armas, mejor, fijado, sinRadar, probRadar: sinRadar ? null : J.pronosticoFijar(d, o), d: G.distancia(N.pieza(d), N.pieza(o)), datos: `${o.actor.type === "caza" ? `VN ${T(o).vn}, ` : ""}Alt ${T(o).alt}` };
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
    if (s.turno.respuesta) return "Te han atacado: puedes responder ahora con 1 ataque.";
    if (s.bombas.length) return "Has soltado bombas: resuélvelas antes de seguir.";
    if (!b) return "No hay enemigos en la escena. Termina la activación.";
    if (s.turno.ataques && b.mejor >= 0) return `Puedes lanzar un segundo misil a <b>${N.esc(b.nombre)}</b> con el PA que te queda, usar el radar o terminar la activación.`;
    if (s.turno.ataques) return `Ya has atacado. ${s.paQuedan > 1 ? "Te quedan" : "Te queda"} ${pa} para el radar u otras acciones, o termina la activación.`;
    if (b.mejor >= 0) return `Puedes disparar a <b>${N.esc(b.nombre)}</b>. Elige un arma: gasta 1 PA y solo puedes atacar una vez.`;
    if (b.probRadar !== null) return `Ningún arma puede alcanzar a <b>${N.esc(b.nombre)}</b> todavía. Fijarlo en el radar permite lanzarle misiles de Medio y Largo Alcance y mejora el Cañón.${ayudas(this.ficha.actor, ["ra"])}`;
    return `No puedes actuar contra <b>${N.esc(b.nombre)}</b> desde aquí. Elige otro blanco o termina la activación.`;
  }
  detalle(a, b) {
    if (a.motivo) return `<b>${N.esc(a.nombre)}</b>: ${N.esc(a.motivo)}`; if (a.pod) return `<b>${N.esc(a.nombre)}</b>: gasta 1 PA.`;
    const cm = { bengalas: "Bengalas", chaff: "Chaff" }[R.contramedida(a.item.system.g)]; return `<b>${N.esc(a.nombre)}</b> contra ${N.esc(b.nombre)}: ${a.prob} %. ${a.pen.map(p => `${N.esc(p.t)} +${p.v}`).join(", ") || "Sin Penalizadores"}.${cm ? ` Aún puede restar con ${cm}.` : " No admite Contramedidas."}${ayudas(this.ficha.actor, ["av"])}`;
  }
  async _prepareContext() {
    const d = this.ficha, a = d.actor, s = T(d); this.L = blancos(d); if (s.turno.respuesta) this._blanco ??= fromUuidSync(s.turno.respuesta); this._blanco ??= this.L.find(b => b.o === game.user.targets.first()?.document)?.o;
    const o = this.objetivo, b = this.L.find(x => x.o === o), otros = N.fichas(d.parent).filter(x => x.id !== d.id && T(x).bando === s.bando), sinPA = J.impedimentoActuar(d), cazas = otros.filter(x => x.actor.type === "caza"), libres = cazas.filter(x => !T(x).radar.objetivos.includes(o?.uuid) && T(x).radar.objetivos.length < T(x).maxFijados);
    return { nombre: d.name, alerta: alerta(d), pa: s.paQuedan, pas: Array.from({ length: s.paMax }, (_, i) => i < s.paQuedan), recursos: `Bengalas ${s.bengalas.value}, Chaff ${s.chaff.value}`, bombas: s.bombas.length, L: this.L.map(x => ({ ...x, activo: x.o === o })), b, guia: this.guia(b), acabar: !s.bombas.length && (!b || (b.mejor < 0 && b.probRadar === null)), sinPA, pvp: N.pvp(), radarOn: s.radar.encendido, conRadar: !!s.atributos.ra.valor, sinBuscar: J.impedimentoBuscar(d),
      concentracion: !!N.talento(a, "concentracion"), predestinado: !!N.talento(a, "predestinado"), radios: otros.filter(x => esAuto(x.actor)).map(x => ({ id: x.id, nombre: x.name })),
      hayAliados: cazas.length > 0, sinEnlace: sinPA || (!b?.fijado ? "Elige un blanco que tengas fijado en el radar." : libres.length ? "" : "Ningún aliado puede recibir este blanco."), enlaces: b?.fijado ? libres.map(x => ({ id: x.id, nombre: x.name })) : [] };
  }
  async _onRender(c, o) {
    await super._onRender(c, o); if (!this.vigente()) return;
    const z = this.element.querySelector(".parte p"); for (const e of this.element.querySelectorAll("[data-arma]")) { const a = c.b.armas.find(x => x.id === e.dataset.arma), on = () => { z.innerHTML = this.detalle(a, c.b); Vista.cono(this.ficha, J.alcanceDe(a.item)); }, off = () => { z.innerHTML = c.guia; Vista.cono(this.ficha); }; e.addEventListener("pointerenter", on); e.addEventListener("pointerleave", off); e.addEventListener("focusin", on); e.addEventListener("focusout", off); }
    this.element.querySelector(".blancos [aria-pressed=true]")?.scrollIntoView({ block: "nearest", inline: "nearest" });
    this.encuadrar(c.b ? [N.pieza(c.b.o)] : []);
    Vista.abrirBlancos(this.ficha, c.L.map(x => ({ o: x.o, tono: x.tono, elegido: x.activo, texto: x.mejor >= 0 ? `${x.mejor} %` : x.fijado ? "Fijado" : x.probRadar !== null ? `Radar ${x.probRadar} %` : `${x.cm} cm` })), t => this.elegir(t));
  }
}
/** Barra que corresponde a la ficha en este momento, o null */
export const barraDe = d => [Vuelo, Cabina].find(B => B.puede(d)) ?? null;
export function abrirBarra(d) { const B = barraDe(d); if (!B) { N.aviso(`${d?.name ?? "La ficha"} no puede actuar ahora.`); return false; } B.abrir(d); return true; }
