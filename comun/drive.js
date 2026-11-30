// Utilidades para audio en Google Drive
import { driveApiKey } from "./config.js";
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
// Lee el texto de una letra: Google Doc (se exporta) o archivo .txt
export async function leerLetra(archivo) {
  let url;
  if (archivo.mimeType === "application/vnd.google-apps.document") url = API + "/" + archivo.id + "/export?mimeType=text/plain&key=" + driveApiKey;
  else if (archivo.mimeType === "text/plain") url = API + "/" + archivo.id + "?alt=media&key=" + driveApiKey;
  else return null;
  return (await (await pedir(url)).text()).replace(/^﻿/, "");
}
export const hayClave = () => !!driveApiKey;
