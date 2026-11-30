/* =========================================================================
   geo-helper.js — Módulo reutilizable de geolocalización (Vanilla JS)
   Tema 6.3 · PWA · Juan Jose Diaz Barroso

   Contiene SOLO 4 funciones. Todo lo demás del proyecto es interfaz.
   Regla del laboratorio: toda la asincronía se construye con new Promise
   y se consume con .then/.catch (sin funciones asíncronas declarativas).
   ========================================================================= */

(function (global) {
  'use strict';

  /* Umbral del profesor: menos de 30 m se considera GPS real. */
  var UMBRAL_GPS_ALTA = 30;

  /* ---------------------------------------------------------------------
     1) El navegador devuelve códigos numéricos; los pasamos a texto.
        1 = PERMISSION_DENIED · 2 = POSITION_UNAVAILABLE · 3 = TIMEOUT
     --------------------------------------------------------------------- */
  function traducirErrorGeolocalizacion(error) {
    switch (error.code) {
      case 1:
        return 'Permiso de ubicación denegado. Puedes ingresar tu zona manualmente.';
      case 2:
        return 'No fue posible determinar tu ubicación (señal GPS o Wi-Fi no disponible).';
      case 3:
        return 'Se agotó el tiempo de espera intentando obtener las coordenadas.';
      default:
        return 'Ocurrió un error inesperado al consultar la ubicación.';
    }
  }

  /* ---------------------------------------------------------------------
     2) Margen de error (coords.accuracy) → etiqueta visual.
        Devuelve un objeto para poder usarlo en la interfaz y en los estilos.
     --------------------------------------------------------------------- */
  function clasificarPrecision(precisionMetros) {
    if (precisionMetros < UMBRAL_GPS_ALTA) {
      return { nivel: 'alta', etiqueta: 'Precisión GPS Alta' };
    }
    return { nivel: 'aproximada', etiqueta: 'Ubicación Aproximada (Wi-Fi / IP)' };
  }

  /* ---------------------------------------------------------------------
     3) LA FUNCIÓN CLAVE: convierte el callback nativo en una Promesa.
        - resolve  → objeto normalizado (siempre la misma estructura)
        - reject   → Error con mensaje en español
     --------------------------------------------------------------------- */
  function obtenerUbicacionActual(opcionesPersonalizadas) {
    var opciones = Object.assign(
      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 30000
      },
      opcionesPersonalizadas
    );

    return new Promise(function (resolve, reject) {
      if (!navigator.geolocation) {
        reject(new Error('Este navegador no soporta la API de Geolocalización.'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        function (posicion) {
          var precision = Math.round(posicion.coords.accuracy);
          resolve({
            latitud: posicion.coords.latitude,
            longitud: posicion.coords.longitude,
            precisionMetros: precision,
            timestamp: posicion.timestamp,
            calidad: clasificarPrecision(precision)
          });
        },
        function (error) {
          reject(new Error(traducirErrorGeolocalizacion(error)));
        },
        opciones
      );
    });
  }

  /* ---------------------------------------------------------------------
     4) Permissions API: pregunta el estado ANTES de pedir la ubicación.
        Devuelve 'granted' | 'denied' | 'prompt'.
     --------------------------------------------------------------------- */
  function consultarEstadoPermisoGeo() {
    if (!('permissions' in navigator)) {
      return Promise.resolve('prompt');
    }

    return navigator.permissions
      .query({ name: 'geolocation' })
      .then(function (resultado) {
        return resultado.state;
      })
      .catch(function () {
        return 'prompt';
      });
  }

  /* ---------------------------------------------------------------------
     Utilidad de presentación (grados decimales → texto legible).
     --------------------------------------------------------------------- */
  function formatearCoordenadas(latitud, longitud) {
    var lat = Math.abs(latitud).toFixed(5) + '° ' + (latitud >= 0 ? 'N' : 'S');
    var lon = Math.abs(longitud).toFixed(5) + '° ' + (longitud >= 0 ? 'E' : 'O');
    return lat + ', ' + lon;
  }

  /* ---------------------------------------------------------------------
     API pública: lo único que app.js puede usar.
     --------------------------------------------------------------------- */
  global.GeoHelper = {
    UMBRAL_GPS_ALTA: UMBRAL_GPS_ALTA,
    obtenerUbicacionActual: obtenerUbicacionActual,
    consultarEstadoPermisoGeo: consultarEstadoPermisoGeo,
    clasificarPrecision: clasificarPrecision,
    formatearCoordenadas: formatearCoordenadas
  };
})(window);
