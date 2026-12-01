// Módulo común de Firebase: lo usan las tres vistas.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, onValue, set, update, get, remove } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { firebaseConfig } from "./config.js?v=10";

export const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
export const auth = getAuth(app);

// Escuchar un camino de la base en tiempo real
// Devuelve una función para dejar de escuchar
export const watch = (path, cb) => onValue(ref(db, path), (s) => cb(s.val()));
export const borrar = (path) => remove(ref(db, path));
// Escribir (solo funciona si el usuario es operador: lo exigen las reglas del servidor)
export const write = (path, val) => set(ref(db, path), val);
export const patch = (path, val) => update(ref(db, path), val);
export const read = async (path) => (await get(ref(db, path))).val();
// Estado de la conexión
export const watchConnection = (cb) => onValue(ref(db, ".info/connected"), (s) => cb(s.val() === true));

export { signInWithEmailAndPassword, signOut, onAuthStateChanged };
