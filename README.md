# NoelleMangas

Sitio estático inspirado en la estructura de un lector de manga. Usa contenido, marca e imágenes demostrativas originales.

## Vista local

Ejecuta el servidor local incluido:

```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1
```

Luego visita `http://localhost:8001`.

## Cuenta, historial y favoritos

El registro y el inicio de sesión se guardan en el navegador mediante `localStorage`. El historial y los favoritos quedan asociados al usuario activo en ese navegador. GitHub Pages no incluye servidor de cuentas, por lo que estos datos no se sincronizan entre dispositivos.

## Actualizar catálogo autorizado

El archivo `catalog.json` contiene títulos, portadas y enlaces de capítulos importados de `tumanga.net`. Para actualizarlo:

```powershell
powershell -ExecutionPolicy Bypass -File .\import-tumanga.ps1
```

El workflow `.github/workflows/sync-tumanga.yml` ejecuta esta actualización diariamente y permite ejecución manual desde GitHub Actions.

Después sube `catalog.json`, `index.html`, `styles.css` y `script.js` al repositorio.

## Publicar en GitHub Pages

1. Crea un repositorio nuevo en GitHub.
2. Sube todos los archivos de esta carpeta a la rama `main`.
3. En GitHub, abre **Settings > Pages**.
4. En **Build and deployment**, selecciona **Deploy from a branch**.
5. Elige la rama `main` y la carpeta `/ (root)`.
6. Guarda. La URL aparecerá en la sección Pages.

GitHub Pages sirve archivos estáticos; no necesita servidor Node, PHP ni base de datos.
