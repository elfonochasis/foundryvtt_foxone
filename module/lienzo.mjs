/* Capa visual: plantillas, Cono de Ataque, distintivos de VN/Alt y Marcadores sobre las fichas. Todo es local; nada se guarda en la escena. */
import * as G from "./geometria.mjs";
import * as N from "./nucleo.mjs";
export const COLOR = { azul: 0x2f74d0, verde: 0x18b574, amarillo: 0xe0dc24, naranja: 0xf26a21, rojo: 0xe02a22, misil: 0x9a6fa0 };
let capa = null, previa = null;
export function preparar() { capa?.destroy({ children: true }); capa = canvas.interface.addChild(new PIXI.Container()); capa.eventMode = "none"; previa = capa.addChild(new PIXI.Container()); }
const activa = escena => capa && !capa.destroyed && canvas.scene?.id === escena.id;
const k = () => N.pxmm(canvas.scene), pt = (g, P, c = true) => { const f = k(); g.drawPolygon(P.flatMap(p => [p.x * f, p.y * f])); if (c) g.closePath?.(); };

function dibujarPlantilla(cont, ejes, color) {
  const f = k(), g = cont.addChild(new PIXI.Graphics()), hex = COLOR[color] ?? 0xffffff;
  const linea = (P, w, c, a) => { g.lineStyle({ width: w * f, color: c, alpha: a, cap: "butt", join: "round" }); g.moveTo(P[0].x * f, P[0].y * f); for (const p of P.slice(1)) g.lineTo(p.x * f, p.y * f); };
  linea(ejes.flat(), 12, 0x0b0f12, 0.75); ejes.forEach((e, i) => linea(e, 11, hex, 0.85 - i * 0.22));
  for (const e of ejes.slice(0, -1)) { const a = e.at(-2), b = e.at(-1), h = G.rumbo(a, b), [x, y] = G.vec(h + 90); linea([{ x: b.x - x * 5.5, y: b.y - y * 5.5 }, { x: b.x + x * 5.5, y: b.y + y * 5.5 }], 1.6, 0xffffff, 0.95); }
  return g;
}
const caducar = (g, ms) => { if (ms) setTimeout(() => { if (!g.destroyed) g.destroy({ children: true }); }, ms); };
export function trazo(escena, ejes, color, ms) { if (activa(escena)) caducar(dibujarPlantilla(capa, ejes, color), ms); }
export function borrar() { if (previa && !previa.destroyed) previa.removeChildren().forEach(c => c.destroy({ children: true })); }
/** Vista previa del movimiento con la peana en su posición final */
export function previsualizar(d, tpl, lado = 1, giro = 0) {
  borrar(); if (!activa(d.parent)) return;
  const p = { ...N.pieza(d), h: N.pieza(d).h + giro }; dibujarPlantilla(previa, G.eje(p, tpl, lado), tpl.color);
  const g = previa.addChild(new PIXI.Graphics()), fin = G.poses(p, tpl, lado)[2], f = k(), [x, y] = G.vec(fin.h);
  g.lineStyle(2, 0xffffff, 0.95); g.beginFill(COLOR[tpl.color], 0.3); pt(g, G.esquinas(fin)); g.endFill(); g.moveTo(fin.x * f, fin.y * f); g.lineTo((fin.x + x * 16) * f, (fin.y + y * 16) * f);
}
export function cono(d, alcance, ms = 0) {
  if (!activa(d.parent)) return; if (!ms) borrar();
  const p = N.pieza(d), [a, b] = G.esquinas(p), l = G.vec(p.h - G.CONO), r = G.vec(p.h + G.CONO), L = (alcance || G.PULGADAS.MISIL) / Math.cos(G.CONO * Math.PI / 180), en = m => [{ x: a.x + l[0] * L * m, y: a.y + l[1] * L * m }, { x: b.x + r[0] * L * m, y: b.y + r[1] * L * m }];
  const g = (ms ? capa : previa).addChild(new PIXI.Graphics()), [fi, fd] = en(1), [mi, md] = en(2 / 3);
  g.lineStyle(2, 0x6a5ae0, 0.9); g.beginFill(0x4a4fd0, 0.18); pt(g, [a, fi, fd, b]); g.endFill(); g.lineStyle(1.5, 0xffffff, 0.6); g.moveTo(mi.x * k(), mi.y * k()); g.lineTo(md.x * k(), md.y * k()); caducar(g, ms);
}
export function circulo(d, mm) { if (!activa(d.parent)) return; const p = N.pieza(d), g = capa.addChild(new PIXI.Graphics()); g.lineStyle(3, 0xb05cff, 0.9); g.beginFill(0xb05cff, 0.12); g.drawCircle(p.x * k(), p.y * k(), (mm + 10) * k()); g.endFill(); caducar(g, 2500); }
export function pulso(d) { if (d.object) canvas.ping?.(d.object.center); }

/* --- Distintivos de la ficha: VN y Alt, activación y estados (equivalen a los Marcadores de cartón) --- */
const ICONOS = { movido: "movido", actuado: "actuado", perdida: "perdida", barrena: "barrena", ew: "guerra-electronica", dano: "dano" };
const texturas = {}; const textura = n => texturas[n] ??= foundry.canvas.loadTexture(N.icono(ICONOS[n]));
export async function distintivos(token) {
  const d = token.document, a = d.actor; token._fox?.destroy({ children: true }); token._fox = null;
  if (!N.enJuego(d) || (a.type === "activo" && !["helicoptero", "dron", "pesado", "globo"].includes(a.system.cat) && !a.system.turno.movido && !a.system.turno.actuado)) return;
  const s = a.system, c = token._fox = token.addChild(new PIXI.Container()), w = token.w, u = canvas.grid.size / 100; c.eventMode = "none";
  if (s.alt > 0) {
    const g = c.addChild(new PIXI.Graphics()), x = new foundry.canvas.containers.PreciseText(a.type === "caza" ? `VN ${s.vn}  A ${s.alt}` : `A ${s.alt}`, new PIXI.TextStyle({ fontFamily: "Barlow Semi Condensed", fontWeight: "600", fontSize: 22 * u, fill: 0xffffff }));
    x.anchor.set(0.5, 0.5); x.position.set(w / 2, -15 * u); g.beginFill(0x15191c, 0.88).lineStyle(1.5 * u, 0xf26a21, 1).drawRect(w / 2 - x.width / 2 - 7 * u, -28 * u, x.width + 14 * u, 26 * u).endFill(); c.addChild(x);
  }
  const L = [s.turno.actuado ? "actuado" : s.turno.movido ? "movido" : null, s.estado === "perdida" ? "perdida" : null, s.estado === "barrena" ? "barrena" : null, s.turno.ews || s.turno.ewd ? "ew" : null, a.type === "caza" && Object.values(s.estructura).some(e => e.n) ? "dano" : null].filter(Boolean);
  for (const [i, n] of L.entries()) {
    const t = await textura(n); if (c.destroyed || !t) return; const z = 30 * u, g = c.addChild(new PIXI.Graphics()), sp = c.addChild(new PIXI.Sprite(t));
    g.beginFill(n === "movido" || n === "actuado" ? (s.bando === "rojo" ? 0x7c1414 : 0x1d3a86) : 0x15191c, 1).lineStyle(1.5 * u, 0xffffff, 1).drawCircle(w + 4 * u, z / 2 + i * (z + 3 * u), z / 2).endFill(); sp.width = sp.height = z * 0.7; sp.anchor.set(0.5); sp.position.set(w + 4 * u, z / 2 + i * (z + 3 * u));
  }
}
/** Marcadores de Bombardeo pendientes */
let bombas = null;
export function marcadores() {
  if (!capa || capa.destroyed) return; bombas?.destroy({ children: true }); bombas = capa.addChild(new PIXI.Container());
  for (const d of canvas.scene.tokens) for (const b of d.actor?.system.bombas ?? []) { const g = bombas.addChild(new PIXI.Graphics()), f = k(); g.lineStyle(2, 0xffffff, 1); g.beginFill(d.actor.system.bando === "rojo" ? 0x7c1414 : 0x1d3a86, 0.95); g.drawCircle(b.x * f, b.y * f, 5 * f); g.endFill(); g.moveTo((b.x - 3) * f, b.y * f); g.lineTo((b.x + 3) * f, b.y * f); g.moveTo(b.x * f, (b.y - 3) * f); g.lineTo(b.x * f, (b.y + 3) * f); }
}
/** Espera un clic en el lienzo y devuelve el punto en píxeles de escena */
export const elegirPunto = texto => new Promise(res => { ui.notifications.info(texto); canvas.stage.once("pointerdown", ev => { const p = ev.getLocalPosition(canvas.stage); res({ x: p.x, y: p.y }); }); });
