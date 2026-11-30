// Detección automática de secciones al pegar una letra
const BASE = { estrofa: "Estrofa", verso: "Estrofa", coro: "Coro", estribillo: "Coro", puente: "Puente", "pre-coro": "Pre-coro", precoro: "Pre-coro", intro: "Intro", final: "Final", interludio: "Interludio", outro: "Final" };

function encabezado(linea) {
  const limpio = linea.trim().replace(/^[\[\(\-–#\s]+|[\]\)\:\-–\s]+$/g, "").toLowerCase();
  const m = limpio.match(/^(estrofa|verso|coro|estribillo|puente|pre[- ]?coro|intro|final|interludio|outro)\s*(\d*)$/);
  if (!m) return null;
  const clave = m[1].replace(" ", "-");
  return BASE[clave] + (m[2] ? " " + m[2] : "");
}

// Texto pegado -> [{type, label, text}]
export function parseTexto(raw) {
  const bloques = []; let actual = null;
  const cerrar = () => { if (actual && actual.lineas.length) bloques.push(actual); actual = null; };
  raw.replace(/\r/g, "").split("\n").forEach((linea) => {
    const h = encabezado(linea);
    if (h) { cerrar(); actual = { label: h, lineas: [] }; }
    else if (!linea.trim()) { cerrar(); }
    else { if (!actual) actual = { label: null, lineas: [] }; actual.lineas.push(linea.trim()); }
  });
  cerrar();
  // Los bloques sin título: si un bloque se repite, es Coro; el resto, Estrofa 1, 2, 3...
  const veces = {};
  bloques.forEach((b) => { b.clave = b.lineas.join("\n").toLowerCase(); veces[b.clave] = (veces[b.clave] || 0) + 1; });
  let n = 0;
  return bloques.map((b) => {
    let label = b.label;
    if (!label) label = veces[b.clave] > 1 ? "Coro" : "Estrofa " + (++n);
    return { type: label.split(" ")[0].toLowerCase(), label, text: b.lineas.join("\n") };
  });
}

// [{label,text}] -> texto con [Título] para editar
export function formatSecciones(secs) {
  return secs.map((s) => "[" + s.label + "]\n" + s.text).join("\n\n");
}
