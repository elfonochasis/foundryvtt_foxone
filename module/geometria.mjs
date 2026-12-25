/* Geometría pura, en milímetros. Rumbo en grados, 0 = arriba, sentido horario. Medidas tomadas de las Herramientas de Juego oficiales (escala 1:1). */
export const BASE = 20;                       // peana de 20 x 20 mm
export const PULGADAS = { VN1: 102, VN2: 153, VN3: 204, MISIL: 305 };
const recta = L => [[0, -L / 3, 0], [0, -2 * L / 3, 0], [0, -L, 0]];
/* Cada PR: final de sus fracciones 1, 2 y 3 como [x, y, giro], partiendo del frontal de la peana. Giro a derechas; a izquierdas se refleja. */
export const PR = {
  1: [ { id: "recta", color: "azul", p: recta(102) },
       { id: "suave", color: "azul", p: [[2.4, -31.1, 10], [11.5, -64.7, 18], [24.9, -91.8, 38]] },
       { id: "media", color: "azul", p: [[8.9, -26.3, 25], [27.9, -50.5, 54], [53.2, -61.1, 89]] },
       { id: "cerrada", color: "azul", p: [[6.8, -26.4, 18], [20.2, -51.8, 48], [47.7, -48.4, 112]] },
       { id: "naranja", color: "naranja", p: [[1.9, -30.2, 4], [10.6, -60.8, 38], [38.9, -52.3, 149]] } ],
  2: [ { id: "recta", color: "verde", p: recta(153) },
       { id: "suave", color: "verde", p: [[2.5, -45.7, 8], [13.9, -97.7, 19], [35.3, -139.6, 26]] },
       { id: "naranja", color: "naranja", p: [[8.9, -38.8, 21], [40.6, -77.5, 57], [79.3, -92.5, 88]] },
       { id: "roja", color: "rojo", p: [[4.8, -46.3, 9], [17.2, -96.6, 25], [57.2, -99.5, 135]] } ],
  3: [ { id: "recta", color: "amarillo", p: recta(204) },
       { id: "suave", color: "amarillo", p: [[4, -61.5, 7], [19.5, -128.9, 18], [42.6, -182.2, 25]] },
       { id: "roja", color: "rojo", p: [[6.9, -61, 11], [28.2, -126.7, 38], [76.8, -147.4, 99]] } ],
  misil: [ { id: "recta", color: "misil", p: recta(305) },
       { id: "suave", color: "misil", p: [[11.5, -94.6, 11], [37.9, -196.3, 19], [79.1, -286.7, 33]] },
       { id: "cerrada", color: "misil", p: [[26.9, -81.3, 27], [82.3, -166.4, 42], [151.8, -227.6, 58]] } ]
};
export const plantilla = (vn, id) => PR[vn].find(t => t.id === id);
export const anterior = (vn, id) => PR[vn][Math.max(0, PR[vn].findIndex(t => t.id === id) - 1)];

const RAD = Math.PI / 180;
export const norm = a => ((a + 180) % 360 + 360) % 360 - 180;
export const vec = h => [Math.sin(h * RAD), -Math.cos(h * RAD)];
export const rumbo = (a, b) => Math.atan2(b.x - a.x, a.y - b.y) / RAD;
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const aMundo = (o, x, y) => { const c = Math.cos(o.h * RAD), s = Math.sin(o.h * RAD); return { x: o.x + x * c - y * s, y: o.y + x * s + y * c }; };

/* pieza = {x, y, h, w?, l?}: centro, rumbo y tamaño de la peana */
export const frontal = p => aMundo(p, 0, -(p.l ?? BASE) / 2);
export const esquinas = p => { const w = (p.w ?? BASE) / 2, l = (p.l ?? BASE) / 2; return [[-w, -l], [w, -l], [w, l], [-w, l]].map(([x, y]) => aMundo(p, x, y)); };

/** Poses al final de cada fracción: el lado trasero de la peana queda alineado con el corte de la plantilla. */
export function poses(pieza, tpl, lado = 1) {
  const f = { ...frontal(pieza), h: pieza.h }, l = (pieza.l ?? BASE) / 2;
  return tpl.p.map(([x, y, g]) => { const q = aMundo(f, x * lado, y), h = pieza.h + g * lado, [vx, vy] = vec(h); return { ...pieza, x: q.x + vx * l, y: q.y + vy * l, h, corte: q }; });
}
/** Eje de la plantilla por fracciones (curva de Hermite entre cortes): [[{x,y}...], [...], [...]] */
export function eje(pieza, tpl, lado = 1, pasos = 10) {
  const f = { ...frontal(pieza), h: pieza.h }; let a = { x: 0, y: 0, g: 0 };
  return tpl.p.map(([x, y, g]) => {
    const b = { x: x * lado, y, g: g * lado }, L = Math.hypot(b.x - a.x, b.y - a.y), [ax, ay] = vec(a.g), [bx, by] = vec(b.g), out = [];
    for (let i = 0; i <= pasos; i++) {
      const t = i / pasos, t2 = t * t, t3 = t2 * t, h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
      out.push(aMundo(f, h00 * a.x + h10 * L * ax + h01 * b.x + h11 * L * bx, h00 * a.y + h10 * L * ay + h01 * b.y + h11 * L * by));
    }
    a = b; return out;
  });
}

/** Recorrido fluido de la peana: por cada fracción, `sub` poses siguiendo la curva. La última de cada fracción es la pose reglamentaria. */
export function trayecto(pieza, tpl, lado = 1, sub = 3) {
  const fino = eje(pieza, tpl, lado, sub * 4), fin = poses(pieza, tpl, lado), l = (pieza.l ?? BASE) / 2;
  return fino.map((P, f) => Array.from({ length: sub }, (_, i) => {
    if (i === sub - 1) return fin[f];
    const j = (i + 1) * 4, h = pieza.h + norm(rumbo(P[j - 1], P[j + 1]) - pieza.h), av = f ? l : l * (2 * (i + 1) / sub - 1), [x, y] = vec(h);      // la peana pasa de tocar la plantilla con el frontal a tocarla con la trasera
    return { ...pieza, x: P[j].x + x * av, y: P[j].y + y * av, h };
  }));
}
/** Distancia de un punto a una línea quebrada */
export const dLinea = (p, L) => { let m = Infinity; for (let i = 1; i < L.length; i++) m = Math.min(m, dSeg(p, L[i - 1], L[i])); return m; };

/* --- Cono de Ataque: bordes desde las esquinas del frontal, abiertos 19º (plantilla oficial) --- */
export const CONO = 19;
function recortar(poli, o, nx, ny) {            // semiplano (p-o)·n >= 0
  const out = [], d = p => (p.x - o.x) * nx + (p.y - o.y) * ny;
  poli.forEach((a, i) => { const b = poli[(i + 1) % poli.length], da = d(a), db = d(b);
    if (da >= 0) out.push(a);
    if (da * db < 0) { const t = da / (da - db); out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }); } });
  return out;
}
const dSeg = (p, a, b) => { const vx = b.x - a.x, vy = b.y - a.y, L = vx * vx + vy * vy, t = L ? Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / L)) : 0; return Math.hypot(p.x - a.x - vx * t, p.y - a.y - vy * t); };
const lados = P => P.map((a, i) => [a, P[(i + 1) % P.length]]);
export const dentro = (p, P) => { let r = false; for (const [a, b] of lados(P)) if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) r = !r; return r; };
export function dPoligonos(A, B) {
  if (A.some(p => dentro(p, B)) || B.some(p => dentro(p, A))) return 0;
  let m = Infinity; for (const [a, b] of lados(A)) for (const p of B) m = Math.min(m, dSeg(p, a, b)); for (const [a, b] of lados(B)) for (const p of A) m = Math.min(m, dSeg(p, a, b)); return m;
}
/** Parte de la peana del blanco que cae dentro del cono: {dentro, distancia desde el frontal}. */
export function enCono(tirador, blanco) {
  const [fi, fd] = esquinas(tirador), li = vec(tirador.h - CONO), ld = vec(tirador.h + CONO), f = vec(tirador.h);
  let P = esquinas(blanco);
  P = recortar(P, fi, f[0], f[1]); if (P.length) P = recortar(P, fi, -li[1], li[0]); if (P.length) P = recortar(P, fd, ld[1], -ld[0]);
  return P.length ? { dentro: true, d: dPoligonos([fi, fd], P) } : { dentro: false, d: dPoligonos([fi, fd], esquinas(blanco)) };
}
export const distanciaFrontal = (t, b) => dPoligonos(esquinas(t).slice(0, 2), esquinas(b));
export const distancia = (a, b) => dPoligonos(esquinas(a), esquinas(b));
/** 180º frontales */
export const enFrontal = (t, b) => { const f = frontal(t), v = vec(t.h); return esquinas(b).some(p => (p.x - f.x) * v[0] + (p.y - f.y) * v[1] >= 0); };
/** Peana completamente dentro de un polígono */
export const contenida = (p, P) => esquinas(p).every(q => dentro(q, P));

const ANCHO = 11;                             // ancho de las plantillas impresas
/** Primera fracción correlativa (1-1, 2-2, 3-3) en la que se superponen dos ejes; 0 si no hay. */
export function fraccionImpacto(ejeA, ejeB) {
  for (let i = 0; i < Math.min(ejeA.length, ejeB.length); i++) {
    const B = ejeB[i];
    for (const p of ejeA[i]) for (let j = 1; j < B.length; j++) if (dSeg(p, B[j - 1], B[j]) <= ANCHO) return i + 1;
  }
  return 0;
}
/** Separa la última pieza movida lo mínimo para que las peanas no se toquen */
export function separar(mueve, fija) {
  const h = dist(mueve, fija) < 0.5 ? mueve.h + 180 : rumbo(fija, mueve), [x, y] = vec(h), p = { ...mueve };
  for (let i = 0; i < 200 && distancia(p, fija) <= 0.5; i++) { p.x += x * 0.5; p.y += y * 0.5; }
  return p;
}
export const todas = vn => PR[vn].flatMap(t => t.id === "recta" ? [{ tpl: t, lado: 1 }] : [{ tpl: t, lado: -1 }, { tpl: t, lado: 1 }]);
/** Trazado SVG de una plantilla para los botones de la hoja */
export function svgPlantilla(vn, id, lado = 1) {
  const t = plantilla(vn, id), e = eje({ x: 0, y: 10, h: 0 }, t, lado, 8).flat(), xs = e.map(p => p.x), ys = e.map(p => p.y);
  const x0 = Math.min(...xs) - 9, w = Math.max(...xs) - x0 + 9, h = -PR[vn][0].p[2][1] + 18, y0 = Math.max(...ys) + 9 - h, alto = 84;           // misma escala para todas las de una VN
  return { d: "M" + e.map(p => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L"), caja: `${x0.toFixed(1)} ${y0.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`, ancho: Math.round(w / h * alto), alto };
}
