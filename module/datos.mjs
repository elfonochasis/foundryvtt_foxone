/* Modelos de datos */
import { ATR, SISTEMAS, CAPACIDADES, INSIGNIAS, INSTALACIONES, mantenimiento, BASES, letra, categoria } from "./reglas.mjs";
const f = foundry.data.fields;
const num = (initial = 0, o = {}) => new f.NumberField({ required: true, nullable: false, initial, ...o });
const ent = (initial = 0, min = 0, max) => num(initial, { integer: true, min, ...(max === undefined ? {} : { max }) });
const txt = (initial = "") => new f.StringField({ required: true, blank: true, initial });
const si = (initial = false) => new f.BooleanField({ initial });
const lista = el => new f.ArrayField(el, { initial: [] });
const mapa = (claves, fn) => new f.SchemaField(Object.fromEntries(claves.map(k => [k, fn(k)])));
const recurso = v => new f.SchemaField({ value: ent(v), max: ent(v) });
const punto = () => new f.SchemaField({ x: num(), y: num() });
const comun = () => ({ bando: new f.StringField({ required: true, initial: "azul", choices: ["azul", "rojo", "gris"] }), rasgos: lista(new f.StringField()),
  objetivo: new f.SchemaField({ tipo: txt("atacar"), blanco: txt(), puntos: lista(punto()) }), alEncuentro: txt(), notas: new f.HTMLField() });

export class CazaData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return { ...comun(), anj: si(), bot: si(), clase: txt("C"), rol: txt(), modelo: txt(), precio: ent(), vc: ent(), vnMax: ent(3, 1, 3), carga: num(0, { min: 0 }),
      atributos: mapa(Object.keys(ATR), () => new f.SchemaField({ valor: ent(10, 0, 30), pasivo: ent(0), p: ent(0) })),
      blindaje: recurso(1), fuel: recurso(3), bengalas: recurso(3), chaff: recurso(3),
      vn: ent(2, 1, 3), alt: ent(2, 0, 3), estado: new f.StringField({ required: true, initial: "vuelo", choices: ["vuelo", "perdida", "barrena", "derribado"] }),
      radar: new f.SchemaField({ encendido: si(true), objetivos: lista(new f.StringField()) }),
      estructura: mapa(SISTEMAS.map(s => s.id), () => new f.SchemaField({ n: ent(), roto: si() })),
      capacidades: mapa(Object.keys(CAPACIDADES), () => new f.SchemaField({ tiene: si(), usado: si() })),
      mejoras: lista(new f.StringField()), piloto: txt(), escuadron: txt(), enAMC: si(), inoperativo: si(),
      bombas: lista(new f.SchemaField({ x: num(), y: num(), arma: txt() })),
      turno: new f.SchemaField({ movido: si(), actuado: si(), pa: ent(), ataques: ent(), categoria: txt(), extraPA: si(), sinPA: si(), sinNaranja: si(), defensa: ent(), avPen: ent(), ews: si(), ewd: si(), ewsd: si(), predestinado: si(), respuesta: txt(), enCurso: si() }) };
  }
  prepareDerivedData() {
    for (const s of SISTEMAS) if (s.atr) { const a = this.atributos[s.atr]; a.danado = this.estructura[s.id].n > 0; a.extra = a.danado ? a.p : 0; a.pasivoReal = a.danado ? 0 : a.pasivo; }
    this.maxFijados = Math.min(3, Math.max(1, this.atributos.ra.pasivoReal));
    this.paMax = this.turno.sinPA || ["perdida", "barrena"].includes(this.estado) ? 0 : this.turno.extraPA ? 3 : 2;
    this.paQuedan = Math.max(0, this.paMax - this.turno.pa);
    this.peso = (this.parent?.items ?? []).reduce((s, i) => s + (i.type === "arma" ? i.system.peso : 0), 0);
    this.mantenimiento = mantenimiento(this.clase || "C", this.mejoras.length * ({ C: 1, B: 1, A: 2, S: 4 }[letra(this.clase || "C")] ?? 1));
  }
}
export class ActivoData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return { ...comun(), cat: txt("tierra"), alt: ent(0, 0, 4), movil: new f.SchemaField({ tiene: si(), vn: ent(1, 0, 3), fr: ent(1, 0, 3) }), operativo: si(true),
      co: new f.SchemaField({ valor: ent(10), pasivo: ent() }), estr: new f.SchemaField({ value: ent(), max: ent(1, 1) }), cmb: ent(), cmc: ent(), recompensa: ent(),
      turno: new f.SchemaField({ movido: si(), actuado: si(), ews: si(), ewd: si() }) };
  }
  prepareDerivedData() { this.destruido = this.estr.value >= this.estr.max; this.estado = this.destruido ? "derribado" : "vuelo"; this.vn = this.movil.tiene && this.alt > 0 ? this.movil.vn : 0; this.anj = true; }
}
export class PilotoData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return { talento: txt(), talentoUsado: si(), insignias: mapa(Object.keys(INSIGNIAS), () => si()), misiones: ent(), derribos: ent(), pen: ent(0, 0, 3), herida: txt(),
      vivo: si(true), derribado: si(), eyectado: si(), simulador: txt(), vr: si(), escuadron: txt(), notas: new f.HTMLField() };
  }
}
export class EscuadronData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return { creditos: ent(85000), clase: new f.StringField({ required: true, initial: "C", choices: ["C", "B", "A", "S"] }), instalaciones: mapa(Object.keys(INSTALACIONES), () => si()),
      hangar: lista(new f.StringField()), pilotos: lista(new f.StringField()), amc: txt(), aleaciones: ent(3), bando: new f.StringField({ required: true, initial: "azul", choices: ["azul", "rojo"] }), pv: ent(0, 0, 30), modalidad: txt("estandar"),
      servicio: lista(new f.SchemaField({ mision: txt(), fecha: txt(), formacion: txt(), bajas: txt(), recompensa: txt() })), notas: new f.HTMLField() };
  }
  prepareDerivedData() {
    const b = BASES[this.clase]; this.plazas = b.hangar;
    this.capacidad = b.cap + Object.entries(INSTALACIONES).reduce((s, [k, i]) => s + (this.instalaciones[k] ? i.cap ?? 0 : 0), 0);
  }
}
export class ArmaData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return { clave: txt(), tipo: new f.StringField({ required: true, initial: "aa", choices: ["aa", "at", "canon", "pod"] }), pod: txt(), g: txt("IR"), a: txt("C"), d: ent(1), peso: num(1, { min: 0 }), unidades: ent(1, 1), usadas: ent(), perdida: si(), avanzada: si(), descripcion: new f.HTMLField() };
  }
  prepareDerivedData() {
    this.categoria = categoria(this); this.disparos = this.tipo === "canon" ? 4 : this.unidades;       // p. 26: la munición del Cañón da para 4 usos
    this.quedan = this.perdida ? 0 : Math.max(0, this.disparos - this.usadas);
  }
}
