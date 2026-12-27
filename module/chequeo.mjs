/* Chequeo de Atributos: reúne modificadores, abre el diálogo con la probabilidad en vivo, tira y ofrece las repeticiones que tenga el piloto */
import { ATR, CAPACIDADES, TALENTOS, evaluar, pasivoEfectivo, probabilidad, suma } from "./reglas.mjs";
import * as N from "./nucleo.mjs";

/** Atributos de un Activo para las reglas. En ANJ que no son cazas la CO ocupa el lugar de la Aviónica. */
export function atributos(actor, ks, bono = 0) {
  if (actor.type === "activo") return ks.map(k => ({ k, valor: actor.system.co.valor, pasivo: actor.system.co.pasivo, extra: 0 }));
  const p = N.pilotoDe(actor);
  return ks.map(k => { const a = actor.system.atributos[k]; return { k, valor: a.valor ? a.valor + bono + (p?.system.simulador === k ? 1 : 0) : 0, pasivo: a.pasivo, extra: a.extra }; });
}
function generales(actor, ks, { especial = false } = {}) {
  const s = actor.system, pen = [], mas = [], p = N.pilotoDe(actor), t = s.turno;
  if (p?.system.pen) pen.push({ t: `Piloto: ${p.system.herida || "secuelas"}`, v: p.system.pen });
  if (t.ews && ks.some(k => ["av", "ma", "ra"].includes(k))) pen.push({ t: "Interferencia EWS", v: 2 });
  if (t.ewd && ks.some(k => ["av", "ra"].includes(k))) pen.push({ t: "Disrupción EWD", v: 4 });
  if (t.avPen && ks.includes("av")) pen.push({ t: "Maniobra evasiva propia", v: t.avPen });
  if (t.predestinado) mas.push({ t: "Predestinado", v: 3 });
  if (p?.system.insignias.cazador) mas.push({ t: "Insignia Cazador", v: 1 });
  if (p?.system.vr) mas.push({ t: "Simulador VR", v: 1 });
  if (especial && p?.system.insignias.acrobata) mas.push({ t: "Insignia Acróbata", v: 1 });
  if (s.rasgos?.includes("as")) mas.push({ t: "As Enemigo", v: 2 });
  if (ks.includes("ra") && N.combate()?.round === 1) { let e; try { e = s.escuadron ? fromUuidSync(s.escuadron) : null; } catch { /* escuadrón borrado */ } if (e?.system?.instalaciones?.controlRadar) mas.push({ t: "Centro de Control Radar", v: 1 }); }
  return { pen, mas };
}
export const esAuto = actor => actor.type === "activo" || actor.system.anj;

/** Capacidades de un solo uso y Talentos que el piloto aún puede aplicar a un chequeo, en una frase */
export function ayudas(actor, ks, { especial = false } = {}) {
  const T = [ks.includes("av") && "conviccion", ks.includes("av") && "destruccion", ks.includes("ra") && "rastreo", especial && "dinamismo"].filter(k => k && N.talento(actor, k)).map(k => TALENTOS[k].nombre);
  const L = [...N.ajuste("sinDialogo") ? [] : Object.entries(CAPACIDADES).filter(([k, c]) => actor.system.capacidades[k].tiene && !actor.system.capacidades[k].usado && c.atr.some(a => ks.includes(a))).map(([, c]) => c.nombre), ...T];
  return L.length ? ` Al tirar puedes usar ${L.join(", ")}.` : "";
}
/** Porcentaje de éxito sin tirar (para las hojas) */
export function pronostico(actor, ks, pen = [], bono = 0, mas = [], opt = {}) {
  const g = generales(actor, ks, opt), at = atributos(actor, ks, bono).map(a => opt.sinPasivo ? { ...a, pasivo: 0 } : a);
  return probabilidad({ atributos: at, pen: suma([...pen, ...g.pen]), pasivo: pasivoEfectivo(at, { mas: suma([...mas, ...g.mas]) }) });
}

/**
 * @returns {Promise<null|{exito, fallos, critico, natural}>} null si el jugador cancela.
 * repetir: [{ nombre, si: () => bool, pagar: async () => {} }]; sinPasivo: el Cañón sin blanco fijado no aplica el Bonificador Pasivo.
 */
export async function chequear(actor, { titulo, ks, pen = [], mas = [], bono = [], especial = false, repetir = [], auto = esAuto(actor) || N.esBot(actor), sinPasivo = false, dinamismo = false, extra = "", fx = null, obligado = false }) {
  const g = generales(actor, ks, { especial }); pen = [...pen, ...g.pen]; mas = [...mas, ...g.mas];
  const at = atributos(actor, ks, suma(bono)).map(a => sinPasivo ? { ...a, pasivo: 0 } : a);
  let doble = [], din = null;
  if (!auto && !N.ajuste("sinDialogo")) {
    const caps = Object.entries(CAPACIDADES).filter(([k, c]) => actor.system.capacidades?.[k]?.tiene && !actor.system.capacidades[k].usado && c.atr.some(a => ks.includes(a)));
    din = dinamismo ? N.talento(actor, "dinamismo") : null;
    const calc = q => { const ds = caps.filter(([k]) => q[k]).flatMap(([, c]) => c.atr), P = q.dinamismo ? 0 : suma(pen) + (+q.ajPen || 0), at2 = q.dinamismo ? at.map(a => ({ ...a, extra: 0 })) : at;
      return { pen: P, at: at2, pasivo: pasivoEfectivo(at, { mas: suma(mas) + (+q.ajPas || 0), doble: ds }), ds }; };
    const fila = p => `<li><span>${N.esc(p.t)}</span><b>${p.v > 0 ? "+" : ""}${p.v}</b></li>`;
    const html = `<div class="fox-chequeo">
      <p class="atributos">${at.map(a => `<span><abbr title="${ATR[a.k] ?? ""}">${actor.type === "activo" ? "CO" : a.k[0].toUpperCase() + a.k[1]}</abbr><b>${a.valor}</b><i>${a.extra ? `P${a.extra}` : a.pasivo ? `+${a.pasivo}` : "-"}</i></span>`).join("")}<output class="prob" aria-live="polite"></output></p>
      ${extra}${pen.length ? `<h4>Penalizadores</h4><ul>${pen.map(fila).join("")}</ul>` : ""}${bono.length ? `<h4>Bonificador al Atributo Activo</h4><ul>${bono.map(fila).join("")}</ul>` : ""}${mas.length ? `<h4>Bonificador Pasivo adicional</h4><ul>${mas.map(fila).join("")}</ul>` : ""}
      ${caps.map(([k, c]) => `<label class="opcion"><input type="checkbox" name="${k}"> <span><b>${c.nombre}</b> ${c.uso}</span></label>`).join("")}
      ${din ? `<label class="opcion"><input type="checkbox" name="dinamismo"> <span><b>Dinamismo</b> Reduce los Penalizadores a 0.</span></label>` : ""}
      <div class="ajustes"><label>Penalizador situacional <input type="number" name="ajPen" value="0" step="1"></label><label>Bonificador Pasivo situacional <input type="number" name="ajPas" value="0" step="1"></label></div></div>`;
    const leer = form => Object.fromEntries(new FormData(form));
    let r = await foundry.applications.api.DialogV2.wait({ window: { title: `${titulo}: ${actor.name}`, icon: "fa-solid fa-gauge-high" }, classes: ["fox-one", "fox-dialogo"], content: html, rejectClose: false,
      render: (ev, dlg) => { const raiz = dlg.element, form = raiz.querySelector("form") ?? raiz, pinta = () => { const q = calc(leer(form)); raiz.querySelector(".prob").textContent = `${probabilidad({ atributos: q.at, pen: q.pen, pasivo: q.pasivo })} %`; }; form.addEventListener("input", pinta); pinta(); },
      buttons: [{ action: "tirar", label: "Tirar 1d20", icon: "fa-solid fa-dice-d20", default: true, callback: (ev, b) => leer(b.form) }, ...(obligado ? [] : [{ action: "cancelar", label: "Cancelar", icon: "fa-solid fa-xmark", callback: () => null }])] });
    if (!r || r === "cancelar") { if (!obligado) return null; r = {}; }          // obligado: la acción ya está en marcha; cerrar tira sin opciones
    const q = calc(r); doble = q.ds;
    if (+r.ajPen) pen.push({ t: "Situacional", v: +r.ajPen }); if (+r.ajPas) mas.push({ t: "Situacional", v: +r.ajPas });
    if (r.dinamismo) { pen = []; at.forEach(a => a.extra = 0); await din.update({ "system.talentoUsado": true }); }
    const usos = caps.filter(([k]) => r[k]); if (usos.length) await N.escribir(actor, Object.fromEntries(usos.map(([k]) => [`system.capacidades.${k}.usado`, true])));
    usos.forEach(([, c]) => mas.push({ t: `${c.nombre} (Bonificador Pasivo doblado)`, v: 0 }));
  }
  const total = suma(pen), pasivo = pasivoEfectivo(at, { mas: suma(mas), doble }), usadas = new Set();
  for (;;) {
    const { roll, total: natural } = await N.dados("1d20"), res = evaluar({ natural, atributos: at, pen: total, pasivo });
    const obj = res.detalle.map(d => `${actor.type === "activo" ? "CO" : d.k[0].toUpperCase() + d.k[1]} ${d.excede ? `solo ${d.valor}` : `${d.u + 1}-${d.valor}`}`).join(", ");
    await N.tarjeta({ actor, titulo, fx: fx?.(res), sub: `${actor.name}. Éxito con ${obj}`, dado: natural, rolls: [roll], tono: res.critico && ks[0] === "av" && !esAuto(actor) ? "critico" : res.exito ? "exito" : "fallo",
      filas: [...pen, ...(pasivo ? [{ t: "Bonificador Pasivo", v: -pasivo }] : []), ...bono.map(b => ({ t: b.t, v: `+${b.v} al Atributo`, crudo: true }))],
      resultado: res.exito ? (res.critico && ks[0] === "av" && !esAuto(actor) ? "Éxito con Daño Crítico" : "Éxito") : `Fallo en ${res.fallos.map(k => actor.type === "activo" ? "CO" : ATR[k]).join(" y ")}` });
    if (res.exito) return res;
    const op = repetir.filter((o, i) => !usadas.has(i) && o.si());
    if (!op.length) return res;
    const el = await N.pedir(actor, { titulo: "Chequeo fallido", bot: { id: String(repetir.indexOf(op[0])) }, html: `<p>${N.esc(actor.name)} ha sacado un ${natural}. Puedes repetir la tirada.</p>`, opciones: [...op.map(o => ({ id: String(repetir.indexOf(o)), nombre: o.nombre, icono: "fa-solid fa-rotate" })), { id: "no", nombre: "Aceptar el fallo", icono: "fa-solid fa-xmark" }] });
    if (!el || el.id === "no") return res;
    usadas.add(+el.id); await repetir[+el.id].pagar();
  }
}
export const repeticionTalento = (actor, k) => { const p = N.talento(actor, k); return p ? [{ nombre: `Usar ${k === "conviccion" ? "Convicción" : "Rastreo"}`, si: () => !!N.talento(actor, k), pagar: () => N.escribir(p, { "system.talentoUsado": true }) }] : []; };
