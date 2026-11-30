# Guía: Firebase y GitHub Pages (etapa a)
Cuenta: multimediayalabanzas@gmail.com

## Firebase
1. Entrá a https://console.firebase.google.com con esa cuenta → «Crear un proyecto» → nombre `letras-en-vivo` → desactivá Google Analytics → Crear.
2. Menú izquierdo «Compilación» → «Realtime Database» → «Crear base de datos» → ubicación la que ofrezca por defecto → modo **bloqueado** → Habilitar.
3. Pestaña «Reglas» → borrá todo, pegá el contenido de `database.rules.json` → «Publicar».
4. «Compilación» → «Authentication» → «Comenzar» → «Correo electrónico/contraseña» → Habilitar → Guardar. Pestaña «Usuarios» → «Agregar usuario» (el correo y una contraseña del operador) → copiá el **UID** de ese usuario.
5. Volvé a Realtime Database → pestaña «Datos» → en la raíz «+» → nombre `operators` → dentro agregá un hijo con nombre = el UID y valor = `true`. (Sin este paso el operador puede entrar pero no puede escribir.)
6. Engranaje ⚙ «Configuración del proyecto» → «Tus apps» → ícono web `</>` → nombre `letras-en-vivo` → Registrar (sin Hosting). Copiá el bloque `firebaseConfig` y pegá los valores en `comun/config.js`.

## GitHub Pages
1. Creá la cuenta en https://github.com con el mismo correo (activá verificación en dos pasos).
2. «New repository» → nombre `letras-en-vivo` → Public → Create.
3. «uploading an existing file» → arrastrá TODO el contenido de esta carpeta (con las subcarpetas) → Commit changes.
4. «Settings» → «Pages» → Source: «Deploy from a branch» → Branch `main` / `/ (root)` → Save. En 1–2 minutos queda en `https://TU_USUARIO.github.io/letras-en-vivo/`.
5. Volvé a Firebase → Authentication → Configuración → «Dominios autorizados» → Agregar `TU_USUARIO.github.io`.

## Probar
- PC: abrí `/operador/`, ingresá, tocá «Cargar canción de prueba».
- Celular: abrí `/musicos/`. En otra pestaña o pantalla: `/proyeccion/` (clic para pantalla completa).
- Tocá «Siguiente» en el operador: los otros dos cambian al instante.
- Probá escribir desde músicos (F12 → consola): las reglas deben rechazarlo.
