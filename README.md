# Laboratorio 6.3 — Geolocalización Consciente y Reutilizable

PWA de reporte de incidencias que adjunta coordenadas **solo con consentimiento previo**,
diagnostica la precisión (`coords.accuracy`) y ofrece un **plan B** con selector manual de zona.

**Demo en vivo (GitHub Pages):** https://juandiazpro.github.io/JJDB-Geolocalizacion/

**Autor:** Juan Jose Diaz Barroso · Desarrollo de Aplicaciones Web Progresivas

---

## Archivos

| Archivo | Responsabilidad |
| --- | --- |
| `geo-helper.js` | Módulo reutilizable: promisifica `getCurrentPosition`, traduce errores 1/2/3, consulta la Permissions API y clasifica la precisión. |
| `app.js` | Interfaz: flujo de pre-permiso (3 estados), consumo del helper con `.then/.catch`, plan B manual y reporte. |
| `index.html` | Estructura. Carga `./geo-helper.js` **antes** de `./app.js`. |
| `sw.js` | Service Worker: precachea el App Shell, incluido `./geo-helper.js`. |
| `manifest.json` | Metadatos de la PWA instalable. |

## Cómo cumple el desafío

1. **Orden de carga y precaché:** `index.html` importa `./geo-helper.js` antes de `./app.js`,
   y `./geo-helper.js` está en la lista `APP_SHELL` de `sw.js`.
2. **Flujo de pre-permiso** (`app.js` → `conectarEventos`):
   - `granted` → `obtenerUbicacionActual()` directamente.
   - `prompt` → se muestra la tarjeta explicativa y **solo** el botón de confirmación dispara la lectura.
   - `denied` → selector manual de zona + instrucciones para reactivar el permiso.
3. **Indicador de calidad:** `clasificarPrecision()` compara `accuracy` con el umbral de 30 m y
   devuelve `Precisión GPS Alta` o `Ubicación Aproximada (Wi-Fi / IP)`.

## Restricciones técnicas

- 100 % JavaScript Vanilla, sin librerías externas.
- Sin funciones asíncronas declarativas: toda la asincronía usa `new Promise()` + `.then()` / `.catch()`.
- Rutas relativas y despliegue HTTPS en GitHub Pages.

## Flujo (resumen para la defensa)

```
clic "Adjuntar mi ubicación"
  └─ consultarEstadoPermisoGeo()            → 'granted' | 'prompt' | 'denied'
       ├─ granted → obtenerUbicacionActual() → .then(resultado) / .catch(plan B)
       ├─ prompt  → tarjeta de pre-permiso  → botón "Compartir mi ubicación" → lectura
       └─ denied  → selector manual de zona
```
