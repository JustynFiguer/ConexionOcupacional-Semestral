// Cambio de idioma (español, inglés, portugués, francés)
(function () {
  // Datos básicos
  var LANGS = ['es', 'en', 'pt', 'fr'];          // idiomas disponibles; el diccionario guarda [en, pt, fr]
  var T = window.CO_TRAD || {};                  // diccionario: texto en español → [en, pt, fr]
  var lang = 'es';                               // idioma activo (cambia con el selector)
  var NEUTRO = /^[\d\s\/\-·.,:;γβ°+%()]*$/;      // textos solo de números y símbolos: no se traducen
  var SEPARADORES = [' · ', ' | ', '. ', ': ']; // por dónde se parte un texto armado por el JavaScript
  var ATRIBUTOS = ['alt', 'placeholder', 'aria-label', 'title']; // atributos con texto visible o leído en voz alta
  var textOrig = new WeakMap();                  // nodo de texto → { es: texto original, shown: texto mostrado }
  var attrOrig = new WeakMap();                  // elemento → { atributo: { es, shown } }

  // Buscar una traducción
  function exacto(c) { return Object.prototype.hasOwnProperty.call(T, c) ? T[c] : null; }
  function look(c) {
    var d = exacto(c);
    if (d) return d;                              // texto exacto del diccionario
    if (NEUTRO.test(c)) return [c, c, c];         // números y símbolos se dejan igual
    for (var s = 0; s < SEPARADORES.length; s++) { // texto armado: probar cada separador
      var sep = SEPARADORES[s], i = c.indexOf(sep);
      while (i > 0) {
        var a = look(c.slice(0, i)), b = look(c.slice(i + sep.length));
        if (a && b) return [0, 1, 2].map(function (k) { return a[k] + sep + b[k]; });
        i = c.indexOf(sep, i + 1);
      }
    }
    return null;
  }

  // Traducir un texto
  function translate(s, l) {
    if (l === 'es') return s;
    var m = s.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!m[2]) return s;
    var r = look(m[2]);
    return r ? m[1] + r[LANGS.indexOf(l) - 1] + m[3] : s;
  }

  // Aplicar el idioma a la página
  function processText(node) {                    // un nodo de texto
    var rec = textOrig.get(node), cur = node.nodeValue, base;
    if (rec && cur === rec.shown) base = rec.es;  // es el que pusimos nosotros: partir del original
    else { base = cur; rec = null; }              // es un texto nuevo escrito por otro JavaScript
    var out = translate(base, lang);
    if (out !== base || rec) textOrig.set(node, { es: base, shown: out });
    if (out !== cur) node.nodeValue = out;
  }
  function processAttrs(el) {                     // los atributos con texto de un elemento
    if (!el.getAttribute) return;
    var rec = attrOrig.get(el) || {};
    ATRIBUTOS.forEach(function (a) {
      if (!el.hasAttribute(a)) return;
      var cur = el.getAttribute(a), r = rec[a], base;
      if (r && cur === r.shown) base = r.es; else { base = cur; r = null; }
      var out = translate(base, lang);
      if (out !== base || r) rec[a] = { es: base, shown: out };
      if (out !== cur) el.setAttribute(a, out);
    });
    attrOrig.set(el, rec);
  }
  function processTree(root) {                    // un nodo y todo lo que contiene
    if (root.nodeType === 3) { if (!/^(SCRIPT|STYLE)$/.test(root.parentNode.nodeName)) processText(root); return; }
    if (root.nodeType !== 1) return;
    processAttrs(root);
    [].forEach.call(root.querySelectorAll('[alt],[placeholder],[aria-label],[title]'), processAttrs);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, lista = [];
    while ((n = w.nextNode())) if (!/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) lista.push(n);
    lista.forEach(processText);
  }

  // Partes fuera del <body>
  var tituloEs = document.title;                  // título original en español
  var metaDesc = document.querySelector('meta[name="description"]');
  var metaEs = metaDesc ? metaDesc.getAttribute('content') : '';
  function applyHead() {
    document.title = translate(tituloEs, lang);
    if (metaDesc) metaDesc.setAttribute('content', translate(metaEs, lang));
  }

  // Buscadores (videoteca y recursos)
  function applySearch() {
    [].forEach.call(document.querySelectorAll('[data-text]'), function (el) {
      if (el.dataset.textEs === undefined) el.dataset.textEs = el.dataset.text;     // guardar el original
      if (lang === 'es') { el.dataset.text = el.dataset.textEs; return; }
      var partes = [].map.call(el.querySelectorAll('h2, h3, p'), function (x) { return x.textContent; }); // título, texto y fuente
      el.dataset.text = partes.join(' ').toLowerCase();
    });
    var input = document.querySelector('.search input');
    if (input) input.dispatchEvent(new Event('input'));                              // repetir la búsqueda
  }

  // Cambiar de idioma
  var obs = null;                                 // el vigilante (se crea en el bloque 7)
  function setLang(l) {
    if (LANGS.indexOf(l) === -1) l = 'es';
    lang = l;
    document.documentElement.lang = l;            // para lectores de pantalla y buscadores
    var sel = document.getElementById('langSel');
    if (sel) sel.value = l;
    processTree(document.body);
    applyHead();
    applySearch();
    if (obs) obs.takeRecords();                   // descartar los cambios que hicimos nosotros
    try { localStorage.setItem('co-idioma', l); } catch (e) {}
  }

  // Arranque
  function init() {
    var saved = 'es';
    try { saved = localStorage.getItem('co-idioma') || 'es'; } catch (e) {}
    var sel = document.getElementById('langSel');
    if (sel) sel.addEventListener('change', function () { setLang(sel.value); });
    obs = new MutationObserver(function (recs) {  // alguien cambió algo en la página
      if (lang !== 'es') recs.forEach(function (r) {
        if (r.type === 'childList') [].forEach.call(r.addedNodes, processTree);
        else if (r.type === 'characterData') processTree(r.target);
        else processAttrs(r.target);
      });
      obs.takeRecords();
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ATRIBUTOS });
    setLang(saved);
  }
  window.CO_IDIOMAS = { translate: translate, setLang: setLang };  // por si otro archivo lo necesita
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
