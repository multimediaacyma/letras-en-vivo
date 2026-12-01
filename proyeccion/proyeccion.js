import { watch } from "../comun/firebase.js?v=10";
import { cache } from "../comun/modelo.js?v=10";
import { paginar, CFG_DEFECTO, FUENTES } from "../comun/letras.js?v=10";
import { idDeDrive, urlAudio } from "../comun/drive.js?v=10";
const $ = (id) => document.getElementById(id);
const EMBED = new URLSearchParams(location.search).has("embed");
let song = (cache.load("song") || {}).data || null, songId = (cache.load("song") || {}).id || null, live = cache.load("live"), unsub = null, sid = null, ultimo = null, ultimoEstilo = "";
watch("live", (l) => { if (!l) return; live = l; cache.save("live", l);
  if (l.songId && l.songId !== sid) { if (unsub) unsub(); sid = l.songId; unsub = watch("songs/" + sid, (s) => { if (s) { song = s; songId = sid; cache.save("song", { id: sid, data: s }); render(); } }); }
  render(); });

const NEBULOSA = "radial-gradient(1.5px 1.5px at 12% 22%,#fff,transparent),radial-gradient(1px 1px at 33% 71%,#fffc,transparent),radial-gradient(1.5px 1.5px at 58% 14%,#fff,transparent),radial-gradient(1px 1px at 81% 38%,#fffc,transparent),radial-gradient(1.5px 1.5px at 90% 82%,#fff,transparent),radial-gradient(1px 1px at 46% 90%,#fffc,transparent),radial-gradient(60% 50% at 25% 30%,rgba(124,108,245,.55),transparent 70%),radial-gradient(55% 60% at 82% 72%,rgba(70,45,150,.65),transparent 70%),radial-gradient(120% 120% at 50% 50%,#1a1240,#07061a)";
function fondo(c) {
  if (c.bg === "color") return { background: c.c1 };
  if (c.bg === "grad") return { background: "linear-gradient(135deg," + c.c1 + "," + c.c2 + ")" };
  if (c.bg === "image" && c.img) { const id = idDeDrive(c.img); return { background: "#000 url('" + (id ? urlAudio(id) : c.img) + "') center/cover no-repeat" }; }
  return { background: NEBULOSA };
}
// Achica la letra hasta que entre en la pantalla
function ajustar(c, mult = 1) {
  const txt = $("txt"), base = innerWidth * 0.06 * mult * ((Number(c.size) || 100) / 100);
  let px = base; txt.style.fontSize = px + "px";
  for (let i = 0; i < 40 && px > 14 && (txt.scrollHeight > innerHeight * 0.80 || txt.scrollWidth > innerWidth * 0.90); i++) { px *= 0.92; txt.style.fontSize = px + "px"; }
}
function render() {
  const stage = $("stage"), txt = $("txt");
  const c = { ...CFG_DEFECTO, ...((live && live.cfg) || {}) };
  const pantalla = (live && live.screen) || "live";
  const verso = live && live.mode === "verse" && live.verse;
  const sec = !verso && song && live && songId === live.songId && song.sections && song.sections[live.sectionIdx || 0];
  Object.assign(stage.style, pantalla === "white" ? { background: "#fff" } : pantalla === "black" ? { background: "#000" } : fondo(c));
  stage.style.color = pantalla === "white" ? "#111" : "#fff";
  txt.style.fontFamily = FUENTES[c.font] || FUENTES.Inter;
  $("titulo").textContent = pantalla === "live" && c.title ? (verso ? "Reina-Valera 1909" : song ? song.title + (song.author ? " · " + song.author : "") : "") : "";
  $("refe").textContent = pantalla === "live" && verso ? live.verse.ref : "";
  $("marca").textContent = pantalla === "live" ? c.brand || "" : "";
  let nuevo = "";
  if (pantalla === "live") {
    if (verso) nuevo = live.verse.text;
    else if (sec) { const pags = paginar(sec.text, c.lines); nuevo = pags[Math.min(live.sub || 0, pags.length - 1)]; }
    else if (EMBED) nuevo = "";
  }
  const clave = (verso ? "v" : "c") + nuevo + "|" + c.font + "|" + c.size + "|" + c.lines + "|" + innerWidth;
  if (clave === ultimoEstilo) return; ultimoEstilo = clave;
  const poner = () => { txt.textContent = nuevo; ajustar(c, verso ? 0.75 : 1); txt.style.opacity = 1; txt.style.transform = "none"; };
  if (c.trans === "none" || nuevo === ultimo) { ultimo = nuevo; poner(); return; }
  ultimo = nuevo;
  txt.style.opacity = 0; txt.style.transform = c.trans === "slide" ? "translateY(3vh)" : "none";
  setTimeout(poner, 260);
}
window.addEventListener("resize", () => { ultimoEstilo = ""; render(); });
if (EMBED) $("hint").style.display = "none";
document.addEventListener("click", () => { if (EMBED) return; $("hint").style.display = "none"; if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); });
setTimeout(() => ($("hint").style.display = "none"), 8000);
render();
