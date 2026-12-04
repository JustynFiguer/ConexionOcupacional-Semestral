// main.js: menú del celular y entrada de la línea de fechas
(function () {
  var html = document.documentElement;
  var menuBtn = document.getElementById('menuBtn');
  var nav = document.getElementById('nav');

  // El botón "Modo lectura" se quitó: se limpia cualquier ajuste guardado antes
  html.classList.remove('lectura');
  try { localStorage.removeItem('co-lectura'); } catch (e) {}

  // Menú del celular: alterna la clase "open" y el ícono
  var ICON_MENU = menuBtn.querySelector('svg').outerHTML;
  var ICON_X = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
  function setMenu(open) {
    nav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.innerHTML = (open ? ICON_X : ICON_MENU) + '<span class="sr">' + (open ? 'Cerrar menú' : 'Abrir menú') + '</span>';
  }
  menuBtn.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });

  // Línea de fechas (inicio): se dibuja una sola vez al entrar en pantalla
  var scale = document.querySelector('.scale-list');
  if (scale) {
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) {
      scale.classList.add('in');
    } else {
      var io = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        scale.classList.add('in');
      }, { threshold: 0.35 });
      io.observe(scale);
    }
  }

  // Barra superior: el logo grande se reduce al bajar la página.
  // El encabezado es fijo, así que al encogerse NO mueve el contenido (sin saltos).
  // Histéresis: se achica al pasar de 80 px y solo se agranda al volver bajo 20 px.
  var topbar = document.querySelector('.topbar');
  if (topbar) {
    var root = document.documentElement, compact = false, tick = false;
    var measure = function () {                       // guarda el alto "grande" en --tb-h
      if (nav.classList.contains('open')) return;     // con el menú abierto el alto no es el normal
      topbar.classList.add('no-anim');
      topbar.classList.remove('compact');
      root.style.setProperty('--tb-h', topbar.offsetHeight + 'px');
      if (compact) topbar.classList.add('compact');
      void topbar.offsetHeight;
      topbar.classList.remove('no-anim');
    };
    var update = function () {
      tick = false;
      var y = window.scrollY;
      if (!compact && y > 80) compact = true;
      else if (compact && y < 20) compact = false;
      else return;
      topbar.classList.toggle('compact', compact);
    };
    window.addEventListener('scroll', function () {
      if (!tick) { tick = true; requestAnimationFrame(update); }
    }, { passive: true });
    var t = null;
    var remeasure = function () { clearTimeout(t); t = setTimeout(measure, 120); };
    window.addEventListener('resize', remeasure);
    window.addEventListener('load', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    new MutationObserver(remeasure).observe(root, { attributes: true, attributeFilter: ['class', 'lang'] });
    measure();
    update();
  }
  // ============================================================
  // BLOQUE · CINTA DE TIPS · botón Pausar / Reanudar
  // Para qué sirve: detener el movimiento de la cinta cuando alguien
  // prefiere leer con calma (el estado se recuerda entre páginas).
  // ============================================================
  var tips = document.querySelector('.tips');
  var tipsBtn = document.getElementById('tipsPause');
  if (tips && tipsBtn) {
    var setTips = function (pausa) {
      tips.classList.toggle('pausa', pausa);                 // la clase "pausa" detiene la animación en CSS
      tipsBtn.setAttribute('aria-pressed', String(pausa));
      tipsBtn.textContent = pausa ? 'Reanudar' : 'Pausar';
    };
    var guardada = false;
    try { guardada = localStorage.getItem('co-tips-pausa') === '1'; } catch (e) {}
    setTips(guardada);
    tipsBtn.addEventListener('click', function () {
      var siguiente = !tips.classList.contains('pausa');
      setTips(siguiente);
      try { localStorage.setItem('co-tips-pausa', siguiente ? '1' : '0'); } catch (e) {}
    });
  }
})();
