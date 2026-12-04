// logo3d.js: el logo de la barra superior se comporta como una esfera
// - se balancea suavemente, siguiendo el cursor (o el dedo)
// - da una vuelta completa al tocarlo y cada ~10 segundos
// - con "reducir movimiento" activado en el sistema, se queda quieto
(function () {
  var img = document.querySelector('.topbar .brand-mark');
  if (!img) return;

  // Envuelve el logo en una "esfera" con brillo
  var orb = document.createElement('span');
  orb.className = 'orb';
  img.parentNode.insertBefore(orb, img);
  orb.appendChild(img);
  var shine = document.createElement('span');
  shine.className = 'orb-shine';
  shine.setAttribute('aria-hidden', 'true');
  orb.appendChild(shine);

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var px = 0, py = 0, tx = 0, ty = 0;      // posición del cursor (-1 a 1), real y suavizada
  var spinStart = -1, SPIN_MS = 1500, nextSpin = 4000;

  window.addEventListener('pointermove', function (e) {
    px = (e.clientX / window.innerWidth - 0.5) * 2;
    py = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });
  orb.addEventListener('click', function () { if (spinStart < 0) spinStart = performance.now(); });

  function ease(p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }

  function frame(now) {
    var t = now / 1000;
    tx += (px - tx) * 0.06;
    ty += (py - ty) * 0.06;

    var ry = Math.sin(t * 0.9) * 16 + tx * 26;       // giro lateral
    var rx = Math.sin(t * 0.6 + 1) * 6 - ty * 14;    // inclinación
    var lift = Math.sin(t * 1.3) * 3;                // flota arriba y abajo

    if (spinStart < 0 && now > nextSpin) spinStart = now;
    if (spinStart >= 0) {
      var p = (now - spinStart) / SPIN_MS;
      if (p >= 1) { spinStart = -1; nextSpin = now + 10000; }
      else ry += ease(p) * 360;
    }

    img.style.transform = 'translateY(' + lift.toFixed(2) + 'px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)';
    // el brillo se desplaza como si la luz viniera de arriba a la izquierda
    shine.style.setProperty('--sx', (32 - ry * 0.35).toFixed(1) + '%');
    shine.style.setProperty('--sy', (26 + rx * 0.9).toFixed(1) + '%');
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
