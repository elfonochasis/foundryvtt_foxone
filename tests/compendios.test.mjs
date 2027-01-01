import "./i18n-simulado.mjs";
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
import { bordesTapete, enTapete } from "../module/contenido.mjs";
import { docs } from "../tools/construir.mjs";
const raiz = new URL("..", import.meta.url), existe = p => fs.existsSync(new URL(p.replace("systems/fox-one/", ""), raiz));
test("compendios: identificadores únicos y todas las imágenes existen", () => {
  const D = docs(), ids = new Set();
  for (const d of Object.values(D).flat()) { assert.match(d._id, /^[A-Za-z0-9]{16}$/); assert.ok(!ids.has(d._id)); ids.add(d._id);
    for (const p of [d.img, d.thumb, d.background?.src, d.prototypeToken?.texture.src, ...(d.items ?? []).map(i => i.img)].filter(Boolean)) assert.ok(existe(p), `${d.name}: falta ${p}`);
    if (d.type === "caza") assert.ok(existe(d.prototypeToken.texture.src.replace("-azul", "-roja"))); }
});
test("las plantillas solo usan acciones declaradas y sus iconos existen", () => {
  const src = fs.readdirSync(new URL("module/", raiz)).map(f => fs.readFileSync(new URL(`module/${f}`, raiz), "utf8")).join("\n");
  for (const f of fs.readdirSync(new URL("templates/", raiz))) { const h = fs.readFileSync(new URL(`templates/${f}`, raiz), "utf8");
    for (const [, a] of h.matchAll(/data-action="(\w+)"/g)) assert.match(src, new RegExp(`\\b${a}\\b\\s*[:=]`), `${f}: ${a}`);
    for (const [, i] of h.matchAll(/fox-gi "([\w-]+)"/g)) assert.ok(existe(`assets/iconos/${i}.svg`), i); }
});
test("escenas a escala: 90 cm jugables dentro de 100 cm y 1 casilla = 20 mm", () => {
  for (const e of docs().escenas) { const { mesa } = e.flags["fox-one"], mm = e.grid.size / 20; assert.equal(e.grid.distance, 2); assert.equal(e.width / mm, 1000); assert.equal(e.height / mm, 1000); assert.deepEqual(mesa, { x: 50, y: 50, lado: 900 }); }
});
test("Misiones giradas: posiciones y bordes de refuerzo sobre el tapete", () => {
  const m = { m: [0, 0, 100, 100], giro: 90, bordes: ["N", "O", "E"] };
  assert.deepEqual(enTapete(m, 25, 0), [1, 0.25]); assert.deepEqual(bordesTapete(m), ["E", "N", "S"]);               // el borde superior impreso es el derecho del tapete
  assert.deepEqual(enTapete({ ...m, giro: 180 }, 25, 0), [0.75, 1]); assert.deepEqual(enTapete({ ...m, giro: 0 }, 25, 0), [0.25, 0]);
});
