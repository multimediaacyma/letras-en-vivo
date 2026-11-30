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

// Divide el texto de una parte en pantallas de como máximo n líneas (n = 0: sin dividir)
export function paginar(texto, n) {
  const lineas = (texto || "").split("\n").filter((l, i, a) => l.trim() !== "" || (i > 0 && i < a.length - 1));
  const max = Number(n) || 0;
  if (!max || lineas.length <= max) return [lineas.join("\n")];
  const paginas = Math.ceil(lineas.length / max), por = Math.ceil(lineas.length / paginas); // reparte parejo
  const out = [];
  for (let i = 0; i < lineas.length; i += por) out.push(lineas.slice(i, i + por).join("\n"));
  return out;
}
// Apariencia por defecto de la pantalla de proyección
export const CFG_DEFECTO = { bg: "nebula", c1: "#2a1f55", c2: "#0d0b1e", img: "", font: "Inter", size: 100, lines: 0, trans: "fade", title: true, brand: "" };
export const FUENTES = { Inter: "Inter,system-ui,sans-serif", Georgia: "Georgia,serif", Arial: "Arial,Helvetica,sans-serif", "Arial Black": "'Arial Black',Impact,sans-serif", Trebuchet: "'Trebuchet MS',sans-serif", Verdana: "Verdana,Geneva,sans-serif" };
