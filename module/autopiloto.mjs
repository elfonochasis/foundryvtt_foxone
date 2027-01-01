/* Piloto automático: activa por turno a los ANJ (PvE) y a los bots (PvP). Solo trabaja en el equipo del Director activo */
import * as R from "./reglas.mjs";
import * as N from "./nucleo.mjs";
import * as A from "./anj.mjs";
import * as M from "./mision.mjs";
import { t as tr, registraDatos } from "./i18n.mjs";
export const MODOS = { no: "A mano", movimiento: "Solo movimiento", completo: "Movimiento y cabina" };
const T = d => d.actor.system, cazas = e => e.tokens.filter(d => d.actor?.type === "caza");

/** De quién es el turno. { quien, quedan, d?: ficha que debe actuar sola }. quien = null si la fase ha terminado */
export function turno(e) {
  const c = N.combate(), fase = N.fase(); if (!c || !e) return null;
  const campo = fase === "cabina" ? "actuado" : "movido", hecho = d => T(d).turno[campo], puede = d => N.enJuego(d) && !hecho(d) && (fase === "movimiento" || T(d).paQuedan > 0);
  if (N.pvp()) {
    const F = cazas(e).filter(d => !T(d).anj), por = fn => Object.fromEntries(["azul", "rojo"].map(b => [b, F.filter(d => T(d).bando === b && fn(d)).length])), quedan = por(puede);
    const resp = fase === "cabina" && F.find(d => T(d).turno.respuesta && !hecho(d) && atacanteListo(T(d).turno.respuesta));                // Ataque simultáneo: el atacado actúa justo después
    const quien = resp ? T(resp).bando : R.turnoPvP({ fase, ini: M.bandoIniciativa(c.round), hechos: por(hecho), quedan });
    return { quien, quedan, responde: resp?.name, resp, d: resp ? (N.esBot(resp.actor) ? resp : null) : F.find(d => T(d).bando === quien && puede(d) && N.esBot(d.actor)) ?? null };
  }
  const L = e.tokens.filter(M.rolDe), previos = c.getFlag(N.ID, "previos")?.[fase] ?? {}, sig = { enemigo: A.siguiente(e, fase, "rojo"), aliado: A.siguiente(e, fase, "azul") };
  const hechos = Object.fromEntries(["jugador", "enemigo", "aliado"].map(r => [r, L.filter(d => M.rolDe(d) === r && hecho(d)).length - (previos[r] ?? 0)]));
  const quedan = { jugador: L.filter(d => M.rolDe(d) === "jugador" && puede(d)).length, enemigo: sig.enemigo ? 1 : 0, aliado: sig.aliado ? 1 : 0 }, quien = R.turnoPvE({ hechos, quedan }), modo = N.ajuste("anjAuto");
  return { quien, quedan, d: modo === "completo" || (modo === "movimiento" && fase === "movimiento") ? sig[quien] ?? null : null };
}
function atacanteListo(uuid) { const o = fromUuidSync(uuid); return !o?.actor || T(o).estado === "derribado" || (T(o).turno.actuado && !T(o).turno.enCurso); }

/** Fichas del usuario que pueden actuar ahora según la secuencia */
export function misTurnos(e) {
  const t = turno(e); if (!t?.quien || t.d) return [];
  const L = t.resp ? [t.resp] : cazas(e).filter(d => !T(d).anj && (N.pvp() ? T(d).bando === t.quien : t.quien === "jugador"));
  return L.filter(d => d.actor.isOwner && N.responsable(d.actor).id === game.user.id);
}

let corriendo = false;
async function ciclo() {
  if (corriendo || !game.users.activeGM?.isSelf) return; corriendo = true;
  try {
    for (;;) {
      const c = N.combate(), e = canvas.scene, listo = () => c && e && canvas.scene === e && N.combate() === c && (!c.scene || c.scene.id === e.id) && !game.paused && !c.getFlag(N.ID, "transicion") && !cazas(e).some(d => T(d).turno.enCurso);
      if (!listo()) break; const t = turno(e);
      if (t && !t.quien && N.ajuste("faseAuto") && M.puedeSeguir(e)) { await N.esperar(1000 + N.ajuste("autoPausa") * 1000); if (!listo() || turno(e)?.quien || !await M.avanzar({ auto: true })) break; continue; }
      if (!t?.d) break;
      await N.esperar(N.ajuste("autoPausa") * 1000); if (!listo()) break;
      const d = turno(e)?.d; if (!d) break;                                    // la mesa puede haber cambiado durante la pausa
      await A.activarTurno(d);
    }
  } catch (err) { console.error(err); ui.notifications.error(tr("fox-one.UI.ElPilotoAutomaticoSeHaDetenido", { message: err.message })); } finally { corriendo = false; }
}
/** Se llama tras cada cambio en la mesa; espera a que se calme antes de mirar de quién es el turno */
export const revisar = foundry.utils.debounce(ciclo, 400);

registraDatos({ MODOS });
