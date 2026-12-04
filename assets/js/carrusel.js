// El carrusel de la página de inicio
(function () {
  // Comprobar que estamos en la página de inicio
  var reel = document.querySelector('[data-reel]');
  if (!reel) return;                                   // si no hay carrusel, no hacer nada

  // Datos y ajustes
  var slides = JSON.parse(document.getElementById('slides-data').textContent); // fotos, títulos y textos (vienen en el HTML)
  var N = slides.length;                               // cuántas fotos hay (6)
  var DURATION = 5600;                                 // milisegundos que dura cada foto

  // Las 4 "máscaras suaves": degradados que van difuminando los bordes de la foto.
  // MX y MY se reemplazan por la posición del cursor. Cada foto usa una distinta.
  var SOFT = [
    'radial-gradient(ellipse 80% 88% at MX MY, #000 60%, transparent 100%)',
    'radial-gradient(circle at MX MY, #000 46%, transparent 78%)',
    'linear-gradient(118deg, transparent 0%, #000 16%, #000 84%, transparent 100%)',
    'radial-gradient(130% 90% at MX 115%, #000 52%, transparent 80%)'
  ];
  // Máscara con forma de celular (rectángulo con esquinas redondeadas) para el "efecto teléfono"
  var PHONE_MASK = 'url("data:image/svg+xml,' + encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 640'><rect x='18' y='16' width='264' height='608' rx='48' fill='white'/></svg>"
  ) + '")';

  // Íconos de pausa y de reproducir (el botón cambia entre los dos)
  var ICON_PAUSE = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="14" y="3" width="5" height="18" rx="1"/><rect x="5" y="3" width="5" height="18" rx="1"/></svg>';
  var ICON_PLAY = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/></svg>';

  // Tomar los elementos de la página que se van a modificar
  var $ = function (s) { return document.querySelector(s); };

  // Fondo desenfocado: cada foto se muestra completa y su propio color rellena los lados
  [].slice.call(reel.querySelectorAll('.slide')).forEach(function (f) {
    var im = f.querySelector('img');
    if (im) f.style.setProperty('--bg', 'url("' + im.src + '")');   // ruta completa: así el CSS la encuentra desde cualquier carpeta
  });
  var figs = [].slice.call(reel.querySelectorAll('.slide'));       // las 6 fotos apiladas
  var fills = [].slice.call(reel.querySelectorAll('.reel-bars b')); // las 6 barritas de progreso
  var count = $('.reel-count');                                    // "1 / 6"
  var kicker = $('#cap-kicker'), title = $('#cap-title'), text = $('#cap-text'), live = $('#cap-live'); // textos de la tarjeta
  var mini = $('.mini-phone'), miniImg = mini.querySelector('img'); // mini teléfono
  var note = $('#fx-note'), read = $('#fx-read');                  // avisos del sensor
  var pauseBtn = $('#reel-pause'), sensorBtn = $('#fx-sensor'), maskBtn = $('#fx-mask'); // botones

  // La "memoria" del carrusel (su estado)
  var index = 0, prog = 0;     // index = foto actual; prog = milisegundos transcurridos en esta foto
  var paused = false;          // ¿la persona lo pausó?
  var hold = false;            // ¿el cursor está encima? (si sí, se detiene mientras tanto)
  var fxPhone = false;         // ¿está activa la máscara de teléfono?
  var sensorOn = false;        // ¿se activó el sensor de inclinación?
  var listening = false;       // ¿ya estamos escuchando al sensor? (para no repetirlo)
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; // ¿pidió reducir movimiento?
  var tilt = { x: 0, y: 0, gamma: 0, beta: 0, source: 'cursor' };     // inclinación: x,y van de -1 a 1
  var sensorNote = 'Mueve el cursor sobre la foto. En el teléfono, activa el sensor.';
  var x0 = null;               // donde empezó el dedo/cursor al deslizar

  if (reduced) paused = true;  // con "reducir movimiento" empieza detenido

  // Render(): pintar todo según la memoria
  function render() {
    reel.classList.toggle('fx-phone', fxPhone);               // activa el estilo de teléfono si corresponde
    reel.style.setProperty('--tx', String(tilt.x));           // inclinación horizontal para el CSS
    reel.style.setProperty('--ty', String(tilt.y));           // inclinación vertical para el CSS
    count.textContent = (index + 1) + ' / ' + N;              // "2 / 6"

    // Posición de la máscara: sigue al cursor, moviéndose hasta 18 % y 16 % desde el centro
    var mx = (50 + tilt.x * 18) + '%';
    var my = (46 + tilt.y * 16) + '%';
    // Si hay teléfono, usa esa máscara; si no, una de las 4 suaves (rotan según la foto)
    var mask = fxPhone ? PHONE_MASK : 'none';                 // por defecto la foto se ve completa, sin recortes

    figs.forEach(function (f, i) {
      var on = i === index;                                   // ¿es la foto actual?
      f.classList.toggle('on', on);                           // solo la actual se ve (el CSS hace el desvanecido)
      f.setAttribute('aria-hidden', String(!on));             // las otras se esconden a lectores de pantalla
      var img = f.querySelector('img');
      img.alt = on ? slides[i].alt : '';                      // solo la actual lleva descripción
      img.style.setProperty('--mask', on ? mask : 'none');    // máscara solo en la actual
    });

    var s = slides[index];                                    // datos de la foto actual
    kicker.textContent = s.tag;
    title.textContent = s.title;
    text.textContent = s.text;
    live.textContent = s.title + '. ' + s.text;               // texto que leen los lectores de pantalla

    // Mini teléfono: gira hasta 14° y se desplaza según la inclinación
    mini.style.transform = 'rotate(' + (tilt.x * 14) + 'deg) translate(' + (tilt.x * 6) + 'px, ' + (tilt.y * 5) + 'px)';
    miniImg.src = s.src;                                      // muestra la misma foto

    note.textContent = sensorNote;                            // aviso sobre el estado del sensor
    // Lectura de ángulos: gamma (izquierda-derecha) y beta (adelante-atrás)
    read.textContent = (tilt.source === 'sensor' ? 'Giroscopio' : 'Cursor') +
      ': γ ' + Math.round(tilt.gamma || tilt.x * 28) + '°, β ' + Math.round(tilt.beta || 42 + tilt.y * 36) + '°';

    maskBtn.setAttribute('aria-pressed', String(fxPhone));
    maskBtn.textContent = fxPhone ? 'Máscara de teléfono' : 'Máscara editorial';
    pauseBtn.setAttribute('aria-label', paused ? 'Reproducir carrusel' : 'Pausar carrusel');
    pauseBtn.setAttribute('aria-pressed', String(paused));
    pauseBtn.innerHTML = paused ? ICON_PLAY : ICON_PAUSE;     // ícono según el estado
  }

  // Moverse de foto y pausar
  function go(dir) {                                          // dir = 1 (siguiente) o -1 (anterior)
    index = (index + dir + N) % N;                            // el "% N" hace que dé la vuelta (de la 6 a la 1)
    prog = 0;                                                 // la barrita vuelve a empezar
    render();
  }
  function togglePause() { paused = !paused; render(); }

  // El reloj del carrusel (cambio automático)
  var last = performance.now();
  (function loop(now) {
    var dt = now - last; last = now;                          // tiempo transcurrido desde el cuadro anterior
    if (!paused && !hold && !reduced && !document.hidden) {
      prog += dt;
      if (prog >= DURATION) { prog = 0; index = (index + 1) % N; render(); }
    }
    fills.forEach(function (el, k) {
      var w = k < index ? 1 : k === index ? Math.min(prog / DURATION, 1) : 0; // 0 = vacía, 1 = llena
      el.style.transform = 'scaleX(' + w + ')';
    });
    requestAnimationFrame(loop);                              // pedir el siguiente cuadro
  })(last);

  // Sensor de inclinación (giroscopio del celular)
  async function enableSensor() {
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        var res = await DeviceOrientationEvent.requestPermission(); // iPhone: pide permiso
        if (res !== 'granted') {
          sensorNote = 'Permiso denegado. Puedes seguir moviendo el cursor sobre la foto.';
          render(); return;
        }
      }
    } catch (e) {
      sensorNote = 'Este navegador no abrió el sensor. El cursor sigue moviendo la máscara.';
      render(); return;
    }
    sensorOn = true;                  // a partir de ahora manda el sensor, no el cursor
    if (listening) return;            // si ya estaba escuchando, no repetir
    listening = true;
    fxPhone = true;                   // al activar el sensor se pasa a la máscara de teléfono
    sensorNote = 'Sensor activo. Inclina el teléfono: la máscara y el encuadre se mueven.';
    window.addEventListener('deviceorientation', function (e) {
      if (e.gamma == null && e.beta == null) return;           // el dispositivo no entregó datos
      var gamma = e.gamma || 0, beta = e.beta || 0;
      tilt = {
        x: Math.max(-1, Math.min(1, gamma / 28)),              // ±28° equivale a ±1
        y: Math.max(-1, Math.min(1, (beta - 42) / 36)),        // 42° es la posición "normal" de sostener el celular
        gamma: gamma, beta: beta, source: 'sensor'
      };
      render();
    });
    render();
  }

  // Eventos (lo que hace la persona)
  // Cursor encima = el carrusel se detiene; al salir, sigue
  reel.addEventListener('pointerenter', function () { hold = true; });
  reel.addEventListener('pointerleave', function () { hold = false; });

  // Mover el cursor: convierte su posición a un valor de -1 (izquierda/arriba) a 1 (derecha/abajo)
  reel.addEventListener('pointermove', function (e) {
    if (sensorOn) return;                                      // si manda el sensor, ignorar el cursor
    var r = reel.getBoundingClientRect();
    tilt = {
      x: ((e.clientX - r.left) / r.width) * 2 - 1,
      y: ((e.clientY - r.top) / r.height) * 2 - 1,
      gamma: tilt.gamma, beta: tilt.beta, source: 'cursor'
    };
    render();
  });

  // Deslizar (swipe): guarda dónde empezó y, al soltar, si se movió más de 48 px cambia de foto
  reel.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
  reel.addEventListener('pointerup', function (e) {
    if (x0 == null) return;
    var dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 48) go(dx < 0 ? 1 : -1);               // izquierda = siguiente, derecha = anterior
  });

  // Teclado: flechas cambian de foto, barra espaciadora pausa
  reel.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === ' ') { e.preventDefault(); togglePause(); }
  });

  // Botones
  $('#reel-prev').addEventListener('click', function () { go(-1); });
  $('#reel-next').addEventListener('click', function () { go(1); });
  pauseBtn.addEventListener('click', togglePause);
  sensorBtn.addEventListener('click', enableSensor);
  maskBtn.addEventListener('click', function () { fxPhone = !fxPhone; render(); });

  // Primer dibujo al cargar la página
  render();
})();
