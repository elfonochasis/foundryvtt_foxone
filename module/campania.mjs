/* Modo Campaña (cap. 3): hangar, base, AMC y Fase Logística */
import * as R from "./reglas.mjs";
import * as N from "./nucleo.mjs";
import { recompensa } from "./mision.mjs";
export const cr = n => `${Number(n).toLocaleString("es")} Créditos`;
export const doc = u => { try { return u ? fromUuidSync(u) : null; } catch { return null; } };
export const cazas = e => e.system.hangar.map(doc).filter(a => a?.system);
export const pilotos = e => e.system.pilotos.map(doc).filter(a => a?.system);
const pagar = async (e, n, extra = {}) => { if (e.system.creditos < n) return N.aviso(`Faltan ${cr(n - e.system.creditos)}.`); await e.update({ "system.creditos": e.system.creditos - n, ...extra }); return true; };
const ok = (t, h, si) => N.confirmar(null, t, `<p>${h}</p>`, si, "Cancelar");

export async function incorporar(e, a) {
  if (e.system.hangar.includes(a.uuid)) return;
  if (e.system.hangar.length >= e.system.plazas) return N.aviso(`El Hangar está completo (${e.system.plazas} cazas).`);
  const r = await N.pedir(null, { titulo: a.name, html: `<p>Precio: <b>${cr(a.system.precio)}</b>. Disponibles: ${cr(e.system.creditos)}.</p>`, opciones: [{ id: "comprar", nombre: "Comprar", icono: "fa-solid fa-coins" }, { id: "gratis", nombre: "Añadir sin coste", icono: "fa-solid fa-plus" }] });
  if (!r) return; if (r.id === "comprar" && !await pagar(e, a.system.precio)) return;
  if (a.pack || !a.isOwner) a = await Actor.implementation.create({ ...a.toObject(), folder: e.folder?.id ?? null, ownership: e.ownership });
  await a.update({ "system.escuadron": e.uuid, "system.bando": e.system.bando, "system.anj": false, "prototypeToken.actorLink": true });
  return e.update({ "system.hangar": [...e.system.hangar, a.uuid] });
}
export async function alistar(e, a) { if (e.system.pilotos.includes(a.uuid)) return; await a.update({ "system.escuadron": e.uuid }); return e.update({ "system.pilotos": [...e.system.pilotos, a.uuid] }); }
export async function nuevoPiloto(e) { const a = await Actor.implementation.create({ name: "Nuevo piloto", type: "piloto", img: N.icono("piloto"), folder: e.folder?.id ?? null, ownership: e.ownership, system: { escuadron: e.uuid } }); await alistar(e, a); a.sheet.render({ force: true }); }
export const quitar = (e, campo, u) => e.update({ [`system.${campo}`]: e.system[campo].filter(x => x !== u) });
const intacto = a => a.system.blindaje.value >= a.system.blindaje.max && R.SISTEMAS.every(s => !a.system.estructura[s.id].n);
export async function vender(e, a) {
  if (!intacto(a)) return N.aviso("Para venderse, el caza debe tener intactos sus Sistemas y puntos de Blindaje.");
  if (!await ok("Vender caza", `¿Vender ${N.esc(a.name)} por ${cr(a.system.precio)}?`, "Vender")) return;
  return e.update({ "system.creditos": e.system.creditos + a.system.precio, "system.hangar": e.system.hangar.filter(u => u !== a.uuid) });
}
export function costeReparacion(e, a) {
  const l = R.letra(a.system.clase), falta = a.system.blindaje.max - a.system.blindaje.value, gratis = e.system.instalaciones.aleaciones ? Math.min(falta, e.system.aleaciones) : 0, sis = R.SISTEMAS.filter(s => a.system.estructura[s.id].n).length;
  return { falta, gratis, sis, total: (falta - gratis) * R.REPARAR.blindaje[l] + sis * R.REPARAR.sistema[l] };
}
export async function reparar(e, a) {
  const c = costeReparacion(e, a); if (!c.falta && !c.sis) return ui.notifications.info(`${a.name} no necesita reparaciones.`);
  if (!await ok("Reparar caza", `${N.esc(a.name)}: ${c.falta} de Blindaje${c.gratis ? ` (${c.gratis} sin coste)` : ""} y ${c.sis} Sistemas. Total: ${cr(c.total)}.`, "Reparar") || !await pagar(e, c.total, { "system.aleaciones": e.system.aleaciones - c.gratis })) return;
  await a.update({ "system.blindaje.value": a.system.blindaje.max, "system.estado": "vuelo", ...Object.fromEntries(R.SISTEMAS.map(s => [`system.estructura.${s.id}`, { n: 0, roto: false }])) });
  return a.updateEmbeddedDocuments("Item", a.items.filter(i => i.system.perdida).map(i => ({ _id: i.id, "system.perdida": false })));
}
export async function mejorarBase(e) {
  const sig = R.ORDEN[R.ORDEN.indexOf(e.system.clase) + 1]; if (!sig) return N.aviso("La Base ya es de Clase S.");
  if (await ok("Mejorar Base", `Ascender a Clase ${sig} cuesta ${cr(R.BASES[sig].coste)}.`, "Mejorar")) return pagar(e, R.BASES[sig].coste, { "system.clase": sig });
}
export async function construir(e, k) {
  const i = R.INSTALACIONES[k], c = R.COSTE_INSTALACION[i.clase]; if (e.system.instalaciones[k]) return;
  if (R.ORDEN.indexOf(e.system.clase) < R.ORDEN.indexOf(i.clase)) return N.aviso(`${i.nombre} exige una Base de Clase ${i.clase}.`);
  if (await ok(i.nombre, `${i.texto} Coste: ${cr(c)}.`, "Comprar")) return pagar(e, c, { [`system.instalaciones.${k}`]: true });
}
export async function amc(e, a) {
  const l = R.letra(a.system.clase), M = R.AMC[l];
  if (!a.system.enAMC) {
    if (R.ORDEN.indexOf(l) > R.ORDEN.indexOf(e.system.clase)) return N.aviso(`El AMC de una Base ${e.system.clase} no puede mejorar cazas de Clase ${l}.`);
    if (doc(e.system.amc)) return N.aviso("El AMC ya está ocupado."); if (a.system.mejoras.length >= M.max) return N.aviso(`Un caza de Clase ${l} admite ${M.max} mejoras.`);
    if (await ok("Enviar al AMC", `${N.esc(a.name)} no podrá acudir a la siguiente Misión. Al finalizarla elegirás la mejora (${cr(M.coste)}).`, "Enviar")) { await a.update({ "system.enAMC": true }); await e.update({ "system.amc": a.uuid }); } return;
  }
  const L = Object.entries(R.MEJORAS).filter(([k]) => !a.system.mejoras.includes(k) && !(["velocidad", "ascenso"].includes(k) && a.system.mejoras.some(m => ["velocidad", "ascenso"].includes(m))));
  const r = await N.pedir(null, { titulo: `AMC: ${a.name}`, html: `<label class="campo">Mejora <select name="m">${L.map(([k, m]) => `<option value="${k}">${m.letra} ${m.nombre}</option>`).join("")}</select></label><p class="pista">Coste: ${cr(M.coste)}. Mantenimiento +${M.mant}.</p>`, opciones: [{ id: "si", nombre: "Instalar mejora", icono: "fa-solid fa-screwdriver-wrench" }, { id: "retirar", nombre: "Retirar sin mejorar", icono: "fa-solid fa-xmark" }] });
  if (!r) return; if (r.id === "si") { if (!await pagar(e, M.coste)) return; await aplicarMejora(a, r.m); }
  await a.update({ "system.enAMC": false }); return e.update({ "system.amc": "" });
}
export function aplicarMejora(a, m) {
  const s = a.system, x = { "system.mejoras": [...s.mejoras, m] }, at = { avionica: "av", maniobra: "ma", velocidad: "ve", ascenso: "ta" }[m];
  if (at) { x[`system.atributos.${at}.valor`] = s.atributos[at].valor + 2; x[`system.atributos.${at}.pasivo`] = s.atributos[at].pasivo + 1; }
  if (m === "carga") x["system.carga"] = s.carga + 2; if (m === "blindaje") x["system.blindaje"] = { value: s.blindaje.value + 1, max: s.blindaje.max + 1 };
  if (m === "contramedidas") for (const k of ["bengalas", "chaff"]) x[`system.${k}`] = { value: s[k].value + 1, max: s[k].max + 1 };
  const l = R.MEJORAS[m].letra; if (!a.name.includes(l)) x.name = `${a.name}${/[αΔΩ]$/.test(a.name) ? "" : " "}${l}`; return a.update(x);
}
/** Repone armas, Fuel, Contramedidas y capacidades. Los daños se mantienen (p. 66). */
export async function reponer(a) {
  const s = a.system; await a.update({ "system.fuel.value": s.fuel.max, "system.bengalas.value": s.bengalas.max, "system.chaff.value": s.chaff.max, "system.vn": Math.min(2, s.vnMax), "system.alt": 2, "system.radar": { encendido: true, objetivos: [] }, "system.bombas": [], "system.alEncuentro": "", ...(s.estado !== "derribado" ? { "system.estado": "vuelo" } : {}), ...Object.fromEntries(Object.keys(R.CAPACIDADES).map(k => [`system.capacidades.${k}.usado`, false])) });
  return a.updateEmbeddedDocuments("Item", a.items.map(i => ({ _id: i.id, "system.usadas": 0 })));
}
export async function tirarSupervivencia(e, p) {
  const s = p.system; let r;
  if (s.eyectado || e?.system.instalaciones.medico && await N.confirmar(null, p.name, "<p>¿Usar el Pabellón Médico para considerarle Armado y preparado?</p>")) { r = R.supervivencia(1); await N.tarjeta({ actor: p, titulo: "Supervivencia", sub: s.eyectado ? "Eyección" : "Pabellón Médico", resultado: r.nombre, tono: "exito" }); }
  else { const t = await N.dados("1d20"), n = t.total - (s.insignias.probado ? 1 : 0); r = R.supervivencia(n); await N.tarjeta({ actor: p, titulo: "Supervivencia", sub: r.texto, dado: t.total, rolls: [t.roll], filas: s.insignias.probado ? [{ t: "Insignia Probado", v: -1 }] : [], resultado: r.nombre, tono: r.id === "armado" ? "exito" : r.id === "caido" ? "critico" : "fallo" }); }
  const x = { "system.derribado": false, "system.eyectado": false, "system.misiones": 0, "system.pen": r.pen, "system.herida": r.pen ? r.nombre : "" };
  if (r.id === "caido") x["system.vivo"] = false;
  if (r.id === "amnesia") { const L = Object.keys(s.insignias).filter(k => s.insignias[k]); if (L.length) x[`system.insignias.${L[Math.floor(Math.random() * L.length)]}`] = false; }
  return p.update(x);
}
export async function faseLogistica(e) {
  if (!canvas.scene) return N.aviso("Abre la escena de la Misión para calcular la Recompensa.");
  const L = recompensa(canvas.scene), rolls = []; for (const l of L) if (l.globo) { const t = await N.dados("1d6"); rolls.push(t.roll); l.v = t.total * 1000 * Math.min(3, l.globo); }
  const total = L.reduce((s, l) => s + l.v, 0), caidos = cazas(e).filter(a => a.system.estado === "derribado");
  const html = `<p>Úsala al superar la Misión. Si el Escuadrón no cumplió el Objetivo, reiníciala en su lugar.</p><ol><li>Supervivencia de los pilotos Derribados.</li><li>Insignias por Misiones superadas.</li><li>Recompensa: <b>${cr(total)}</b>.</li><li>Reposición de armas, Fuel y Contramedidas, y aviso de Mantenimiento.</li></ol>${caidos.length ? `<p>Se pierden: ${caidos.map(a => N.esc(a.name)).join(", ")}.</p>` : ""}`;
  if (!await N.confirmar(null, "Fase Logística", html, "Resolver", "Cancelar")) return;
  const volaron = new Set(canvas.scene.tokens.map(t => t.actor?.system?.piloto).filter(Boolean));
  for (const p of pilotos(e)) {
    if (p.system.derribado) { await p.update({ "system.pen": 0, "system.herida": "" }); await tirarSupervivencia(e, p); await p.update({ "system.talentoUsado": false, "system.derribos": 0 }); continue; }
    const m = p.system.misiones + (volaron.has(p.uuid) ? 1 : 0), x = { "system.misiones": m, "system.talentoUsado": false, "system.derribos": 0, "system.pen": 0, "system.herida": "" };
    for (const [k, n] of [["probado", 3], ["superviviente", 7], ["veterano", 15]]) if (m >= n && !p.system.insignias[k]) { x[`system.insignias.${k}`] = true; await N.tarjeta({ actor: p, titulo: `Insignia: ${R.INSIGNIAS[k].nombre}`, sub: R.INSIGNIAS[k].texto, tono: "exito" }); }
    if (p.system.derribos >= 3 && !p.system.insignias.cazador) x["system.insignias.cazador"] = true; if (p.system.derribos >= 5) x["system.insignias.as"] = true;
    await p.update(x);
  }
  const m = N.condiciones(canvas.scene).mision; const { MISIONES } = await import("./contenido.mjs");
  await e.update({ "system.creditos": e.system.creditos + total, "system.aleaciones": 3, "system.hangar": e.system.hangar.filter(u => !caidos.some(a => a.uuid === u)), "system.servicio": [...e.system.servicio, { mision: MISIONES[m]?.nombre ?? canvas.scene.name, fecha: MISIONES[m]?.fecha ?? "", formacion: cazas(e).filter(a => canvas.scene.tokens.some(t => t.actorId === a.id)).map(a => a.name).join(", "), bajas: String(L.filter(l => /destruido$/.test(l.t)).length), recompensa: cr(total) }] });
  for (const a of cazas(e)) await reponer(a);
  await N.tarjeta({ actor: e, titulo: "Recompensa", rolls, filas: L.map(l => ({ t: l.t, v: cr(l.v), crudo: true })), resultado: cr(total), tono: "exito" });
  const mant = cazas(e).filter(a => !a.system.inoperativo).reduce((s, a) => s + a.system.mantenimiento, 0); if (mant > e.system.capacidad) ui.notifications.warn(`Mantenimiento ${mant} de ${e.system.capacidad}: declara cazas inoperativos hasta igualar la capacidad.`);
}
