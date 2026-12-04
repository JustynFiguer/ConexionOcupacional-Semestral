// Lo propio de cada página
(function () {
  // Herramientas comunes
  var page = document.body.dataset.page;                       // en qué página estamos
  var $ = function (s, r) { return (r || document).querySelector(s); };            // buscar un elemento
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); }; // buscar varios

  // Herramienta 1 · chips(): botones de filtro
  function chips(sel, onPick) {
    var btns = $$(sel);
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        btns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        onPick(b.dataset.f);
      });
    });
  }

  // Herramienta 2 · buscador(): caja de búsqueda en vivo
  function buscador(itemSel, emptyId) {
    var input = $('.search input');
    var items = $$(itemSel);
    var empty = document.getElementById(emptyId);
    input.addEventListener('input', function () {
      var n = input.value.trim().toLowerCase();                // lo escrito, sin espacios ni mayúsculas
      var shown = 0;
      items.forEach(function (it) {
        var ok = !n || it.dataset.text.indexOf(n) !== -1;      // sin texto = mostrar todo
        it.hidden = !ok;
        if (ok) shown++;
      });
      empty.hidden = shown !== 0;                              // mensaje solo si no hay ninguna
    });
  }

  // Página especialidades
  if (page === 'especialidades') {
    var cards = $$('.card[data-cat]');
    var ficha = document.getElementById('ficha');
    var data = JSON.parse(document.getElementById('esp-data').textContent);  // textos de las 7 especialidades
    function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); } // evita que el texto se interprete como código
    chips('.chip', function (f) {
      cards.forEach(function (c) { c.hidden = !(f === 'all' || c.dataset.cat === f); }); // "all" = todas
    });
    $$('[data-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        var s = data.filter(function (x) { return x.title === b.dataset.open; })[0]; // buscar la especialidad pulsada
        ficha.innerHTML = '<article class="box ficha"><h2>' + esc(s.title) + '</h2><p>' + esc(s.text) +
          '</p><p>El terapeuta ocupacional acuerda objetivos con la persona y su familia. Esta ficha es una orientación general, no un plan de tratamiento.</p>' +
          '<button type="button" class="btn" id="cerrar-ficha">Cerrar ficha</button></article>';
        ficha.hidden = false;
        ficha.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });                                  // mostrar la ficha
        document.getElementById('cerrar-ficha').addEventListener('click', function () { ficha.hidden = true; ficha.innerHTML = ''; });
      });
    });
  }

  // Página panamá y el mundo
  if (page === 'panama') {
    var regions = JSON.parse(document.getElementById('reg-data').textContent); // datos de las 5 regiones
    var btns = $$('.region');
    var det = document.getElementById('region-detail');
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var r = regions.filter(function (x) { return x.id === b.dataset.id; })[0];
        btns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); // marca el activo
        det.querySelector('h3').textContent = r.name;
        det.querySelector('p').textContent = r.text;
        det.querySelector('.src').textContent = 'Fuente: ' + r.src;
      });
    });
  }

  // Página galería
  if (page === 'galeria') {
    var slides = JSON.parse(document.getElementById('slides-data').textContent); // las 6 fotos con sus textos
    var items = $$('.gi');
    var lb = document.getElementById('lb');                    // la capa de foto ampliada
    var list = slides, cur = 0;                                // list = fotos navegables; cur = posición actual
    chips('.chip', function (f) {
      items.forEach(function (g) { g.hidden = !(f === 'all' || g.dataset.tag === f); });
    });
    function show() {                                          // dibuja la foto actual en la capa ampliada
      var s = list[cur];
      lb.setAttribute('aria-label', s.title);
      $('img', lb).src = s.src; $('img', lb).alt = s.alt;
      $('figcaption', lb).textContent = s.title + '. ' + s.text;
    }
    items.forEach(function (g) {
      g.addEventListener('click', function () {
        var visibles = items.filter(function (x) { return !x.hidden; });                // solo las del filtro actual
        list = visibles.map(function (x) { return slides[+x.dataset.i]; });             // sus datos, en orden
        cur = visibles.indexOf(g);                                                      // cuál se pulsó
        show(); lb.hidden = false;                                                      // mostrar ampliada
      });
    });
    $('[data-lb=prev]').addEventListener('click', function () { cur = (cur + list.length - 1) % list.length; show(); });
    $('[data-lb=next]').addEventListener('click', function () { cur = (cur + 1) % list.length; show(); });
    $('[data-lb=close]').addEventListener('click', function () { lb.hidden = true; });
    addEventListener('keydown', function (e) { if (!lb.hidden && e.key === 'Escape') lb.hidden = true; });
  }

  /* BLOQUE · VIDEOS DE YOUTUBE (galeria.html)
     Para qué sirve: cada <div class="yt" data-yt="..."> muestra primero la miniatura del video con un
     botón de reproducir (sin cargar el reproductor, así no aparece ningún error al abrir la página).
     Qué hace: acepta el enlace completo o solo el código del video. Al pulsar:
       - si la página está en internet (http/https) crea el reproductor de YouTube y lo reproduce ahí mismo;
       - si la página se abrió como archivo local (file://), YouTube bloquea los reproductores incrustados
         (error 153), así que abre el video en una pestaña nueva de YouTube.
     Si data-yt está vacío, muestra un aviso en lugar del video. */
  var ytBoxes = document.querySelectorAll('.yt');
  for (var yi = 0; yi < ytBoxes.length; yi++) {
    (function (box) {
      var raw = (box.getAttribute('data-yt') || '').trim();
      var m = raw.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/) || raw.match(/^([A-Za-z0-9_-]{11})$/);
      if (!m) { box.className = 'yt yt-vacio'; box.textContent = 'Video próximamente'; return; }
      var id = m[1], titulo = box.getAttribute('data-titulo') || 'Video';
      var enlace = 'https://www.youtube.com/watch?v=' + id;

      // Miniatura con botón de reproducir
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'yt-play';
      b.setAttribute('aria-label', 'Reproducir: ' + titulo);
      b.style.backgroundImage = 'url(https://i.ytimg.com/vi/' + id + '/hqdefault.jpg)';
      b.innerHTML = '<span aria-hidden="true">&#9654;</span>';
      box.appendChild(b);

      // Al pulsar: reproducir incrustado (http/https) o abrir en YouTube (archivo local)
      b.addEventListener('click', function () {
        if (location.protocol !== 'http:' && location.protocol !== 'https:') { window.open(enlace, '_blank', 'noopener'); return; }
        var f = document.createElement('iframe');
        f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
        f.title = titulo;
        f.allow = 'autoplay; accelerometer; encrypted-media; picture-in-picture; fullscreen';
        f.allowFullscreen = true;
        f.referrerPolicy = 'strict-origin-when-cross-origin';
        box.replaceChild(f, b);
      });

      // Enlace de respaldo bajo el video
      var l = document.createElement('a');
      l.href = enlace; l.target = '_blank'; l.rel = 'noopener';
      l.className = 'yt-link'; l.textContent = 'Ver en YouTube';
      box.parentNode.appendChild(l);
    })(ytBoxes[yi]);
  }

  // Páginas videoteca y recursos
  if (page === 'videoteca') buscador('.box[data-text]', 'vacio');
  if (page === 'recursos') buscador('.box[data-text]', 'vacio');

  // Página contacto · validación del formulario
  if (page === 'contacto') {
    var form = document.getElementById('formContacto'); // formulario de mensajes (no el de citas)
    var msgBox = document.getElementById('msg');
    form.addEventListener('submit', function (e) {
      e.preventDefault();                                      // no recargar la página
      var d = new FormData(form);                              // leer todos los campos
      var name = String(d.get('n') || '').trim();
      var email = String(d.get('e') || '').trim();
      var country = String(d.get('p') || '').trim();
      var reason = String(d.get('m') || '');
      var body = String(d.get('g') || '').trim();
      var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); // forma básica de correo
      msgBox.hidden = false;
      if (name.length < 2 || !emailOk || country.length < 2 || !reason || body.length < 10) {
        msgBox.className = 'err';                              // clase roja
        msgBox.textContent = 'Revisa nombre, un correo válido, país, motivo y un mensaje de al menos 10 caracteres.';
        return;
      }
      try {                                                    // guardar en este navegador
        var prev = JSON.parse(localStorage.getItem('co-mensajes') || '[]');
        prev.push({ name: name, country: country, reason: reason, at: new Date().toISOString() });
        localStorage.setItem('co-mensajes', JSON.stringify(prev.slice(-20)));
      } catch (err) {}
      form.reset();                                            // vaciar el formulario
      msgBox.className = 'ok';                                 // clase verde
      msgBox.textContent = 'Listo. El mensaje queda solo en este navegador. Este formulario no envía datos a ninguna institución.';
    });
  }
  // ============================================================
  // BLOQUE · PÁGINA CONTACTO · AGENDAR CITA
  // Para qué sirve: dibuja el calendario, las horas libres, los pasos,
  // el resumen en vivo y la tarjeta de éxito; valida el formulario de
  // citas y guarda/cancela citas en este navegador.
  // ============================================================
  if (page === 'contacto') (function () {
    // --- Ajustes de la agenda: aquí se cambian los días y horas de atención ---
    var DIAS_ATENCION = [1, 2, 3, 4, 5];                       // 0 = domingo, 1 = lunes ... 6 = sábado
    var HORAS = ['08:00', '09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00']; // horas de inicio
    var MESES_ADELANTE = 6;                                    // hasta cuántos meses a futuro se puede agendar
    var MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    var DIAS_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    var CLAVE = 'co-citas';                                    // nombre con el que se guardan las citas en el navegador
    var SIN_MOVIMIENTO = matchMedia('(prefers-reduced-motion: reduce)').matches; // si la persona pide menos animación

    // --- Elementos de la página ---
    var formCita = document.getElementById('formCita');
    var grid = document.getElementById('calendario');
    var tituloMes = document.getElementById('calTitulo');
    var btnPrev = document.getElementById('calPrev');
    var btnNext = document.getElementById('calNext');
    var cajaHoras = document.getElementById('horas');
    var avisoHoras = document.getElementById('horasAviso');
    var campoFecha = document.getElementById('citaFecha');
    var campoHora = document.getElementById('citaHora');
    var avisoCita = document.getElementById('msgCita');
    var lista = document.getElementById('listaCitas');
    var listaVacia = document.getElementById('citasVacio');
    var resumen = document.getElementById('resumenTxt');
    var pasos = [document.getElementById('paso1'), document.getElementById('paso2'), document.getElementById('paso3')];
    var exito = document.getElementById('citaExito');
    var exitoFecha = document.getElementById('exitoFecha');
    var exitoQuien = document.getElementById('exitoQuien');
    var otraCita = document.getElementById('otraCita');

    // --- Estado: mes que se ve en el calendario y día elegido ---
    var hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    var vista = { y: hoy.getFullYear(), m: hoy.getMonth() };
    var elegido = '';                                          // fecha elegida, formato AAAA-MM-DD

    // --- Herramientas pequeñas ---
    function dos(n) { return (n < 10 ? '0' : '') + n; }        // 5 -> "05"
    function iso(d) { return d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate()); }
    function leer() {                                          // citas guardadas
      try { return JSON.parse(localStorage.getItem(CLAVE) || '[]'); } catch (e) { return []; }
    }
    function guardar(arr) {                                    // guardar citas
      try { localStorage.setItem(CLAVE, JSON.stringify(arr)); } catch (e) {}
    }
    function crear(tag, clase, texto) {                        // crear un elemento rápido
      var el = document.createElement(tag);
      if (clase) el.className = clase;
      if (texto !== undefined) el.textContent = texto;
      return el;
    }
    function reanimar(el, clase) {                             // repetir una animación CSS
      el.classList.remove(clase); void el.offsetWidth; el.classList.add(clase);
    }

    // --- Efecto: pasos que se iluminan (datos, día, hora) ---
    function actualizarPasos() {
      var d = new FormData(formCita);
      var correoOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(d.get('ce') || '').trim());
      var datosOk = String(d.get('cn') || '').trim().length >= 2 && correoOk && !!d.get('cq');
      var hecho = [datosOk, !!campoFecha.value, !!campoHora.value];
      pasos.forEach(function (li, i) {
        var ya = li.classList.contains('listo');
        li.classList.toggle('listo', hecho[i]);
        if (hecho[i] && !ya && !SIN_MOVIMIENTO) reanimar(li, 'brinca');
      });
    }

    // --- Resumen en vivo de la fecha y hora elegidas ---
    function actualizarResumen() {
      var t = 'Aún sin elegir';
      if (elegido && campoHora.value) t = elegido + ' · ' + campoHora.value;
      else if (elegido) t = elegido;
      resumen.textContent = t;
      resumen.parentNode.classList.toggle('lleno', !!elegido);
      if (!SIN_MOVIMIENTO) reanimar(resumen, 'pop');
      actualizarPasos();
    }

    // --- Calendario: dibujar el mes ---
    function dibujarMes() {
      tituloMes.textContent = '';
      tituloMes.appendChild(crear('span', '', MESES[vista.m]));
      tituloMes.appendChild(document.createTextNode(' '));
      tituloMes.appendChild(crear('span', '', String(vista.y)));
      grid.textContent = '';
      DIAS_CORTOS.forEach(function (d) { grid.appendChild(crear('span', 'cal-dow', d)); });
      var primero = new Date(vista.y, vista.m, 1);
      var huecos = (primero.getDay() + 6) % 7;                 // la semana empieza en lunes
      for (var i = 0; i < huecos; i++) grid.appendChild(crear('span'));
      var total = new Date(vista.y, vista.m + 1, 0).getDate();
      var limite = new Date(hoy.getFullYear(), hoy.getMonth() + MESES_ADELANTE + 1, 0);
      for (var d = 1; d <= total; d++) {
        var fecha = new Date(vista.y, vista.m, d);
        var b = crear('button', 'cal-day' + (iso(fecha) === iso(hoy) ? ' hoy' : ''), String(d));
        b.type = 'button';
        b.dataset.f = iso(fecha);
        b.disabled = fecha < hoy || fecha > limite || DIAS_ATENCION.indexOf(fecha.getDay()) < 0;
        b.setAttribute('aria-pressed', String(b.dataset.f === elegido));
        b.addEventListener('click', function () {              // elegir un día
          elegido = this.dataset.f;
          campoFecha.value = elegido;
          campoHora.value = '';
          dibujarMes();
          dibujarHoras();
          actualizarResumen();
        });
        grid.appendChild(b);
      }
      btnPrev.disabled = vista.y === hoy.getFullYear() && vista.m === hoy.getMonth();
      var tope = new Date(hoy.getFullYear(), hoy.getMonth() + MESES_ADELANTE, 1);
      btnNext.disabled = vista.y === tope.getFullYear() && vista.m === tope.getMonth();
      if (!SIN_MOVIMIENTO) reanimar(grid, 'desliza');          // efecto al cambiar de mes
    }
    btnPrev.addEventListener('click', function () { vista.m--; if (vista.m < 0) { vista.m = 11; vista.y--; } dibujarMes(); });
    btnNext.addEventListener('click', function () { vista.m++; if (vista.m > 11) { vista.m = 0; vista.y++; } dibujarMes(); });

    // --- Horas libres del día elegido (se bloquean las ya tomadas y las que ya pasaron) ---
    function dibujarHoras() {
      cajaHoras.textContent = '';
      if (!elegido) { avisoHoras.textContent = 'Elige un día para ver las horas libres.'; avisoHoras.hidden = false; return; }
      var tomadas = leer().filter(function (c) { return c.fecha === elegido; }).map(function (c) { return c.hora; });
      var ahora = dos(new Date().getHours()) + ':' + dos(new Date().getMinutes());
      var libres = 0;
      HORAS.forEach(function (hh, i) {
        var b = crear('button', 'chip', hh);
        b.type = 'button';
        b.dataset.h = hh;
        b.style.setProperty('--i', i);                         // retraso para que entren una tras otra
        var pasada = elegido === iso(hoy) && hh <= ahora;
        b.disabled = tomadas.indexOf(hh) >= 0 || pasada;
        if (!b.disabled) libres++;
        b.setAttribute('aria-pressed', String(hh === campoHora.value));
        b.addEventListener('click', function () {              // elegir una hora
          campoHora.value = this.dataset.h;
          $$('.chip', cajaHoras).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
          actualizarResumen();
        });
        cajaHoras.appendChild(b);
      });
      avisoHoras.textContent = 'Ese día no tiene horas libres.';
      avisoHoras.hidden = libres > 0;
    }

    // --- Lista de citas guardadas, con botón para cancelar ---
    function dibujarLista() {
      var citas = leer().sort(function (a, b) { return (a.fecha + a.hora).localeCompare(b.fecha + b.hora); });
      lista.textContent = '';
      listaVacia.hidden = citas.length > 0;
      citas.forEach(function (c) {
        var li = crear('li');
        var info = crear('div');
        info.appendChild(crear('strong', '', c.fecha + ' · ' + c.hora));
        info.appendChild(crear('p', '', c.nombre + ' · ' + c.motivo));
        var del = crear('button', 'btn-ghost', 'Cancelar');
        del.type = 'button';
        del.addEventListener('click', function () {            // cancelar: quitar la cita y liberar la hora
          guardar(leer().filter(function (x) { return x.id !== c.id; }));
          dibujarLista(); dibujarHoras();
        });
        li.appendChild(info); li.appendChild(del);
        lista.appendChild(li);
      });
    }

    // --- Efecto: confeti al agendar (se borra solo) ---
    function confeti() {
      if (SIN_MOVIMIENTO) return;
      var colores = ['#2447a8', '#b8202f', '#0b1d51', '#0f6e56', '#e0a800'];
      for (var i = 0; i < 18; i++) {
        var p = crear('i', 'confeti');
        var ang = (Math.PI * 2 * i) / 18 + Math.random() * 0.4;
        var dist = 70 + Math.random() * 70;
        p.style.setProperty('--dx', Math.round(Math.cos(ang) * dist) + 'px');
        p.style.setProperty('--dy', Math.round(Math.sin(ang) * dist - 30) + 'px');
        p.style.setProperty('--giro', Math.round(Math.random() * 540) + 'deg');
        p.style.background = colores[i % colores.length];
        exito.appendChild(p);
        setTimeout(function (el) { return function () { el.remove(); }; }(p), 1300);
      }
    }

    // --- Enviar el formulario: validar, guardar y mostrar la tarjeta de éxito ---
    formCita.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = new FormData(formCita);
      var nombre = String(d.get('cn') || '').trim();
      var correo = String(d.get('ce') || '').trim();
      var quien = String(d.get('cq') || '');
      var correoOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
      avisoCita.hidden = false;
      if (nombre.length < 2 || !correoOk || !quien || !campoFecha.value || !campoHora.value) {
        avisoCita.className = 'err';
        avisoCita.textContent = 'Revisa tu nombre, un correo válido, quién agenda, y elige un día y una hora.';
        return;
      }
      var ocupada = leer().some(function (c) { return c.fecha === campoFecha.value && c.hora === campoHora.value; });
      if (ocupada) {                                           // por si otra pestaña tomó esa hora
        avisoCita.className = 'err';
        avisoCita.textContent = 'Esa hora ya fue tomada. Elige otra.';
        campoHora.value = ''; dibujarHoras(); actualizarResumen();
        return;
      }
      var cita = {
        id: Date.now(), nombre: nombre, correo: correo, telefono: String(d.get('ct') || '').trim(),
        quien: quien, modalidad: String(d.get('cm') || ''), motivo: String(d.get('cs') || ''),
        fecha: campoFecha.value, hora: campoHora.value, notas: String(d.get('cx') || '').trim()
      };
      var citas = leer(); citas.push(cita); guardar(citas);
      exitoFecha.textContent = cita.fecha + ' · ' + cita.hora;
      exitoQuien.textContent = cita.nombre + ' · ' + cita.motivo;
      formCita.reset(); elegido = ''; campoFecha.value = ''; campoHora.value = '';
      avisoCita.hidden = true;
      formCita.hidden = true; exito.hidden = false;            // cambiar el formulario por la tarjeta
      reanimar(exito, 'entra'); confeti(); exito.focus();
      dibujarMes(); dibujarHoras(); dibujarLista(); actualizarResumen();
    });

    // --- Botón "Agendar otra cita": volver al formulario ---
    otraCita.addEventListener('click', function () {
      exito.hidden = true; formCita.hidden = false;
      var primero = formCita.querySelector('input'); if (primero) primero.focus();
    });

    // --- Mientras se escribe, actualizar los pasos ---
    formCita.addEventListener('input', actualizarPasos);
    formCita.addEventListener('change', actualizarPasos);

    // --- Primer dibujo al abrir la página ---
    dibujarMes(); dibujarHoras(); dibujarLista(); actualizarResumen();
  })();
})();
