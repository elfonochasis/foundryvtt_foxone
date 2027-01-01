/* Capa visual: plantillas, Cono de Ataque, distintivos de VN/Alt y Marcadores sobre las fichas. Todo es local; nada se guarda en la escena. */
import * as G from "./geometria.mjs";
import * as N from "./nucleo.mjs";
import { t as tr } from "./i18n.mjs";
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
/** Estela que se desvanece */
export function trazo(escena, ejes, color, ms = 2200) {
  if (!activa(escena)) return; const g = dibujarPlantilla(capa, ejes, color), t0 = performance.now();
  const paso = () => { if (g.destroyed) return canvas.app.ticker.remove(paso); const t = (performance.now() - t0) / ms; g.alpha = 0.5 * Math.min(1, Math.max(0, (1 - t) / 0.4)); if (t >= 1) { canvas.app.ticker.remove(paso); g.destroy({ children: true }); } };
  canvas.app.ticker.add(paso);
}
export function borrar() { if (previa && !previa.destroyed) previa.removeChildren().forEach(c => c.destroy({ children: true })); }
function dibujarCono(cont, p, alcance, fuerza = 1) {
  const [a, b] = G.esquinas(p), l = G.vec(p.h - G.CONO), r = G.vec(p.h + G.CONO), L = alcance / Math.cos(G.CONO * Math.PI / 180), en = m => [{ x: a.x + l[0] * L * m, y: a.y + l[1] * L * m }, { x: b.x + r[0] * L * m, y: b.y + r[1] * L * m }];
  const g = cont.addChild(new PIXI.Graphics()), [fi, fd] = en(1), [mi, md] = en(2 / 3);
  g.lineStyle(2, 0x8f86ff, 0.9 * fuerza); g.beginFill(0x4a4fd0, 0.18 * fuerza); pt(g, [a, fi, fd, b]); g.endFill(); g.lineStyle(1.5, 0xffffff, 0.6 * fuerza); g.moveTo(mi.x * k(), mi.y * k()); g.lineTo(md.x * k(), md.y * k()); return g;
}
export function cono(d, alcance, ms = 0) { if (!activa(d.parent)) return; if (!ms) borrar(); caducar(dibujarCono(ms ? capa : previa, N.pieza(d), alcance || G.PULGADAS.MISIL), ms); }
/** Silueta del caza en una pose: peana, morro y, si ya está cargada, la propia ficha */
function fantasma(cont, d, p, color, alfa = 0.75) {
  const f = k(), c = cont.addChild(new PIXI.Container()), g = c.addChild(new PIXI.Graphics()), [x, y] = G.vec(p.h), l = (p.l ?? G.BASE) / 2, tex = d.object?.texture;
  g.lineStyle(3, COLOR[color], 1); g.beginFill(0x0b0f12, 0.55); pt(g, G.esquinas(p)); g.endFill();
  const [vx, vy] = G.vec(p.h + 90), t = (m, n) => [(p.x + x * m + vx * n) * f, (p.y + y * m + vy * n) * f]; g.lineStyle(0); g.beginFill(COLOR[color], 1); g.drawPolygon([...t(l + 6, 0), ...t(l + 1, 4), ...t(l + 1, -4)]); g.endFill();
  if (tex?.valid !== false && tex) { const s = c.addChild(new PIXI.Sprite(tex)); s.anchor.set(0.5); s.position.set(p.x * f, p.y * f); s.width = (p.w ?? G.BASE) * f; s.height = (p.l ?? G.BASE) * f; s.angle = p.h; s.alpha = alfa; }
  return c;
}
/** Vista previa: plantilla completa, posición final y Cono de Ataque resultante */
export function previsualizar(d, tpl, lado = 1, giro = 0) {
  borrar(); if (!activa(d.parent)) return;
  const p = { ...N.pieza(d), h: N.pieza(d).h + giro }, fin = G.poses(p, tpl, lado)[2];
  dibujarCono(previa, fin, G.PULGADAS.MISIL, 0.55); dibujarPlantilla(previa, G.eje(p, tpl, lado), tpl.color); fantasma(previa, d, fin, tpl.color, 0.9);
}

function rotulo(c, texto, x, y, col = 0xffffff) {
  const u = canvas.grid.size / 100, b = c.addChild(new PIXI.Graphics()), t = c.addChild(new foundry.canvas.containers.PreciseText(texto, new PIXI.TextStyle({ fontFamily: tr("fox-one.UI.SairaCondensed"), fontWeight: "700", fontSize: 32 * u, fill: col })));
  t.anchor.set(0.5); t.position.set(x, y); b.beginFill(0x0b0f12, 0.85).drawRect(x - t.width / 2 - 8 * u, y - t.height / 2 - u, t.width + 16 * u, t.height + 2 * u).endFill();
}
/* --- Abanico de vuelo: todas las plantillas de la VN salen del morro y se eligen sobre el mapa --- */
let abanico = null;
export function cerrarAbanico() { abanico?.destroy({ children: true }); abanico = null; borrar(); }
/** L: [{ id, tpl, lado, prob }]. alSenalar(id | null), alElegir(id) */
export function abrirAbanico(d, L, { alSenalar, alElegir }) {
  cerrarAbanico(); if (!activa(d.parent)) return;
  const f = k(), p = N.pieza(d); abanico = canvas.interface.addChild(new PIXI.Container()); abanico.eventMode = "passive"; abanico.zIndex = 850; abanico.opciones = new Map();
  for (const o of L) {
    const c = abanico.addChild(new PIXI.Container()), E = G.eje(p, o.tpl, o.lado), fin = G.poses(p, o.tpl, o.lado)[2], g = c.addChild(new PIXI.Graphics()), Q = E.flat(), P = G.esquinas(fin);
    for (const [w, col, a] of [[5, 0x0b0f12, 0.7], [2.6, COLOR[o.tpl.color], 1]]) { g.lineStyle({ width: w * f, color: col, alpha: a, cap: "round", join: "round" }); g.moveTo(Q[0].x * f, Q[0].y * f); for (const q of Q.slice(1)) g.lineTo(q.x * f, q.y * f); }
    fantasma(c, d, fin, o.tpl.color, 0.6);
    if (o.prob !== null || o.misil) {
      const [x, y] = G.vec(fin.h); rotulo(c, [o.prob !== null && `${o.prob} %`, o.misil && "misil"].filter(Boolean).join(", "), (fin.x + x * 25) * f, (fin.y + y * 25) * f, o.misil ? 0xff7a6b : 0xffffff);
    }
    // Junto al morro todas se solapan: solo responden el último tramo y la silueta final
    c.eventMode = "static"; c.cursor = "pointer"; c.hitArea = { contains: (x, y) => { const q = { x: x / f, y: y / f }; return G.dentro(q, P) || G.dLinea(q, E[2]) <= 6; } };
    c.on("pointerover", () => alSenalar(o.id)); c.on("pointerout", () => alSenalar(null));
    c.on("pointerdown", ev => { if (ev.button !== 0) return; ev.stopPropagation(); alElegir(o.id); });
    abanico.opciones.set(o.id, c);
  }
}
/** Mueve la cámara solo si la ficha o alguno de los puntos (mm) quedaría fuera de la vista o tapado por la barra */
export function encuadrar(d, puntos, tapado) {
  const P = [N.pieza(d), ...puntos], f = k(), z = canvas.stage?.scale?.x; if (!d.object || !z || !activa(d.parent)) return;
  const xs = P.map(q => q.x * f), ys = P.map(q => q.y * f), m = 40, a = canvas.stage.toGlobal({ x: Math.min(...xs), y: Math.min(...ys) }), b = canvas.stage.toGlobal({ x: Math.max(...xs), y: Math.max(...ys) });
  if (a.x < m || a.y < m || b.x > innerWidth - m || b.y > innerHeight - tapado - m) canvas.animatePan({ x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 + tapado / 2 / z, duration: 250 });
}
/** Deja una opción en primer plano y atenúa el resto */
export function destacar(d, id, plan) {
  if (abanico) for (const [i, c] of abanico.opciones) c.alpha = !id ? 0.92 : i === id ? 0 : 0.38;
  if (!plan) return borrar(); previsualizar(d, plan.tpl, plan.lado, plan.giro ?? 0);
}
/** Blancos de la Fase de Cabina: marco y mejor probabilidad sobre cada enemigo; un clic lo elige. L: [{ o, texto, tono, elegido }] */
const TONO = { tiro: 0x5dff4f, radar: 0xffc53d, nada: 0x9aa6ac };
export function abrirBlancos(d, L, alElegir) {
  cerrarAbanico(); if (!activa(d.parent)) return; cono(d, G.PULGADAS.MISIL);
  const f = k(), u = canvas.grid.size / 100; abanico = canvas.interface.addChild(new PIXI.Container()); abanico.eventMode = "passive"; abanico.zIndex = 850; abanico.opciones = new Map();
  for (const { o, texto, tono, elegido } of L) {
    const c = abanico.addChild(new PIXI.Container()), g = c.addChild(new PIXI.Graphics()), p = N.pieza(o), m = 5, P = G.esquinas({ ...p, w: p.w + m * 2, l: p.l + m * 2 }), col = TONO[tono];
    if (elegido) { g.beginFill(col, 0.18); pt(g, P); g.endFill(); }
    for (const [w, h, a] of [[6, 0x0b0f12, 0.8], [elegido ? 4 : 2.5, col, 1]]) { g.lineStyle(w * u, h, a); for (const [i, q] of P.entries()) for (const r of [P[(i + 1) % 4], P[(i + 3) % 4]]) { g.moveTo(q.x * f, q.y * f); g.lineTo((q.x + (r.x - q.x) * 0.3) * f, (q.y + (r.y - q.y) * 0.3) * f); } }
    rotulo(c, texto, p.x * f, (p.y + G.BASE * 1.1 + p.l / 4) * f, col);
    c.eventMode = "static"; c.cursor = "pointer"; c.hitArea = { contains: (x, y) => G.dentro({ x: x / f, y: y / f }, P) };
    c.on("pointerdown", ev => { if (ev.button !== 0) return; ev.stopPropagation(); alElegir(o); });
  }
}

/* --- Efectos: solo decoran, el resultado ya está en la tarjeta de chat que los lanza --- */
/** Dibuja paso(g, t) con t de 0 a 1 y se limpia solo */
function animar(ms, paso) {
  const g = capa.addChild(new PIXI.Graphics()), t0 = performance.now();
  const tic = () => { if (g.destroyed) return canvas.app.ticker.remove(tic); const t = Math.min(1, (performance.now() - t0) / ms); g.clear(); paso(g, t); if (t >= 1) { canvas.app.ticker.remove(tic); g.destroy(); } };
  canvas.app.ticker.add(tic);
}
const azar = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, Math.random(), Math.random()));
const EFECTOS = {
  canon(de, a, { ok }) {                                                       // ráfaga de trazadoras; si falla, pasa junto al blanco
    const o = G.frontal(de), [x, y] = G.vec(G.rumbo(o, a) + 90), T = azar(12, (i, r) => ({ t0: i * 0.05, d: ok ? (r - 0.5) * 8 : 16 + r * 6 })), f = k();
    animar(800, (g, t) => { for (const b of T) { const u = (t - b.t0) / 0.4, L = ok ? 1 : 1.35; if (u < 0 || u > L) continue; const q = v => [(o.x + (a.x - o.x) * v + x * b.d * v) * f, (o.y + (a.y - o.y) * v + y * b.d * v) * f]; for (const [w, col] of [[2.4, 0x7a2a00], [1.2, 0xffe27a]]) { g.lineStyle(w * f, col, 1); g.moveTo(...q(Math.max(0, u - 0.1))); g.lineTo(...q(u)); } } });
  },
  misil(de, a, { ok }) {                                                       // sale recto, corrige hacia el blanco y deja humo
    const o = G.frontal(de), [vx, vy] = G.vec(de.h), [x, y] = G.vec(G.rumbo(o, a) + 90), D = G.dist(o, a), fin = ok ? a : { x: a.x + x * 26 + (a.x - o.x) * 0.25, y: a.y + y * 26 + (a.y - o.y) * 0.25 }, c = { x: o.x + vx * D * 0.5, y: o.y + vy * D * 0.5 }, f = k();
    const q = t => ({ x: (1 - t) ** 2 * o.x + 2 * t * (1 - t) * c.x + t * t * fin.x, y: (1 - t) ** 2 * o.y + 2 * t * (1 - t) * c.y + t * t * fin.y });
    animar(1300, (g, t) => { const u = Math.min(1, t / 0.68) ** 1.4; for (let i = 0; i <= 26; i++) { const v = i / 26; if (v > u) break; const p = q(v), e = Math.max(0, 1 - t * 0.9 - (u - v) * 0.5); g.beginFill(0xe9edef, e * 0.55); g.drawCircle(p.x * f, p.y * f, (1.4 + (u - v) * 4) * f); g.endFill(); } if (u < 1) { const p = q(u), b = q(Math.max(0, u - 0.05)); g.lineStyle(2.6 * f, 0x20262a, 1); g.moveTo(b.x * f, b.y * f); g.lineTo(p.x * f, p.y * f); g.lineStyle(0); g.beginFill(0xff9b3d, 1); g.drawCircle(b.x * f, b.y * f, 2.2 * f); g.endFill(); } });
  },
  lanzamiento(de) { const o = G.frontal(de), f = k(); animar(600, (g, t) => { g.beginFill(0xffb35c, 1 - t); g.drawCircle(o.x * f, o.y * f, (3 + 9 * t) * f); g.endFill(); }); },
  senuelos(de, n, col, vida) { const f = k(), S = azar(n * 6, (i, r, s) => ({ h: de.h + 180 + (i % 2 ? 1 : -1) * (25 + r * 60), v: 14 + s * 26 })); animar(vida, (g, t) => { for (const s of S) { const [x, y] = G.vec(s.h), m = s.v * (1 - (1 - t) ** 2); g.beginFill(col, 1 - t); g.drawCircle((de.x + x * m) * f, (de.y + y * m) * f, 1.6 * f); g.endFill(); } }); },
  bengalas(de, a, { n }) { this.senuelos(de, n, 0xffc861, 1300); },
  chaff(de, a, { n }) { this.senuelos(de, n * 2, 0xdfe8ee, 1700); },
  fijar(de, a, { ok }) {                                                       // el retículo se cierra sobre el blanco
    const f = k(), col = ok ? 0x5dff4f : 0xff5a4a; animar(1400, (g, t) => { const u = Math.min(1, t / 0.45), m = (ok ? 15 : 24) + 40 * (1 - u) ** 2, e = t > 0.7 ? (1 - t) / 0.3 : 1, z = m * 0.45; g.lineStyle(1.4 * f, col, e); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo((a.x + i * (m - z)) * f, (a.y + j * m) * f); g.lineTo((a.x + i * m) * f, (a.y + j * m) * f); g.lineTo((a.x + i * m) * f, (a.y + j * (m - z)) * f); } if (ok && t > 0.45) g.drawCircle(a.x * f, a.y * f, 4 * f); });
  },
  linea(de, a, col) { const f = k(); animar(1200, (g, t) => { const D = G.dist(de, a), n = Math.max(2, Math.round(D / 9)); for (const [w, c] of [[3.4, 0x0b0f12], [1.8, col]]) for (let i = 0; i < n; i++) { g.lineStyle(w * f, c, 1 - t); const u = (i + (t * 3) % 1) / n, v = Math.min(1, u + 0.5 / n); g.moveTo((de.x + (a.x - de.x) * u) * f, (de.y + (a.y - de.y) * u) * f); g.lineTo((de.x + (a.x - de.x) * v) * f, (de.y + (a.y - de.y) * v) * f); } }); },
  amenaza(de, a) { for (const e of [0, 1100, 2200]) setTimeout(() => { if (!capa.destroyed) this.linea(de, a, 0xff5a4a); }, e); },
  texto() {},
  enlace(de, a) { this.linea(de, a, 0x6fd3ff); },
  haz(de, a, { ok }) { this.linea(de, a, ok ? 0xc77dff : 0x8a7a94); },
  onda(de, a, { mm }) { const f = k(); animar(1500, (g, t) => { for (const e of [0, 0.25]) { const u = Math.max(0, t - e) / (1 - e); g.lineStyle(2 * f, 0xc77dff, 1 - u); g.beginFill(0xb05cff, 0.12 * (1 - u)); g.drawCircle(de.x * f, de.y * f, (10 + mm * u) * f); g.endFill(); } }); },
  impacto(de, a, { nivel }) {                                                  // 0 blindaje, 1 sin consecuencias, 2 estructural, 3 catastrófico
    const f = k(), R = [16, 9, 16, 26][nivel], col = nivel ? 0xff8a2a : 0x7fc4ff, S = azar(6 + nivel * 6, (i, r, s) => ({ h: r * 360, v: R * (0.8 + s) }));
    animar(500 + nivel * 200, (g, t) => { const u = 1 - (1 - t) ** 3; if (nivel) { g.beginFill(0xfff1c9, (1 - t) * 0.9); g.drawCircle(de.x * f, de.y * f, R * 0.5 * u * f); g.endFill(); } g.lineStyle(1.8 * f, col, 1 - t); g.drawCircle(de.x * f, de.y * f, (nivel ? R * u : R) * f); g.lineStyle(1.3 * f, col, 1 - t); for (const s of S) { const [x, y] = G.vec(s.h); g.moveTo((de.x + x * s.v * u * 0.6) * f, (de.y + y * s.v * u * 0.6) * f); g.lineTo((de.x + x * s.v * u) * f, (de.y + y * s.v * u) * f); } });
  },
  derribo(de) {                                                                // explosión y columna de humo
    this.impacto(de, null, { nivel: 3 }); const f = k(), H = azar(16, (i, r, s) => ({ t0: i * 0.04, x: (r - 0.5) * 16, y: -14 - s * 34, z: 4 + r * 6 }));
    animar(2600, (g, t) => { for (const h of H) { const u = (t - h.t0) / (1 - h.t0); if (u <= 0) continue; g.beginFill(0x1c1f21, 0.6 * (1 - u)); g.drawCircle((de.x + h.x * u) * f, (de.y + h.y * u) * f, h.z * (0.5 + u) * f); g.endFill(); } });
  }
};
export function efecto({ tipo, escena, de, a, texto, ...x }) {
  if (!capa || capa.destroyed || canvas.scene?.id !== escena || !N.ajuste("efectos")) return;
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches, p = a ?? de, f = k();
  if (!quieto && Object.hasOwn(EFECTOS, tipo)) EFECTOS[tipo](de, a, x);
  if (texto) setTimeout(() => canvas.scene?.id === escena && canvas.interface.createScrollingText({ x: p.x * f, y: (p.y - G.BASE / 2) * f }, texto, { duration: 1800, distance: quieto ? 0 : 60, anchor: CONST.TEXT_ANCHOR_POINTS.TOP, fontFamily: tr("fox-one.UI.SairaCondensed"), fontWeight: "700", fontSize: 40 * canvas.grid.size / 100, fill: 0xffffff, stroke: 0x0b0f12, strokeThickness: 6 }), !quieto && ["misil", "canon"].includes(tipo) ? 850 : 0);
}
/* --- Relaciones: quién fija a quién (al pasar el ratón) y a quién persigue cada misil (siempre) --- */
function guiones(g, a, b, col) { const f = k(), D = G.dist(a, b), n = Math.max(1, Math.round(D / 8)); for (const [w, c, e] of [[3, 0x0b0f12, 0.6], [1.5, col, 1]]) { g.lineStyle(w * f, c, e); for (let i = 0; i < n; i++) { const q = v => [(a.x + (b.x - a.x) * v) * f, (a.y + (b.y - a.y) * v) * f]; g.moveTo(...q(i / n)); g.lineTo(...q((i + 0.5) / n)); } } }
let relacion = null;
export function relaciones(d) {
  if (relacion && !relacion.destroyed) relacion.destroy(); relacion = null; if (!N.enJuego(d) || !activa(d.parent)) return;
  const p = N.pieza(d); relacion = capa.addChild(new PIXI.Graphics());
  for (const u of d.actor.system.radar?.objetivos ?? []) { const o = d.parent.tokens.find(t => t.uuid === u); if (N.enJuego(o)) guiones(relacion, p, N.pieza(o), 0x5dff4f); }
  for (const o of N.amenazas(d).radar) guiones(relacion, N.pieza(o), p, 0xffc53d);
}

/* --- Distintivos de la ficha: VN y Alt, activación y estados (equivalen a los Marcadores de cartón) --- */
const ICONOS = { movido: "movido", actuado: "actuado", perdida: "perdida", barrena: "barrena", ew: "guerra-electronica", dano: "dano" };
const texturas = {}; const textura = n => texturas[n] ??= foundry.canvas.loadTexture(N.icono(ICONOS[n]));
export async function distintivos(token) {
  const d = token.document, a = d.actor; token._fox?.destroy({ children: true }); token._fox = null;
  if (!N.enJuego(d) || (a.type === "activo" && !["helicoptero", "dron", "pesado", "globo"].includes(a.system.cat) && !a.system.turno.movido && !a.system.turno.actuado)) return;
  const s = a.system, c = token._fox = token.addChild(new PIXI.Container()), w = token.w, u = canvas.grid.size / 100; c.eventMode = "none";
  if (s.alt > 0) {
    const g = c.addChild(new PIXI.Graphics()), x = new foundry.canvas.containers.PreciseText(a.type === "caza" ? `VN ${s.vn} A ${s.alt}` : `A ${s.alt}`, new PIXI.TextStyle({ fontFamily: tr("fox-one.UI.SairaCondensed"), fontWeight: "700", fontSize: 24 * u, fill: 0xffffff }));
    x.anchor.set(0.5, 0.5); x.position.set(w / 2, -15 * u); g.beginFill(0x060b16, 0.9).lineStyle(1.5 * u, 0xff6a1a, 1).drawRect(w / 2 - x.width / 2 - 7 * u, -28 * u, x.width + 14 * u, 26 * u).endFill(); c.addChild(x);
  }
  const L = [s.turno.actuado ? "actuado" : s.turno.movido ? "movido" : null, s.estado === "perdida" ? "perdida" : null, s.estado === "barrena" ? "barrena" : null, s.turno.ews || s.turno.ewd ? "ew" : null, a.type === "caza" && Object.values(s.estructura).some(e => e.n) ? "dano" : null].filter(Boolean);
  for (const [i, n] of L.entries()) {
    const t = await textura(n); if (c.destroyed || !t) return; const z = 30 * u, g = c.addChild(new PIXI.Graphics()), sp = c.addChild(new PIXI.Sprite(t));
    g.beginFill(n === "movido" || n === "actuado" ? (s.bando === "rojo" ? 0x7c1414 : 0x1d3a86) : 0x15191c, 1).lineStyle(1.5 * u, 0xffffff, 1).drawCircle(w + 4 * u, z / 2 + i * (z + 3 * u), z / 2).endFill(); sp.width = sp.height = z * 0.7; sp.anchor.set(0.5); sp.position.set(w + 4 * u, z / 2 + i * (z + 3 * u));
  }
}
/** Marcadores de Bombardeo pendientes y rumbo de los misiles en vuelo */
let bombas = null;
export function marcadores() {
  if (!capa || capa.destroyed) return; bombas?.destroy({ children: true }); bombas = capa.addChild(new PIXI.Container());
  for (const m of N.misiles(canvas.scene)) { const o = canvas.scene.tokens.find(t => t.uuid === N.misilDe(m).objetivo); if (N.enJuego(o)) guiones(bombas.addChild(new PIXI.Graphics()), N.pieza(m), N.pieza(o), 0xff5a4a); }
  for (const d of canvas.scene.tokens) for (const b of d.actor?.system.bombas ?? []) { const g = bombas.addChild(new PIXI.Graphics()), f = k(); g.lineStyle(2, 0xffffff, 1); g.beginFill(d.actor.system.bando === "rojo" ? 0x7c1414 : 0x1d3a86, 0.95); g.drawCircle(b.x * f, b.y * f, 5 * f); g.endFill(); g.moveTo((b.x - 3) * f, b.y * f); g.lineTo((b.x + 3) * f, b.y * f); g.moveTo(b.x * f, (b.y - 3) * f); g.lineTo(b.x * f, (b.y + 3) * f); }
}
/** Espera un clic en el lienzo y devuelve el punto en píxeles de escena */
export const elegirPunto = texto => new Promise(res => { ui.notifications.info(texto); canvas.stage.once("pointerdown", ev => { const p = ev.getLocalPosition(canvas.stage); res({ x: p.x, y: p.y }); }); });
