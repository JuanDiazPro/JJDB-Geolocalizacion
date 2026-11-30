/* =========================================================================
   app.js — Interfaz, pre-permiso y consumo de GeoHelper
   Tema 6.3 · PWA · Juan Jose Diaz Barroso

   Orden mental:  clic → permiso → pre-permiso → promesa → resultado / plan B
   ========================================================================= */

(function () {
  'use strict';

  var Geo = window.GeoHelper;

  /* Última ubicación adjunta al reporte (GPS o zona manual). */
  var estado = { ubicacion: null };

  /* Atajo para no repetir document.getElementById 40 veces. */
  function $(id) {
    return document.getElementById(id);
  }

  var btnSolicitar = $('btn-solicitar');
  var btnAproximada = $('btn-aproximada');
  var chipPermiso = $('chip-permiso');

  var tarjetaPrePermiso = $('prepermiso');
  var btnConfirmar = $('btn-confirmar');
  var btnPrefieroManual = $('btn-prefiero-manual');

  var panelResultado = $('resultado');
  var resCoordenadas = $('res-coordenadas');
  var resPrecision = $('res-precision');
  var resBadge = $('res-badge');

  var mensajeError = $('mensaje-error');

  var panelManual = $('form-manual');
  var selectZona = $('select-zona');

  var formReporte = $('form-reporte');
  var inputDescripcion = $('input-descripcion');
  var listaReportes = $('lista-reportes');
  var resumen = $('resumen');

  /* ---------------------------------------------------------------------
     Arranque: al cargar NO se pide ubicación, solo se consulta el permiso.
     --------------------------------------------------------------------- */
  function iniciar() {
    conectarEventos();
    Geo.consultarEstadoPermisoGeo().then(pintarPermiso);
    registrarServiceWorker();
  }

  /* Service Worker: precachea el App Shell (incluido geo-helper.js). */
  function registrarServiceWorker() {
    if (!('serviceWorker' in navigator)) {
      $('estado-sw').textContent = 'Service Worker no soportado';
      return;
    }

    navigator.serviceWorker
      .register('./sw.js')
      .then(function () {
        $('estado-sw').textContent = 'Service Worker activo · la app funciona sin conexión';
      })
      .catch(function () {
        $('estado-sw').textContent = 'Service Worker no disponible';
      });
  }

  function pintarPermiso(permiso) {
    var textos = {
      granted: 'Permiso concedido',
      denied: 'Permiso bloqueado',
      prompt: 'Permiso sin decidir'
    };

    chipPermiso.textContent = textos[permiso] || 'Consultando permiso…';
    chipPermiso.setAttribute('data-estado', permiso);
    return permiso;
  }

  /* ---------------------------------------------------------------------
     Eventos: aquí vive el flujo de pre-permiso (3 estados).
     --------------------------------------------------------------------- */
  function conectarEventos() {
    btnSolicitar.addEventListener('click', function () {
      Geo.consultarEstadoPermisoGeo().then(function (permiso) {
        pintarPermiso(permiso);

        if (permiso === 'granted') {
          leerUbicacion(true);
          return;
        }

        if (permiso === 'denied') {
          mostrarError('Bloqueaste el permiso. Reactívalo en el candado 🔒 de la barra de direcciones o usa una zona manual.');
          mostrarSelector();
          return;
        }

        /* 'prompt': explicamos primero y NO disparamos el diálogo nativo. */
        tarjetaPrePermiso.hidden = false;
      });
    });

    /* Solo este clic (gesto real del usuario) pide las coordenadas.
       Es la regla de iOS: Safari exige un clic directo. */
    btnConfirmar.addEventListener('click', function () {
      tarjetaPrePermiso.hidden = true;
      leerUbicacion(true);
    });

    btnPrefieroManual.addEventListener('click', function () {
      tarjetaPrePermiso.hidden = true;
      mostrarSelector();
    });

    /* Mismo módulo, otras opciones: lectura aproximada (Wi-Fi / IP). */
    btnAproximada.addEventListener('click', function () {
      leerUbicacion(false);
    });

    panelManual.addEventListener('submit', guardarZonaManual);
    formReporte.addEventListener('submit', enviarReporte);
  }

  /* ---------------------------------------------------------------------
     Lectura de coordenadas: consume la promesa del helper.
     .then → éxito · .catch → plan B · último .then → siempre reactiva botones
     --------------------------------------------------------------------- */
  function leerUbicacion(alta) {
    mostrarError('');
    btnSolicitar.disabled = true;
    btnAproximada.disabled = true;

    Geo.obtenerUbicacionActual({
      enableHighAccuracy: alta,
      timeout: 8000,
      maximumAge: 0
    })
      .then(function (ubicacion) {
        estado.ubicacion = {
          tipo: 'gps',
          latitud: ubicacion.latitud,
          longitud: ubicacion.longitud,
          precisionMetros: ubicacion.precisionMetros,
          etiqueta: ubicacion.calidad.etiqueta
        };

        resCoordenadas.textContent = Geo.formatearCoordenadas(ubicacion.latitud, ubicacion.longitud);
        resPrecision.textContent = '± ' + ubicacion.precisionMetros + ' m';
        resBadge.textContent = ubicacion.calidad.etiqueta;
        resBadge.setAttribute('data-nivel', ubicacion.calidad.nivel);

        panelResultado.hidden = false;
        panelManual.hidden = true;
        resumen.textContent = 'Ubicación adjunta: ' + ubicacion.calidad.etiqueta + '.';
      })
      .catch(function (error) {
        /* Degradación elegante: el reporte nunca queda bloqueado. */
        mostrarError(error.message);
        mostrarSelector();
      })
      .then(function () {
        btnSolicitar.disabled = false;
        btnAproximada.disabled = false;
      });
  }

  function mostrarError(texto) {
    mensajeError.textContent = texto;
    mensajeError.hidden = !texto;
  }

  /* ---------------------------------------------------------------------
     Plan B: selector manual de zona (sin GPS).
     --------------------------------------------------------------------- */
  function mostrarSelector() {
    panelManual.hidden = false;
    selectZona.focus();
  }

  function guardarZonaManual(evento) {
    evento.preventDefault();

    if (!selectZona.value) {
      mostrarError('Elige una zona de la lista para continuar.');
      selectZona.focus();
      return;
    }

    estado.ubicacion = { tipo: 'manual', zona: selectZona.value };

    panelManual.hidden = true;
    panelResultado.hidden = true;
    mostrarError('');
    resumen.textContent = 'Ubicación adjunta: ' + selectZona.value + ' (zona manual).';
  }

  /* ---------------------------------------------------------------------
     Reporte: demuestra para qué sirven las coordenadas.
     --------------------------------------------------------------------- */
  function enviarReporte(evento) {
    evento.preventDefault();

    var descripcion = inputDescripcion.value.trim();

    if (!descripcion) {
      mostrarError('Escribe una breve descripción de la incidencia.');
      inputDescripcion.focus();
      return;
    }

    if (!estado.ubicacion) {
      mostrarError('Adjunta tu ubicación o elige una zona manual antes de enviar.');
      return;
    }

    var u = estado.ubicacion;
    var textoUbicacion = u.tipo === 'gps'
      ? Geo.formatearCoordenadas(u.latitud, u.longitud) + ' · ± ' + u.precisionMetros + ' m · ' + u.etiqueta
      : u.zona + ' · zona manual (sin GPS)';

    var item = document.createElement('li');

    var titulo = document.createElement('strong');
    titulo.textContent = descripcion;

    var meta = document.createElement('span');
    meta.textContent = textoUbicacion;

    item.appendChild(titulo);
    item.appendChild(meta);
    listaReportes.insertBefore(item, listaReportes.firstChild);

    inputDescripcion.value = '';
    mostrarError('');
    resumen.textContent = 'Reporte enviado (demo local) con ubicación ' +
      (u.tipo === 'gps' ? 'GPS' : 'manual') + '.';
  }

  /* --------------------------------------------------------------------- */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
