/* =========================================================================
   sw.js — Service Worker del Laboratorio 6.3
   Objetivo del profesor: precachear el App Shell, incluido ./geo-helper.js
   ========================================================================= */

var CACHE = 'geo-helper-v1';

var APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './geo-helper.js',
  './app.js',
  './manifest.json',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/favicon-32.png',
  './icons/apple-touch-icon.png'
];

/* 1) Instalación: descarga y guarda todos los archivos. */
self.addEventListener('install', function (evento) {
  evento.waitUntil(
    caches
      .open(CACHE)
      .then(function (cache) {
        return cache.addAll(APP_SHELL);
      })
      .then(function () {
        return self.skipWaiting();
      })
  );
});

/* 2) Activación: elimina cachés viejos y toma el control. */
self.addEventListener('activate', function (evento) {
  evento.waitUntil(
    caches
      .keys()
      .then(function (claves) {
        return Promise.all(
          claves.map(function (clave) {
            if (clave !== CACHE) {
              return caches.delete(clave);
            }
            return Promise.resolve();
          })
        );
      })
      .then(function () {
        return self.clients.claim();
      })
  );
});

/* 3) Fetch: primero el caché (funciona sin conexión) y si no está, la red.
   Nota: si publicas cambios, sube el número de CACHE para refrescar. */
self.addEventListener('fetch', function (evento) {
  evento.respondWith(
    caches.match(evento.request).then(function (enCache) {
      return enCache || fetch(evento.request);
    })
  );
});
