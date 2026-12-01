// Música de fondo (solo suena en el equipo del operador). Fuentes: carpeta «Fondo» de Drive, archivos del equipo y, opcional, YouTube.
import { urlAudio } from "../comun/drive.js?v=10";
export function iniciarFondo(ctx) {
  const { $, el, msg, getLive, audioCancion } = ctx;
  const audio = $("bgAudio");
  let pistas = [], drive = [], locales = [], yt = null, cur = -1, quiere = false, base = Number(localStorage.getItem("lev:fondoVol") || 60) / 100, vol = 0, ytPlayer = null, ytListo = false, modoYT = false;
  try { drive = JSON.parse(localStorage.getItem("lev:fondoDrive") || "[]"); } catch (e) {}
  $("fVol").value = Math.round(base * 100);

  const armar = () => { pistas = [...drive.map((p) => ({ nombre: p.name, url: urlAudio(p.id) })), ...locales]; pintar(); };
  function pintar() {
    $("fLista").innerHTML = "";
    pistas.forEach((p, i) => $("fLista").append(el("button", { class: "small item" + (i === cur && !modoYT ? " on" : ""), style: "justify-content:flex-start;text-align:left;min-height:40px", text: (i === cur && !modoYT ? "♪ " : "") + p.nombre, on: { click: () => tocar(i) } })));
    if (!pistas.length) $("fLista").append(el("div", { class: "muted", style: "font-size:13px", text: "Sin pistas todavía. Poné audios en una subcarpeta «Fondo» de tu carpeta de Drive o sumá archivos de tu equipo." }));
    $("fNombre").textContent = modoYT ? "YouTube" : cur >= 0 && pistas[cur] ? pistas[cur].nombre : "Sin pista";
    $("fPlay").textContent = quiere ? "❚❚ Pausar" : "▶ Música";
    $("bgYT").classList.toggle("hide", !modoYT);
  }
  function tocar(i) {
    if (!pistas.length) return;
    detenerYT(); modoYT = false; cur = (i + pistas.length) % pistas.length; quiere = true;
    audio.src = pistas[cur].url; audio.play().catch(() => msg("No se pudo reproducir la música de fondo (revisá que el archivo esté compartido)."));
    pintar();
  }
  const detenerYT = () => { try { if (ytPlayer && ytListo) ytPlayer.pauseVideo(); } catch (e) {} };
  audio.addEventListener("ended", () => tocar(cur + 1));
  audio.addEventListener("error", () => { if (audio.src) msg("No se pudo cargar esa pista de fondo."); });
  $("fPlay").onclick = () => {
    if (modoYT) { quiere = !quiere; try { quiere ? ytPlayer.playVideo() : ytPlayer.pauseVideo(); } catch (e) {} pintar(); return; }
    if (cur < 0) return tocar(0);
    quiere = !quiere; quiere ? audio.play().catch(() => {}) : audio.pause(); pintar();
  };
  $("fNext").onclick = () => !modoYT && tocar(cur + 1); $("fPrev").onclick = () => !modoYT && tocar(cur - 1);
  $("fVol").oninput = () => { base = $("fVol").value / 100; localStorage.setItem("lev:fondoVol", $("fVol").value); };
  $("fArchivo").onclick = () => $("fFile").click();
  $("fFile").onchange = () => { [...$("fFile").files].forEach((f) => locales.push({ nombre: f.name.replace(/\.[^.]+$/, ""), url: URL.createObjectURL(f) })); $("fFile").value = ""; armar(); };

  // YouTube (opcional)
  function idYT(t) { const m = (t || "").match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/) || (/^[\w-]{11}$/.test((t || "").trim()) ? [0, t.trim()] : null); return m ? m[1] : ""; }
  function cargarAPI() {
    return new Promise((ok, fail) => {
      if (window.YT && window.YT.Player) return ok();
      const prev = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { if (prev) prev(); ok(); };
      const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.onerror = () => fail(new Error("No se pudo cargar YouTube")); document.head.append(s);
    });
  }
  $("fYTok").onclick = async () => {
    const id = idYT($("fYT").value); if (!id) return msg("No pude leer el enlace de YouTube.");
    try {
      await cargarAPI(); audio.pause(); modoYT = true; quiere = true; yt = id;
      if (ytPlayer) { ytPlayer.loadVideoById(id); }
      else { $("bgYT").innerHTML = '<div id="bgYTp"></div>'; ytPlayer = new YT.Player("bgYTp", { width: "100%", height: "160", videoId: id, playerVars: { autoplay: 1, playsinline: 1 }, events: { onReady: () => { ytListo = true; ytPlayer.setVolume(0); ytPlayer.playVideo(); } } }); }
      pintar();
    } catch (e) { msg(e.message); }
  };

  // Volumen: baja al proyectar un versículo y se calla mientras suena la canción principal
  function objetivo() {
    const live = getLive(); let o = base;
    if ($("fDuck").checked && live && live.mode === "verse" && live.screen === "live") o *= 0.22;
    if (audioCancion() && !audioCancion().paused) o = 0;
    return o;
  }
  setInterval(() => {
    vol += (objetivo() - vol) * 0.2; if (Math.abs(objetivo() - vol) < 0.005) vol = objetivo();
    if (modoYT) { try { if (ytListo) ytPlayer.setVolume(Math.round(vol * 100)); } catch (e) {} } else audio.volume = Math.min(1, Math.max(0, vol));
  }, 100);

  armar();
  return { setDrive(lista) { drive = lista; try { localStorage.setItem("lev:fondoDrive", JSON.stringify(lista)); } catch (e) {} armar(); } };
}
