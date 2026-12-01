// Biblia (Reina-Valera 1909): buscador de citas, lector, proyección de versículos y lista "Pasajes del mensaje"
export function iniciarBiblia(ctx) {
  const { $, el, patch, write, watch, seguro, msg, getLive, tab } = ctx;
  const BASE = new URL("../data/biblia/rv1909/", import.meta.url).href;
  let libros = [], libroIdx = 0, cap = 1, texto = null, sel = new Set(), ultimo = null, cola = [];
  const cacheLibros = {};

  const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[.\s]+/g, " ").trim();
  const sinEsp = (s) => norm(s).replace(/ /g, "");

  async function cargarLibro(i) {
    if (!cacheLibros[i]) { const r = await fetch(BASE + (i + 1) + ".json?v=10"); if (!r.ok) throw new Error("No pude leer el libro"); cacheLibros[i] = await r.json(); }
    return cacheLibros[i];
  }
  function buscarLibro(q) {
    const t = sinEsp(q); if (!t) return -1;
    let i = libros.findIndex((l) => sinEsp(l.n) === t || l.a.some((a) => sinEsp(a) === t));
    if (i >= 0) return i;
    const empiezaNum = /^\d/.test(t);
    const cand = libros.map((l, k) => ({ k, n: sinEsp(l.n) })).filter((x) => x.n.startsWith(t) && (empiezaNum || !/^\d/.test(x.n)));
    return cand.length ? cand[0].k : -1;
  }
  // "Juan 3:16", "Juan 3:16-18", "1 Co 13:4-7", "Salmos 23"
  function parseCita(s) {
    const m = s.trim().match(/^(\d?\s*[^\d:,.\-–]+?)\s*(\d+)?(?:\s*[:,.]\s*(\d+)(?:\s*[-–]\s*(\d+))?)?$/);
    if (!m) return null;
    const libro = buscarLibro(m[1]); if (libro < 0) return null;
    return { libro, cap: m[2] ? Number(m[2]) : 1, v1: m[3] ? Number(m[3]) : null, v2: m[4] ? Number(m[4]) : m[3] ? Number(m[3]) : null };
  }
  const refDe = (verses) => {
    const v = [...verses].sort((a, b) => a - b), nom = libros[libroIdx].n + " " + cap + ":";
    const partes = []; let ini = v[0], prev = v[0];
    for (let k = 1; k <= v.length; k++) { if (v[k] !== prev + 1) { partes.push(ini === prev ? "" + ini : ini + "-" + prev); ini = v[k]; } prev = v[k]; }
    return nom + partes.join(",");
  };
  const textoDe = (verses) => {
    const v = [...verses].sort((a, b) => a - b);
    return v.length === 1 ? texto[v[0] - 1] : v.map((n) => n + " " + texto[n - 1]).join(" ");
  };

  async function mostrar(libro, capitulo, resaltar) {
    libroIdx = libro; cap = capitulo;
    const data = await cargarLibro(libro);
    cap = Math.min(Math.max(1, cap), data.c.length); texto = data.c[cap - 1];
    $("bLibro").value = String(libro);
    $("bCap").innerHTML = ""; data.c.forEach((_, k) => $("bCap").append(el("option", { value: String(k + 1), text: String(k + 1) }))); $("bCap").value = String(cap);
    sel = new Set(resaltar || []); ultimo = null; pintarVersos();
    if (resaltar && resaltar.length) { const d = $("bVersos").querySelector('[data-v="' + resaltar[0] + '"]'); if (d) d.scrollIntoView({ block: "center" }); }
  }
  function pintarVersos() {
    $("bVersos").innerHTML = "";
    texto.forEach((t, k) => {
      const n = k + 1;
      $("bVersos").append(el("button", { class: "verso" + (sel.has(n) ? " on" : ""), "data-v": String(n), on: { click: (e) => {
        if (e.shiftKey && ultimo) { const [a, b] = [Math.min(ultimo, n), Math.max(ultimo, n)]; for (let x = a; x <= b; x++) sel.add(x); }
        else if (sel.has(n)) sel.delete(n); else sel.add(n);
        ultimo = n; pintarVersos(); } } }, el("b", { text: n + " " }), document.createTextNode(t)));
    });
    $("bSelInfo").textContent = sel.size ? refDe(sel) : "Tocá los versículos que quieras (Shift para un rango).";
  }

  // Proyección
  function proyectar(ref, txt, qIdx) { seguro(() => patch("live", { mode: "verse", verse: { ref, text: txt }, qIdx: qIdx == null ? -1 : qIdx, screen: "live", sub: 0, ts: Date.now() })); }
  $("bProy").onclick = () => { if (!sel.size) return msg("Elegí al menos un versículo."); proyectar(refDe(sel), textoDe(sel), -1); };
  $("bAdd").onclick = () => { if (!sel.size) return msg("Elegí al menos un versículo."); guardarCola([...cola, { ref: refDe(sel), text: textoDe(sel) }]); msg("Agregado a «Pasajes del mensaje»."); };

  // Lista "Pasajes del mensaje"
  const guardarCola = (items) => seguro(() => write("setlists/mensaje", { name: "Mensaje", items }));
  watch("setlists/mensaje", (v) => { cola = v && v.items ? Object.values(v.items) : []; pintarCola(); });
  function pintarCola() {
    const live = getLive(), cur = live && live.mode === "verse" ? live.qIdx : -2;
    $("bCola").innerHTML = ""; $("bColaVacia").classList.toggle("hide", cola.length > 0);
    cola.forEach((p, i) => {
      const mover = (d) => { const a = [...cola], j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; guardarCola(a); };
      $("bCola").append(el("div", { class: "card item" + (i === cur ? " cur" : "") },
        el("div", { class: "grow" }, el("b", { text: p.ref }), el("div", { class: "muted", style: "font-size:13px;max-height:2.6em;overflow:hidden", text: p.text })),
        el("button", { class: "small primary", text: "Proyectar", on: { click: () => proyectar(p.ref, p.text, i) } }),
        el("button", { class: "small", text: "↑", "aria-label": "Subir", on: { click: () => mover(-1) } }),
        el("button", { class: "small", text: "↓", "aria-label": "Bajar", on: { click: () => mover(1) } }),
        el("button", { class: "small", text: "✕", "aria-label": "Quitar", on: { click: () => guardarCola(cola.filter((_, k) => k !== i)) } })));
    });
  }
  watch("live", pintarCola);
  // "Siguiente"/"Anterior" mientras se proyecta un versículo: pasa al pasaje siguiente de la lista
  function pasar(d) {
    const live = getLive(); if (!cola.length) return msg("La lista «Pasajes del mensaje» está vacía.");
    const i = Math.min(Math.max((live && live.qIdx != null ? live.qIdx : -1) + d, 0), cola.length - 1);
    proyectar(cola[i].ref, cola[i].text, i);
  }

  // Buscador de citas
  async function buscar() {
    const c = parseCita($("bCita").value);
    if (!c) return msg("No entendí la cita. Probá con «Juan 3:16» o «Salmos 23».");
    const data = await cargarLibro(c.libro);
    if (c.cap > data.c.length) return msg(libros[c.libro].n + " tiene " + data.c.length + " capítulos.");
    const max = data.c[c.cap - 1].length;
    let res = []; if (c.v1) for (let v = c.v1; v <= Math.min(c.v2 || c.v1, max); v++) res.push(v);
    await mostrar(c.libro, c.cap, res); tab("biblia");
  }
  $("bIr").onclick = () => buscar().catch((e) => msg("Error: " + e.message));
  $("bCita").addEventListener("keydown", (e) => { if (e.key === "Enter") $("bIr").click(); });
  $("bLibro").onchange = () => mostrar(Number($("bLibro").value), 1).catch((e) => msg("Error: " + e.message));
  $("bCap").onchange = () => mostrar(libroIdx, Number($("bCap").value)).catch((e) => msg("Error: " + e.message));

  // Inicio
  (async () => {
    try {
      const r = await fetch(BASE + "indice.json?v=10"); const j = await r.json(); libros = j.libros; $("bVersion").textContent = j.version;
      libros.forEach((l, i) => { const o = el("option", { value: String(i), text: l.n }); $("bLibro").append(o); });
      await mostrar(42, 3, [16]); sel = new Set(); pintarVersos(); // Juan 3 por defecto, sin nada elegido
    } catch (e) { $("bSelInfo").textContent = "No se pudo cargar la Biblia (¿archivos subidos a GitHub?)."; }
  })();
  return { pasar };
}
