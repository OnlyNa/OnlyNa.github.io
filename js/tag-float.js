function initTagFloat() {
  var stage = document.getElementById('tag-float-stage');
  if (!stage || stage.dataset.floatInit) return;
  stage.dataset.floatInit = '1';
  var canvas = document.getElementById('tag-float-canvas');
  var list = document.querySelector('.tagcloud-content');
  if (!stage || !list) return;
  var links = Array.prototype.slice.call(list.querySelectorAll('a[data-weight]'));
  if (!links.length) return;
  list.style.display = 'none';

  var palette = ['#425aef', '#367df7', '#059669', '#7c3aed', '#db2777', '#d97706', '#0891b2'];
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 800, H = 560, hovered = null, pointer = { active: false, x: -9999, y: -9999 };
  var ctx = canvas.getContext('2d');

  var tags = links.map(function (a, i) {
    var name = a.textContent.trim();
    var count = parseInt(a.getAttribute('data-weight'), 10) || 1;
    var el = document.createElement('a');
    el.href = a.getAttribute('href');
    el.innerHTML = '<span style="width:7px;height:7px;border-radius:50%;background:' + palette[i % palette.length] + ';flex-shrink:0"></span>' + name +
      '<span style="font-size:.62em;opacity:.55;font-weight:400">' + count + '</span>';
    var size = 15.5 + 15 * Math.sqrt(count / 20);
    el.style.cssText = 'position:absolute;left:0;top:0;display:inline-flex;align-items:center;gap:8px;padding:8px 17px;border-radius:999px;' +
      'background:rgba(255,255,255,.82);border:1px solid rgba(66,90,239,.25);box-shadow:0 6px 18px rgba(30,45,110,.10);' +
      'backdrop-filter:blur(6px);color:inherit;font-weight:600;line-height:1.25;white-space:nowrap;text-decoration:none;' +
      'font-size:' + size + 'px;will-change:transform;z-index:' + (10 + count);
    el.addEventListener('pointerenter', function () { hovered = i; el.style.borderColor = palette[i % palette.length]; });
    el.addEventListener('pointerleave', function () { hovered = null; el.style.borderColor = 'rgba(66,90,239,.25)'; });
    stage.appendChild(el);
    var ang = Math.random() * Math.PI * 2, spd = 6 + Math.random() * 9;
    return { el: el, count: count, fx: 0, fy: 0, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
             phase: Math.random() * Math.PI * 2, halfW: 50, halfH: 17 };
  });

  function resize() {
    var r = stage.getBoundingClientRect();
    W = Math.max(280, r.width); H = Math.max(300, r.height);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    tags.forEach(function (t) {
      var b = t.el.getBoundingClientRect();
      t.halfW = Math.max(28, b.width / 2); t.halfH = Math.max(13, b.height / 2);
      if (!t.fx) { t.fx = t.halfW + 14 + Math.random() * Math.max(40, W - t.halfW * 2 - 28);
                   t.fy = t.halfH + 14 + Math.random() * Math.max(40, H - t.halfH * 2 - 28); }
      t.fx = Math.min(W - t.halfW - 26, Math.max(t.halfW + 26, t.fx));
      t.fy = Math.min(H - t.halfH - 22, Math.max(t.halfH + 22, t.fy));
    });
  }

  stage.addEventListener('pointermove', function (e) {
    var r = stage.getBoundingClientRect();
    pointer.active = true; pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top;
  });
  stage.addEventListener('pointerleave', function () { pointer.active = false; });

  var last = performance.now(), running = true;
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
    if (!running || document.hidden) return;
    var tSec = now / 1000;
    var move = dt * (hovered !== null ? 0.4 : 1);

    if (!reduced) {
      for (var i = 0; i < tags.length; i++) {
        var t = tags[i];
        t.vx += Math.cos(tSec * 0.8 + t.phase) * 3.5 * move;
        t.vy += Math.sin(tSec * 1.0 + t.phase) * 3.5 * move;
        if (pointer.active) {
          var dx = t.fx - pointer.x, dy = t.fy - pointer.y, d2 = dx * dx + dy * dy, R = 120;
          if (d2 > 1 && d2 < R * R) {
            var d = Math.sqrt(d2), push = ((R - d) / R) * 90 * move;
            t.vx += dx / d * push; t.vy += dy / d * push;
          }
        }
        for (var j = i + 1; j < tags.length; j++) {
          var o = tags[j], ox = t.fx - o.fx, oy = t.fy - o.fy;
          if (Math.abs(ox) < (t.halfW + o.halfW) * 1.02 && Math.abs(oy) < (t.halfH + o.halfH) * 1.35) {
            var len = Math.hypot(ox, oy) || 1, f = 60 * move;
            t.vx += ox / len * f; t.vy += oy / len * f;
            o.vx -= ox / len * f; o.vy -= oy / len * f;
          }
        }
        var spd = Math.hypot(t.vx, t.vy) || 1, maxS = 26, minS = 6;
        if (spd > maxS) { t.vx = t.vx / spd * maxS; t.vy = t.vy / spd * maxS; }
        else if (spd < minS) { t.vx = t.vx / spd * minS; t.vy = t.vy / spd * minS; }
        t.fx += t.vx * move; t.fy += t.vy * move;
        var px = t.halfW + 26, py = t.halfH + 22;
        if (t.fx < px) { t.fx = px; t.vx = Math.abs(t.vx); }
        else if (t.fx > W - px) { t.fx = W - px; t.vx = -Math.abs(t.vx); }
        if (t.fy < py) { t.fy = py; t.vy = Math.abs(t.vy); }
        else if (t.fy > H - py) { t.fy = H - py; t.vy = -Math.abs(t.vy); }
      }
    }

    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1;
    for (var a = 0; a < tags.length; a++) for (var b = a + 1; b < tags.length; b++) {
      var dd = Math.hypot(tags[a].fx - tags[b].fx, tags[a].fy - tags[b].fy);
      if (dd < 140) {
        ctx.strokeStyle = 'rgba(66,90,239,' + ((1 - dd / 140) * 0.16).toFixed(3) + ')';
        ctx.beginPath(); ctx.moveTo(tags[a].fx, tags[a].fy); ctx.lineTo(tags[b].fx, tags[b].fy); ctx.stroke();
      }
    }
    tags.forEach(function (t) {
      var pulse = reduced ? 1 : 0.97 + 0.045 * Math.sin(tSec * 1.4 + t.phase);
      t.el.style.transform = 'translate3d(' + (t.fx - t.halfW) + 'px,' + (t.fy - t.halfH) + 'px,0) scale(' + pulse.toFixed(3) + ')';
    });
  }

  resize();
  if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
  else window.addEventListener('resize', resize);
  if (window.IntersectionObserver) new IntersectionObserver(function (es) { running = es[0].isIntersecting; }).observe(stage);
  requestAnimationFrame(frame);
}

function bootTagFloat(){ initTagFloat(); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootTagFloat); else bootTagFloat();
document.addEventListener('pjax:complete', bootTagFloat);
document.addEventListener('pjax:success', bootTagFloat);
new MutationObserver(function(){ if (document.getElementById('tag-float-stage')) bootTagFloat(); })
  .observe(document.documentElement, { childList: true, subtree: true });
