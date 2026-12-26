# NoelleMangas

Sitio estático inspirado en la estructura de un lector de manga. Usa contenido, marca e imágenes demostrativas originales.

## Vista local

Ejecuta el servidor local incluido:

```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1
```

Luego visita `http://localhost:8001`.

## Publicar en GitHub Pages

1. Crea un repositorio nuevo en GitHub.
2. Sube todos los archivos de esta carpeta a la rama `main`.
3. En GitHub, abre **Settings > Pages**.
4. En **Build and deployment**, selecciona **Deploy from a branch**.
5. Elige la rama `main` y la carpeta `/ (root)`.
6. Guarda. La URL aparecerá en la sección Pages.

GitHub Pages sirve archivos estáticos; no necesita servidor Node, PHP ni base de datos.
