// Qué capturas hace tools/capturas/capturar.mjs para el README.
// Los compendios se generan desde código (tools/construir.mjs): se leen con fuentesDeScript.
export default {
  carpeta: "docs/capturas",
  formato: "webp",
  async capturas({ crear, pintar, fuentesDeScript }) {
    const P = fuentesDeScript("tools/construir.mjs");
    const de = (pack, nombre) => P[pack].find(d => d.name === nombre) ?? P[pack][0];
    const caza = await crear("Actor", de("cazas", "F-14 Tomcat"));
    const activo = await crear("Actor", de("activos", "AH-64 Apache"));
    const escuadron = await crear("Actor", { name: "Escuadrón Jolly Rogers", type: "escuadron", system: {} });
    const piloto = await crear("Actor", { name: "Teniente «Maverick» Ruiz", type: "piloto", system: {} });
    const arma = await crear("Item", de("armamento", "AALM-54 Dragon"));
    return [
      { nombre: "caza", html: await pintar(caza) },
      { nombre: "activo", html: await pintar(activo) },
      { nombre: "escuadron-y-piloto", html: (await pintar(escuadron)) + (await pintar(piloto)) },
      { nombre: "arma", html: await pintar(arma) }
    ];
  }
};
