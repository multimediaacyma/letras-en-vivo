// Utilidades para audio en Google Drive
import { driveApiKey } from "./config.js?v=10";
export function idDeDrive(texto) {
  if (!texto) return "";
  const t = texto.trim();
  let m = t.match(/\/d\/([a-zA-Z0-9_-]{10,})/) || t.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (m) return m[1];
  return /^[a-zA-Z0-9_-]{20,}$/.test(t) ? t : "";
}
export function urlAudio(id) {
  return driveApiKey
    ? "https://www.googleapis.com/drive/v3/files/" + id + "?alt=media&key=" + driveApiKey
    : "https://drive.google.com/uc?export=download&id=" + id;
}
export function mmss(seg) {
  if (seg == null || isNaN(seg)) return "–";
  const s = Math.max(0, Math.round(seg));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}

// ---------- Sincronización de una carpeta de Drive (subcarpetas de música y de letras) ----------
export function idDeCarpeta(texto) {
  if (!texto) return "";
  const t = texto.trim();
  const m = t.match(/\/folders\/([a-zA-Z0-9_-]{10,})/) || t.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (m) return m[1];
  return /^[a-zA-Z0-9_-]{20,}$/.test(t) ? t : "";
}
// Nombre comparable: sin extensión, sin tildes, minúsculas
export function normalizar(nombre) {
  return nombre.replace(/\.(mp3|m4a|wav|ogg|flac|aac|txt|docx|doc|pdf)$/i, "")
    .normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
export const quitarExtension = (n) => n.replace(/\.(mp3|m4a|wav|ogg|flac|aac|txt|docx|doc|pdf)$/i, "").trim();

const API = "https://www.googleapis.com/drive/v3/files";
async function pedir(url) {
  const r = await fetch(url);
  if (!r.ok) {
    let det = ""; try { det = (await r.json()).error.message; } catch (e) {}
    throw new Error("Drive respondió " + r.status + (det ? ": " + det : ""));
  }
  return r;
}
export async function listarCarpeta(id) {
  const q = encodeURIComponent("'" + id + "' in parents and trashed=false");
  const url = API + "?q=" + q + "&fields=" + encodeURIComponent("files(id,name,mimeType)") + "&pageSize=1000&key=" + driveApiKey;
  return (await (await pedir(url)).json()).files || [];
}
// Lee un .docx (Word): es un zip; se extrae word/document.xml y se saca el texto de los párrafos
async function textoDeDocx(buf) {
  const dv = new DataView(buf), u8 = new Uint8Array(buf);
  let eocd = -1;
  for (let i = u8.length - 22; i >= 0; i--) { if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; } }
  if (eocd < 0) throw new Error("El .docx no es válido");
  const n = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  for (let k = 0; k < n; k++) {
    const metodo = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true);
    const nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true);
    const lho = dv.getUint32(p + 42, true);
    const nombre = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl));
    if (nombre === "word/document.xml") {
      const ds = lho + 30 + dv.getUint16(lho + 26, true) + dv.getUint16(lho + 28, true);
      const datos = u8.subarray(ds, ds + csize);
      let xml;
      if (metodo === 0) xml = new TextDecoder().decode(datos);
      else {
        const stream = new Blob([datos]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
        xml = await new Response(stream).text();
      }
      return xml.split("</w:p>").map((par) =>
        par.replace(/<w:tab\/>/g, " ").replace(/<w:br[^>]*\/>/g, "\n").replace(/<(?!w:t[ >])[^>]*>/g, "").replace(/<w:t[^>]*>/g, "")
      ).join("\n")
        .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
    }
    p += 46 + nl + el + cl;
  }
  throw new Error("No encontré el texto dentro del .docx");
}
const MIME_DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
export const esLetraSoportada = (a) =>
  a.mimeType === "application/vnd.google-apps.document" || a.mimeType === "text/plain" || a.mimeType === MIME_DOCX || /\.docx$/i.test(a.name || "");
// Lee el texto de una letra: Google Doc (se exporta), .docx de Word o archivo .txt
export async function leerLetra(archivo) {
  if (archivo.mimeType === "application/vnd.google-apps.document")
    return (await (await pedir(API + "/" + archivo.id + "/export?mimeType=text/plain&key=" + driveApiKey)).text()).replace(/^\uFEFF/, "");
  if (archivo.mimeType === "text/plain")
    return (await (await pedir(API + "/" + archivo.id + "?alt=media&key=" + driveApiKey)).text()).replace(/^\uFEFF/, "");
  if (archivo.mimeType === MIME_DOCX || /\.docx$/i.test(archivo.name || ""))
    return textoDeDocx(await (await pedir(API + "/" + archivo.id + "?alt=media&key=" + driveApiKey)).arrayBuffer());
  return null;
}
export const hayClave = () => !!driveApiKey;
