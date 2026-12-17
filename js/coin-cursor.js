/* Cursor magic for DhanaKanaka:
   - moving the mouse leaves a trail of small gold coins that tumble and fall
   - a click drops a money bag (thaili) on that spot; it lands with a bounce,
     glows, spills a few coins and fades away.
   Purely decorative: it never blocks a click and it skips touch-only devices
   for the trail (a tap still drops the bag). */
(function () {
  var FLOWERS = document.body && document.body.dataset.page === 'dvg'; // DVG Balaga page: flowers and DVG's portrait
  var BAG = FLOWERS ? 'assets/img/dvg-portrait.webp' : 'assets/img/thaili.webp';
  var finePointer = window.matchMedia && matchMedia('(pointer: fine)').matches;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var css = '' +
    '.cc-canvas{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9998}' +
    '.cc-bag{position:fixed;left:0;top:0;width:60px;height:auto;pointer-events:none;z-index:9999;transform-origin:50% 100%;will-change:transform,opacity;' +
      'filter:drop-shadow(0 6px 10px rgba(10,35,80,.35))}' +
    '.cc-glow{position:fixed;left:0;top:0;width:150px;height:150px;margin:-75px 0 0 -75px;border-radius:50%;pointer-events:none;z-index:9998;' +
      'background:radial-gradient(closest-side,rgba(255,236,170,.85),rgba(230,200,119,.45) 45%,rgba(230,200,119,0) 72%);opacity:0;mix-blend-mode:screen}' +
    '@keyframes cc-drop{0%{transform:translate(var(--x),calc(var(--y) - 180px)) scale(.7);opacity:0}' +
      '12%{opacity:1}' +
      '42%{transform:translate(var(--x),var(--y)) scale(1.06,.9)}' +
      '54%{transform:translate(var(--x),calc(var(--y) - 16px)) scale(.96,1.04)}' +
      '66%{transform:translate(var(--x),var(--y)) scale(1.02,.97)}' +
      '74%{transform:translate(var(--x),var(--y)) scale(1)}' +
      '88%{transform:translate(var(--x),var(--y)) scale(1);opacity:1}' +
      '100%{transform:translate(var(--x),calc(var(--y) + 6px)) scale(.92);opacity:0}}' +
    '@keyframes cc-glow{0%,35%{opacity:0;transform:scale(.4)}48%{opacity:1;transform:scale(1)}70%{opacity:.8;transform:scale(1.15)}100%{opacity:0;transform:scale(1.4)}}' +
    '.cc-bag.go{animation:cc-drop 1.9s cubic-bezier(.3,.6,.3,1) forwards}' +
    '.cc-bag.go-glow{filter:drop-shadow(0 0 14px rgba(255,214,110,.95)) drop-shadow(0 6px 10px rgba(10,35,80,.35))}' +
    '.cc-glow.go{animation:cc-glow 1.9s ease-out forwards}' +
    '.cc-dvg{position:fixed;left:0;top:0;width:88px;height:88px;border-radius:50%;pointer-events:none;z-index:9999;border:3px solid #E6C877;' +
      'box-shadow:0 0 0 2px #0A2350,0 8px 18px rgba(10,35,80,.35);will-change:transform,opacity,box-shadow;opacity:0;object-fit:cover;background:#FBEBD0}' +
    '@keyframes cc-appear{0%{transform:translate(var(--x),var(--y)) scale(.35) rotate(-8deg);opacity:0}' +
      '22%{transform:translate(var(--x),var(--y)) scale(1.1) rotate(2deg);opacity:1;box-shadow:0 0 0 2px #0A2350,0 0 0 0 rgba(255,214,110,.0)}' +
      '34%{transform:translate(var(--x),var(--y)) scale(1) rotate(0)}' +
      '55%{box-shadow:0 0 0 2px #0A2350,0 0 26px 10px rgba(255,214,110,.85)}' +
      '82%{transform:translate(var(--x),var(--y)) scale(1);opacity:1;box-shadow:0 0 0 2px #0A2350,0 0 18px 6px rgba(255,214,110,.55)}' +
      '100%{transform:translate(var(--x),calc(var(--y) - 14px)) scale(.94);opacity:0}}' +
    '.cc-dvg.go{animation:cc-appear 2.2s cubic-bezier(.3,.7,.3,1) forwards}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // preload the bag so the first click is instant
  var pre = new Image(); pre.src = BAG;

  var cv = document.createElement('canvas'); cv.className = 'cc-canvas'; cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  var ctx = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2), W = 0, H = 0;
  function size() { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  size(); addEventListener('resize', size);

  var coins = [], running = false, last = 0, lx = null, ly = null;
  function coin(x, y, burst) {
    var ang = burst ? (-Math.PI / 2 + (Math.random() - .5) * 2.2) : 0;
    var sp = burst ? 2 + Math.random() * 3.5 : 0;
    coins.push({
      x: x + (burst ? 0 : (Math.random() - .5) * 8), y: y + (burst ? 0 : (Math.random() - .5) * 6),
      vx: burst ? Math.cos(ang) * sp : (Math.random() - .5) * 1.2,
      vy: burst ? Math.sin(ang) * sp : -0.6 - Math.random() * 1.2,
      r: burst ? 4 + Math.random() * 3 : 3.5 + Math.random() * 3,
      a: Math.random() * 6.28, va: .12 + Math.random() * .18, life: 0, max: 55 + Math.random() * 35,
      kind: Math.floor(Math.random() * 3), ph: Math.random() * 6.28
    });
    if (FLOWERS) { var p = coins[coins.length - 1]; p.r += 1.5; p.max += 40; p.va = (Math.random() - .5) * .08; if (!burst) p.vy = -0.3 - Math.random() * .6; }
    if (coins.length > 160) coins.shift();
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); }
  }
  var FL = [ // marigold, jasmine, rose
    { petals: 10, len: 1.0, wid: .42, col: '#F39C12', edge: '#C76A00', mid: '#E25E0B' },
    { petals: 5, len: 1.0, wid: .55, col: '#FFFDF5', edge: '#D9CFB0', mid: '#F2C94C' },
    { petals: 5, len: .95, wid: .62, col: '#E8577A', edge: '#B23A5B', mid: '#F6D36B' }
  ];
  function drawFlower(c, alpha) {
    var f = FL[c.kind];
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(c.x, c.y); ctx.rotate(c.a);
    ctx.scale(1, .75 + .25 * Math.abs(Math.cos(c.ph + c.life * .08)));
    ctx.fillStyle = f.col; ctx.strokeStyle = f.edge; ctx.lineWidth = .7;
    for (var i = 0; i < f.petals; i++) {
      ctx.rotate(6.2832 / f.petals);
      ctx.beginPath(); ctx.ellipse(0, -c.r * .55 * f.len, c.r * f.wid * .55, c.r * .55 * f.len, 0, 0, 6.2832); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = f.mid; ctx.beginPath(); ctx.arc(0, 0, c.r * .3, 0, 6.2832); ctx.fill();
    ctx.restore();
  }
  function draw(c, alpha) {
    if (FLOWERS) return drawFlower(c, alpha);
    var sx = Math.abs(Math.cos(c.a)) * .85 + .15;
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(c.x, c.y); ctx.scale(sx, 1);
    var g = ctx.createRadialGradient(-c.r * .35, -c.r * .35, c.r * .1, 0, 0, c.r);
    g.addColorStop(0, '#FFF3C4'); g.addColorStop(.45, '#F2C94C'); g.addColorStop(1, '#A87412');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, c.r, 0, 6.2832); ctx.fill();
    ctx.lineWidth = Math.max(.8, c.r * .16); ctx.strokeStyle = 'rgba(122,82,10,.85)'; ctx.stroke();
    if (sx > .6 && c.r > 4.5) { ctx.fillStyle = 'rgba(122,82,10,.8)'; ctx.font = '700 ' + (c.r * 1.15) + 'px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('₹', 0, c.r * .06); }
    ctx.restore();
  }
  function tick(t) {
    var dt = Math.min((t - last) / 16.7, 3) || 1; last = t;
    ctx.clearRect(0, 0, W, H);
    for (var i = coins.length - 1; i >= 0; i--) {
      var c = coins[i];
      c.vy += (FLOWERS ? .05 : .16) * dt; if (FLOWERS && c.vy > 1.6) c.vy = 1.6; c.vx *= .99; c.x += (c.vx + (FLOWERS ? Math.sin(c.ph + c.life * .07) * .6 : 0)) * dt; c.y += c.vy * dt; c.a += c.va * dt; c.life += dt;
      if (c.life > c.max || c.y > H + 20) { coins.splice(i, 1); continue; }
      var fade = c.life < 6 ? c.life / 6 : Math.max(0, 1 - (c.life - c.max * .6) / (c.max * .4));
      draw(c, Math.min(1, fade));
    }
    if (coins.length) requestAnimationFrame(tick); else { running = false; ctx.clearRect(0, 0, W, H); }
  }

  // trail: one coin every ~18px of travel, mouse / pen only
  if (finePointer) {
    addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      if (lx === null) { lx = e.clientX; ly = e.clientY; return; }
      var dx = e.clientX - lx, dy = e.clientY - ly, d = Math.sqrt(dx * dx + dy * dy);
      var step = reduce ? 60 : 18;
      if (d < step) return;
      var n = Math.min(3, Math.floor(d / step));
      for (var k = 1; k <= n; k++) coin(lx + dx * k / n, ly + dy * k / n, false);
      lx = e.clientX; ly = e.clientY;
    }, { passive: true });
    addEventListener('pointerleave', function () { lx = ly = null; });
  }

  // click: the thaili drops, glows and spills coins
  var live = 0;
  addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || live > 5) return;
    var x = e.clientX, y = e.clientY;
    var bag = document.createElement('img'); bag.src = BAG; bag.alt = ''; bag.className = FLOWERS ? 'cc-dvg' : 'cc-bag';
    var w = FLOWERS ? 88 : 60, h = FLOWERS ? 88 : Math.round(60 * 334 / 240);
    if (FLOWERS) { bag.style.setProperty('--x', (x - w / 2) + 'px'); bag.style.setProperty('--y', (y - h / 2) + 'px'); }
    if (!FLOWERS) { bag.style.setProperty('--x', (x - w / 2) + 'px'); bag.style.setProperty('--y', (y - h + 8) + 'px'); }
    var glow = document.createElement('div'); glow.className = 'cc-glow';
    glow.style.left = x + 'px'; glow.style.top = (FLOWERS ? y : (y - h / 2 + 6)) + 'px';
    document.body.appendChild(glow); document.body.appendChild(bag);
    live++;
    requestAnimationFrame(function () { bag.classList.add('go'); glow.classList.add('go'); });
    setTimeout(function () { if (!FLOWERS) bag.classList.add('go-glow'); for (var k = 0; k < (reduce ? 4 : (FLOWERS ? 12 : 10)); k++) coin(x, FLOWERS ? y : y - h * .45, true); }, FLOWERS ? 350 : 800);
    setTimeout(function () { bag.remove(); glow.remove(); live--; }, FLOWERS ? 2300 : 2000);
  }, { passive: true });
})();
