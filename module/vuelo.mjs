/* Barra de vuelo: elegir y ejecutar la maniobra sobre el propio mapa */
import * as G from "./geometria.mjs";
import * as R from "./reglas.mjs";
import * as N from "./nucleo.mjs";
import * as J from "./juego.mjs";
import * as Vista from "./lienzo.mjs";
import { ayudas, pronostico } from "./chequeo.mjs";
import { t as tr, registraDatos } from "./i18n.mjs";
const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const sigla = k => k[0].toUpperCase() + k[1], NOMBRE = { recta: "Recta", suave: "Suave", media: "Media", cerrada: "Cerrada", naranja: "Naranja", roja: "Roja" };
const GIRO = { spartida: 180, immelmann: 180 };
/** Plantillas de una VN ordenadas como se ven desde la cabina: de la más cerrada a la izquierda a la más cerrada a la derecha. peligroso(tpl, lado): cruza Terreno Peligroso */
export function listaGiros(actor, vn, alt, { viento = 0, sel = {}, peligroso = () => false, misil = () => 0 } = {}) {
  const P = G.PR[vn], orden = [...[...P].reverse().filter(t => t.id !== "recta").map(t => [t, -1]), [P[0], 1], ...P.slice(1).map(t => [t, 1])], prohibe = J.girosProhibidos(actor);
  return orden.map(([t, lado]) => {
    const p = peligroso(t, lado), q = R.chequeoGiro({ vn, color: t.color, ascenso: alt - actor.system.alt, peligroso: p, viento });
    return { id: `${t.id}:${lado}`, plantilla: t, tpl: t.id, lado, color: t.color, misil: misil(t, lado), peligroso: p, chequeo: q, nombre: t.id === "recta" ? tr("fox-one.UI.Recta") : `${NOMBRE[t.id]} ${lado < 0 ? "izquierda" : "derecha"}`, svg: G.svgPlantilla(vn, t.id, lado), atr: q.atr.map(sigla).join(", "), bloqueada: prohibe && ["naranja", "rojo"].includes(t.color),
      prob: q.atr.length ? pronostico(actor, q.atr, q.pen, 0, actor.system.rasgos.includes("experto") ? [{ v: 2 }] : []) : null, activo: sel.tpl === t.id && sel.lado === lado };
  });
}
export const listaEspeciales = (actor, { viento = 0, sel = {} } = {}) => { const s = actor.system; return Object.entries(R.ESPECIALES).map(([k, e]) => ({ k, ...e, ok: e.vn.includes(s.vn) && e.alt.includes(s.alt) && (s.fuel.value > 0 || s.anj) && s.estado === "vuelo", req: e.vn.includes(s.vn) && e.alt.includes(s.alt) ? tr("fox-one.UI.SinFuel") : `VN ${e.vn.join("/")}${e.alt.length < 3 ? tr("fox-one.UI.AltP", { p: e.alt.join("/") }) : ""}`, prob: pronostico(actor, e.atr, [{ v: 8 + viento }], 0, [], { especial: true }), activo: sel.especial === k })); };
/** Tabla 1 en una frase, atributo por atributo */
export function siFalla({ vn, chequeo, peligroso }) {
  const T = chequeo.atr.map(k => { const f = R.falloGiro({ vn, fallos: [k], giro: chequeo.giro, peligroso }); return `${sigla(k)}: ${[f.virajeAnterior && "viraje anterior", f.vn && "-1 VN", f.dano && tr("fox-one.UI.DanoDeDano", { dano: f.dano })].filter(Boolean).join(" y ")}`; });
  return T.length ? tr("fox-one.UI.SiFallaP", { p: T.join("; ") }) : "";
}
/** Qué pasará al terminar el movimiento. Solo PvE: en PvP está prohibido medir en la Fase de Movimiento. */
export function parte(d, { tpl, lado = 1, giro = 0, alt, peligroso }, impacto) {
  const p = { ...N.pieza(d), h: N.pieza(d).h + giro }, E = G.eje(p, tpl, lado).flat(), fin = G.poses(p, tpl, lado)[2], A = [], nombres = L => L.map(o => o.name).join(", ");
  const enemigos = N.enemigos(d), cono = enemigos.filter(o => { const c = G.enCono(fin, N.pieza(o)); return c.dentro && c.d <= G.PULGADAS.MISIL; }), bombas = d.actor.items.some(i => i.type === "arma" && i.system.categoria === "bomba" && i.system.quedan > 0);
  const bajo = bombas ? enemigos.filter(o => o.actor.system.alt === 0 && E.some(q => G.dPoligonos(G.esquinas(N.pieza(o)), [q, q, q]) <= 5)) : [], choque = N.fichas(d.parent).filter(o => o.id !== d.id && o.actor.type === "caza" && N.rival(d, o) && o.actor.system.alt === alt && G.distancia(fin, N.pieza(o)) === 0);
  if (N.amenazas(d).misiles.some(m => !N.misilDe(m).movido)) { const f = impacto(G.eje(p, tpl, lado)); A.push(f ? { tono: "mal", t: tr("fox-one.UI.UnMisilPuedeAlcanzarteEnLa", { f }) } : { tono: "bien", t: tr("fox-one.UI.EsquivaLosMisiles") }); }
  if (cono.length) A.push({ tono: "bien", t: tr("fox-one.UI.EnElConoDeAtaqueCono", { cono: nombres(cono) }) }); if (bajo.length) A.push({ tono: "bien", t: tr("fox-one.UI.SobrevuelaBajo", { bajo: nombres(bajo) }) });
  if (choque.length) A.push({ tono: "mal", t: tr("fox-one.UI.RiesgoDeColisionChoque", { choque: nombres(choque) }) }); if (peligroso) A.push({ tono: "mal", t: tr("fox-one.UI.CruzaTerrenoPeligrosoAAlt1") });
  const m = d.parent.getFlag(N.ID, "mesa"); if (m && (fin.x < m.x || fin.y < m.y || fin.x > m.x + m.lado || fin.y > m.y + m.lado)) A.push({ tono: "mal", t: tr("fox-one.UI.TerminaFueraDeLaMesa") });
  return A;
}

/** Quién amenaza a la ficha, en una frase */
export function alerta(d) { const a = N.amenazas(d), L = L => L.map(o => o.name).join(", "); return [a.misiles.length && tr("fox-one.UI.PEnTuContra", { p: a.misiles.length === 1 ? tr("fox-one.UI.Misil") : `${a.misiles.length} misiles` }), a.radar.length && tr("fox-one.UI.EnElRadarDeRadar", { radar: L(a.radar) })].filter(Boolean).join(". "); }
/** Barra al pie del mapa. Solo hay una abierta: la de vuelo en la Fase de Movimiento o la de cabina en la de Cabina */
export class Barra extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = { classes: ["fox-one", "fox-vuelo"], window: { frame: false, positioned: false }, actions: { cerrar: () => Barra.cerrar() } };
  static unica = null;
  static get ficha() { return Barra.unica?.ficha ?? null; }
  static cerrar() { const v = Barra.unica; if (!v) return; Barra.unica = null; Vista.cerrarAbanico(); if (v.rendered) v.close({ animate: false }); }
  static abrir(d) { if (Barra.ficha === d && Barra.unica instanceof this) return; Barra.cerrar(); Barra.unica = new this(); Barra.unica.ficha = d; Barra.unica.reiniciar(); Barra.unica.render({ force: true }); }
  /** Falso si la barra ya no debe pintar nada en el mapa */
  vigente() { if (Barra.unica !== this) { this.close({ animate: false }); return false; } return !this._o; }
  encuadrar(puntos) { if (!this._nuevo) return; this._nuevo = false; Vista.encuadrar(this.ficha, puntos, innerHeight - this.element.getBoundingClientRect().top); }
  /** Oculta la barra mientras se resuelve la acción; vuelve si el jugador cancela o aún puede actuar */
  async hacer(fn) {
    if (this._o) return; this._o = true; const d = this.ficha; Vista.cerrarAbanico(); this.element?.classList.add("oculta");
    try { await fn(); } finally { this._o = false; this.element?.classList.remove("oculta"); if (Barra.unica === this) { if (this.constructor.puede(d)) { this.reiniciar(); this.render(); } else Barra.cerrar(); } }
  }
}
export class Vuelo extends Barra {
  static DEFAULT_OPTIONS = { id: "fox-vuelo", actions: {
    vn: function (e, t) { this.plan = { vn: +t.dataset.v, alt: this.plan.alt }; this._nuevo = true; this.render(); }, alt: function (e, t) { const { vn, tpl, lado } = this.plan; this.plan = { vn, alt: +t.dataset.v, tpl, lado }; this.render(); },
    elegir: function (e, t) { return this.elegir(t.dataset.especial ?? `${t.dataset.tpl}:${t.dataset.lado}`); }, predestinado: function () { return this.hacer(() => J.predestinado(this.ficha)); },
    ejecutar: function () { return this.ejecutar(); }, recuperar: function (e, t) { return this.hacer(() => J.recuperar(this.ficha, t.dataset.fuel === "1")); } } };
  static PARTS = { barra: { template: `systems/${N.ID}/templates/vuelo.hbs`, templates: [`systems/${N.ID}/templates/giros.hbs`] } };
  static puede(d) { const s = d?.actor?.system; return !!s && d.actor.type === "caza" && d.actor.isOwner && !s.turno.movido && s.estado !== "derribado" && N.enFase("movimiento"); }
  reiniciar() { const s = this.ficha.actor.system; this.plan = { vn: s.vn, alt: s.alt }; this._nuevo = true; }
  /** Opciones válidas del momento; ajusta el plan si la VN o la Alt han dejado de estar disponibles */
  calcular() {
    const d = this.ficha, a = d.actor, s = a.system, op = J.opcionesNavegacion(a), P = this.plan, cerca = (v, L) => L.includes(v) ? v : L.reduce((m, x) => Math.abs(x - v) < Math.abs(m - v) ? x : m); P.vn = cerca(P.vn, op.vn); P.alt = cerca(P.alt, op.alt);
    this.impacto = J.misilesContra(d); const viento = N.condiciones(d.parent).viento ?? 0, p0 = N.pieza(d), peligroso = N.pvp() || P.alt !== 1 ? undefined : (t, l) => J.cruzaPeligro(d, G.eje(p0, t, l), 1, G.poses(p0, t, l)[2]);
    this.giros = listaGiros(a, P.vn, P.alt, { viento, sel: P, peligroso, misil: N.pvp() ? undefined : (t, l) => this.impacto(G.eje(p0, t, l)) }); this.esp = listaEspeciales(a, { viento, sel: P }); return { s, op };
  }
  /** Datos de dibujo de una opción por su id */
  trazado(id) { if (!id) return null; const g = this.giros.find(x => x.id === id); if (g) return { tpl: g.plantilla, lado: g.lado, alt: this.plan.alt, peligroso: g.peligroso, g }; const e = this.esp.find(x => x.k === id); return e && { tpl: G.plantilla(id === "tijeras" ? this.ficha.actor.system.vn : 1, "recta"), lado: 1, giro: GIRO[id] ?? 0, alt: this.ficha.actor.system.alt + (id === "spartida" ? -1 : id === "immelmann" ? 1 : 0), e }; }
  get elegido() { return this.plan.especial ?? (this.plan.tpl ? `${this.plan.tpl}:${this.plan.lado}` : null); }
  /** Frase y avisos de la opción señalada o elegida */
  informe(id) {
    const x = this.trazado(id), P = this.plan; if (!x) return { resumen: N.pvp() ? tr("fox-one.UI.EligeUnaPlantillaEnPvpElegirla") : tr("fox-one.UI.PasaElRatonPorElAbanico"), avisos: [] };
    const posc = !x.e && J.opcionesNavegacion(this.ficha.actor).posc(P.vn) ? tr("fox-one.UI.Gasta1FuelPoscombustion") : "";
    const resumen = x.e ? `<b>${x.e.nombre}</b> ${tr("fox-one.UI.ProbChequeoDePGasta1", { prob: x.e.prob, p: x.e.atr.map(sigla).join(", "), exito: x.e.exito, fallo: x.e.fallo, p2: ayudas(this.ficha.actor, x.e.atr, { especial: true }) })}` : `<b>${x.g.nombre}</b>${x.g.atr ? tr("fox-one.UI.ProbChequeoDeAtrPAtr2", { prob: x.g.prob, atr: x.g.atr, p: siFalla({ vn: P.vn, chequeo: x.g.chequeo, peligroso: x.g.peligroso }), atr2: ayudas(this.ficha.actor, x.g.chequeo.atr) }) : tr("fox-one.UI.NoExigeChequeo")}${posc}`;
    return { resumen, avisos: N.pvp() ? [] : parte(this.ficha, x, this.impacto) };
  }
  async _prepareContext() {
    const { s, op } = this.calcular(), P = this.plan, perdida = s.estado === "perdida", descontrol = s.estado === "vuelo" ? "" : perdida ? tr("fox-one.UI.Perdida") : "Barrena", id = this.elegido, marca = (L, c, r) => L.map(v => ({ v, ok: op[c].includes(v), posc: c === "vn" && op.vn.includes(v) && op.posc(v), sel: v === P[c], real: v === r }));
    return { nombre: this.ficha.name, alerta: alerta(this.ficha), fuel: s.fuel.value, descontrol, consejo: perdida ? tr("fox-one.UI.ChequeoDeManiobraYVelocidadSi") : tr("fox-one.UI.ChequeoDeVelocidadManiobraYTasa2"), conFuel: perdida ? tr("fox-one.UI.SalirCon1Fuel") : tr("fox-one.UI.Gastar1Fuel3"), vns: marca([1, 2, 3], "vn", s.vn), alts: marca([3, 2, 1], "alt", s.alt), giros: this.giros, especiales: this.esp, predestinado: !!N.talento(this.ficha.actor, "predestinado"), listo: !!id, ...(descontrol ? {} : this.informe(id)) };
  }
  async _onRender(c, o) {
    await super._onRender(c, o); if (!this.vigente()) return; if (c.descontrol) return Vista.cerrarAbanico();
    for (const b of this.element.querySelectorAll("[data-action=elegir]:not(:disabled)")) { const id = b.dataset.especial ?? `${b.dataset.tpl}:${b.dataset.lado}`; b.addEventListener("pointerenter", () => this.senalar(id)); b.addEventListener("pointerleave", () => this.senalar(null)); b.addEventListener("focus", () => this.senalar(id)); b.addEventListener("blur", () => this.senalar(null)); }
    const p = N.pieza(this.ficha), ids = this.plan.especial ? [this.plan.especial] : this.giros.map(g => g.id);
    this.encuadrar(ids.map(i => this.trazado(i)).map(t => G.poses({ ...p, h: p.h + (t.giro ?? 0) }, t.tpl, t.lado)[2]));
    if (N.pvp()) return;
    Vista.abrirAbanico(this.ficha, this.giros.filter(g => !g.bloqueada).map(g => ({ id: g.id, tpl: g.plantilla, lado: g.lado, prob: g.prob, misil: g.misil })), { alSenalar: id => this.senalar(id), alElegir: id => id === this.elegido ? this.ejecutar() : this.elegir(id) });
    Vista.destacar(this.ficha, this.elegido, this.trazado(this.elegido));
  }
  /** Resalta sin redibujar la barra, para que responda al instante */
  senalar(id) {
    if (Barra.unica !== this || this._o) return; const v = id ?? this.elegido, { resumen, avisos } = this.informe(v), z = this.element?.querySelector(".parte");
    if (z) z.innerHTML = `<p>${resumen}</p>${avisos.length ? `<ul>${avisos.map(a => `<li class="${a.tono}">${N.esc(a.t)}</li>`).join("")}</ul>` : ""}`;
    this.element?.querySelectorAll("[data-action=elegir]").forEach(b => b.classList.toggle("senalado", !!id && (b.dataset.especial ?? `${b.dataset.tpl}:${b.dataset.lado}`) === id));
    if (!N.pvp()) Vista.destacar(this.ficha, v, this.trazado(v));
  }
  elegir(id) { const g = this.giros.find(x => x.id === id), { vn, alt } = this.plan; this.plan = g ? { vn, alt, tpl: g.tpl, lado: g.lado } : { vn, alt, especial: id }; this._nuevo = !g; return this.render(); }
  ejecutar() { const P = this.plan; if (!this.elegido) return; return this.hacer(() => P.especial ? J.maniobraEspecial(this.ficha, P.especial) : J.maniobrar(this.ficha, P)); }
}

registraDatos({ NOMBRE });
