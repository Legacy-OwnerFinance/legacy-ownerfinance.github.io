/* Holiday themes for Legacy - Owner Finance. Front-end only.
   Edit SEASONAL_THEME to change dates or turn a season off.
   Set enabled:false to disable automatic themes.
   Ranges are inclusive month-day in America/Chicago.
   A range that crosses New Year can be one span (start 12-27, end 01-02) or two.
   Preview any day: ?theme=christmas | ?theme=newyear | ?theme=none
*/
(function (root) {
  var SEASONAL_THEME = {
    enabled: true,
    timeZone: 'America/Chicago',
    /* Holiday splash while a season is on. Preview with ?splash=1..4.
       1 snow globe, 2 gift reveal, 3 Christmas lights, 4 ornament.
       Outside the season the regular splash is used. Change this number
       after one variant is chosen. */
    defaultSplash: 1,
    dismiss: { es: 'Cerrar', en: 'Dismiss' },
    seasons: [
      {
        id: 'christmas',
        ranges: [{ start: '12-01', end: '12-26' }],
        snow: true,
        confetti: false,
        banner: {
          es: 'Felices fiestas de parte de Legacy - Owner Finance',
          en: 'Happy Holidays from Legacy - Owner Finance'
        }
      },
      {
        id: 'newyear',
        /* December dates celebrate the coming January. */
        yearMode: 'upcoming',
        ranges: [
          { start: '12-27', end: '12-31' },
          { start: '01-01', end: '01-02' }
        ],
        snow: false,
        confetti: true,
        banner: {
          es: '¡Feliz Año Nuevo {year}!',
          en: 'Happy New Year {year}!'
        }
      }
    ]
  };

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function chicagoParts(date, timeZone) {
    var tz = timeZone || SEASONAL_THEME.timeZone || 'America/Chicago';
    var d = (date instanceof Date) ? date : new Date(date);
    if (isNaN(d.getTime())) d = new Date();
    var o = null;
    try {
      var fmt = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hourCycle: 'h23'
      });
      var parts = fmt.formatToParts(d);
      o = { year: 0, month: 0, day: 0 };
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        if (p.type === 'year' || p.type === 'month' || p.type === 'day') o[p.type] = parseInt(p.value, 10);
      }
    } catch (e) { o = null; }
    if (!o || !o.year || !o.month || !o.day) {
      o = { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
    }
    o.md = pad(o.month) + '-' + pad(o.day);
    o.ymd = o.year + '-' + o.md;
    return o;
  }

  function mdValue(md) {
    var p = String(md || '').split('-');
    return ((parseInt(p[0], 10) || 0) * 100) + (parseInt(p[1], 10) || 0);
  }

  function inRange(md, range) {
    if (!range) return false;
    var a = mdValue(range.start), b = mdValue(range.end), n = mdValue(md);
    if (!a || !b || !n) return false;
    if (a <= b) return n >= a && n <= b;
    return n >= a || n <= b;
  }

  function seasonById(config, id) {
    var list = (config && config.seasons) || [];
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i];
    return null;
  }

  function celebrationYear(season, parts) {
    if (season && season.yearMode === 'upcoming' && parts.month === 12) return parts.year + 1;
    return parts.year;
  }

  function pack(season, parts, source) {
    var year = celebrationYear(season || {}, parts);
    var id = season && season.id ? season.id : 'none';
    return {
      id: id,
      year: year,
      seasonKey: id === 'none' ? '' : id + '-' + year,
      ymd: parts.ymd,
      banner: (season && season.banner) || null,
      snow: !!(season && season.snow),
      confetti: !!(season && season.confetti),
      source: source
    };
  }

  function nonePack(parts, source) {
    return {
      id: 'none',
      year: parts.year,
      seasonKey: '',
      ymd: parts.ymd,
      banner: null,
      snow: false,
      confetti: false,
      source: source
    };
  }

  function matchSeason(parts, config) {
    var list = (config && config.seasons) || [];
    for (var i = 0; i < list.length; i++) {
      var season = list[i];
      if (!season || season.enabled === false) continue;
      var ranges = season.ranges || [];
      for (var j = 0; j < ranges.length; j++) {
        if (inRange(parts.md, ranges[j])) return pack(season, parts, 'date');
      }
    }
    return null;
  }

  function resolveTheme(date, config, param) {
    var cfg = config || SEASONAL_THEME;
    var parts = chicagoParts(date, cfg.timeZone);
    var q = String(param == null ? '' : param).toLowerCase();
    if (q === 'none') return nonePack(parts, 'param');
    if (q === 'christmas' || q === 'newyear') {
      var forced = seasonById(cfg, q) || { id: q, banner: null };
      var hit = pack(forced, parts, 'param');
      hit.id = q;
      hit.seasonKey = q + '-' + hit.year;
      return hit;
    }
    if (cfg.enabled === false) return nonePack(parts, 'disabled');
    return matchSeason(parts, cfg) || nonePack(parts, 'date');
  }

  function bannerText(resolved, lang) {
    if (!resolved || !resolved.banner) return '';
    var packBanner = resolved.banner;
    var raw = lang === 'en' ? (packBanner.en || packBanner.es || '') : (packBanner.es || packBanner.en || '');
    return String(raw).replace(/\{year\}/g, String(resolved.year));
  }

  function bannerStorageKey(resolved) {
    if (!resolved || !resolved.seasonKey || resolved.id === 'none') return '';
    return 'lof_season_banner_' + resolved.seasonKey;
  }

  function confettiStorageKey(resolved) {
    if (!resolved || resolved.id !== 'newyear' || !resolved.ymd) return '';
    return 'lof_season_confetti_newyear_' + resolved.ymd;
  }

  root.SEASONAL_THEME = SEASONAL_THEME;
  root.legacySeasonalTheme = {
    config: SEASONAL_THEME,
    chicagoParts: chicagoParts,
    resolveTheme: resolveTheme,
    bannerText: bannerText,
    bannerStorageKey: bannerStorageKey,
    confettiStorageKey: confettiStorageKey
  };

  if (!root.document || !root.document.documentElement) return;

  var doc = root.document;
  var param = '';
  try { param = new URLSearchParams(root.location.search).get('theme') || ''; } catch (e) {}
  var resolved = resolveTheme(new Date(), SEASONAL_THEME, param);
  var reduce = false;
  try { reduce = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e2) {}
  var storeKey = bannerStorageKey(resolved);
  var dismissed = false;
  try { if (storeKey && root.localStorage.getItem(storeKey) === '1') dismissed = true; } catch (e3) {}

  root.__legacyHoliday = {
    id: resolved.id,
    year: resolved.year,
    seasonKey: resolved.seasonKey,
    ymd: resolved.ymd,
    banner: resolved.banner,
    snow: resolved.snow && !reduce,
    confetti: resolved.confetti && !reduce,
    dismissed: dismissed,
    reduce: reduce,
    source: resolved.source
  };

  var html = doc.documentElement;
  var on = resolved.id === 'christmas' || resolved.id === 'newyear';
  html.classList.toggle('lof-season-on', on);
  html.classList.toggle('lof-season-christmas', resolved.id === 'christmas');
  html.classList.toggle('lof-season-newyear', resolved.id === 'newyear');
  html.classList.toggle('lof-season-snow', !!root.__legacyHoliday.snow);
  html.classList.toggle('lof-season-reduce', reduce);

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  root.legacyHolidayBannerHtml = function (lang) {
    var s = root.__legacyHoliday;
    if (!s || s.id === 'none' || s.dismissed) return '';
    var text = bannerText(s, lang === 'en' ? 'en' : 'es');
    if (!text) return '';
    var which = lang === 'en' ? 'en' : 'es';
    var dismiss = (SEASONAL_THEME.dismiss && SEASONAL_THEME.dismiss[which]) || (which === 'en' ? 'Dismiss' : 'Cerrar');
    return '<div class="lof-season-banner lof-season-banner-' + s.id + '" role="region" aria-label="' + esc(text) + '"><span>' + esc(text) + '</span><button type="button" class="lof-season-banner-dismiss" data-seasondismiss="1" aria-label="' + esc(dismiss) + '">\u00d7</button></div>';
  };

  doc.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest && e.target.closest('[data-seasondismiss]');
    if (!btn) return;
    e.preventDefault();
    var s = root.__legacyHoliday;
    if (s) {
      s.dismissed = true;
      var key = bannerStorageKey(s);
      try { if (key) root.localStorage.setItem(key, '1'); } catch (err) {}
    }
    var bar = btn.closest && btn.closest('.lof-season-banner');
    if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
  }, true);

  var snowRaf = 0;
  var snowRunning = false;
  var snowCanvas = null;

  function stopSnow() {
    snowRunning = false;
    if (snowRaf) { root.cancelAnimationFrame(snowRaf); snowRaf = 0; }
    if (snowCanvas && snowCanvas.parentNode) snowCanvas.parentNode.removeChild(snowCanvas);
    snowCanvas = null;
  }

  function startSnow() {
    if (!root.__legacyHoliday || !root.__legacyHoliday.snow || snowCanvas) return;
    var canvas = doc.createElement('canvas');
    canvas.id = 'lof-season-snow';
    canvas.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(canvas);
    snowCanvas = canvas;
    var ctx = canvas.getContext('2d');
    if (!ctx) { stopSnow(); return; }
    var flakes = [];
    var N = 26;
    function size() {
      var dpr = Math.min(root.devicePixelRatio || 1, 2);
      var w = root.innerWidth || 360;
      var h = root.innerHeight || 640;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w: w, h: h };
    }
    function seed(w, h) {
      flakes = [];
      for (var i = 0; i < N; i++) {
        flakes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 1.1 + Math.random() * 1.5,
          s: 0.28 + Math.random() * 0.55,
          drift: 0.35 + Math.random() * 0.7,
          o: 0.45 + Math.random() * 0.4
        });
      }
    }
    var view = size();
    seed(view.w, view.h);
    root.addEventListener('resize', function () { view = size(); });
    function frame() {
      if (!snowRunning) return;
      var w = root.innerWidth || view.w;
      var h = root.innerHeight || view.h;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.s;
        f.x += Math.sin(f.y * 0.02) * f.drift * 0.18;
        if (f.y > h + 6) { f.y = -6; f.x = Math.random() * w; }
        if (f.x < -8) f.x = w + 4;
        if (f.x > w + 8) f.x = -4;
        ctx.beginPath();
        ctx.fillStyle = 'rgba(255,255,255,' + f.o + ')';
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(15,23,42,' + (f.o * 0.35) + ')';
        ctx.lineWidth = 0.6;
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      snowRaf = root.requestAnimationFrame(frame);
    }
    function setRun(yes) {
      if (yes && !snowRunning) {
        snowRunning = true;
        snowRaf = root.requestAnimationFrame(frame);
      } else if (!yes && snowRunning) {
        snowRunning = false;
        if (snowRaf) { root.cancelAnimationFrame(snowRaf); snowRaf = 0; }
      }
    }
    doc.addEventListener('visibilitychange', function () { setRun(!doc.hidden); });
    try {
      var mq = root.matchMedia('(prefers-reduced-motion: reduce)');
      var onChange = function () { if (mq.matches) stopSnow(); };
      if (mq.addEventListener) mq.addEventListener('change', onChange);
    } catch (e4) {}
    setRun(!doc.hidden);
  }

  var confettiStarted = false;
  function startConfetti() {
    var s = root.__legacyHoliday;
    if (confettiStarted || !s || !s.confetti) return;
    var key = confettiStorageKey(s);
    try {
      if (key && root.localStorage.getItem(key) === '1') { confettiStarted = true; return; }
    } catch (e5) {}
    if (doc.getElementById('lof-splash')) return;
    var header = doc.querySelector('.app-header');
    if (!header) return;
    confettiStarted = true;
    try { if (key) root.localStorage.setItem(key, '1'); } catch (e6) {}
    var banner = doc.querySelector('.lof-season-banner');
    var bottom = header.getBoundingClientRect().bottom;
    if (banner) bottom = Math.max(bottom, banner.getBoundingClientRect().bottom);
    if (bottom < 72) bottom = 120;
    var card = doc.querySelector('.prop-card');
    var cardTop = card ? card.getBoundingClientRect().top : 0;
    var ceiling = (cardTop > bottom + 24) ? Math.floor(cardTop - 10) : bottom + 96;
    var height = Math.min(Math.round(bottom + 96), ceiling, 280);
    if (height < 80) height = 120;
    var canvas = doc.createElement('canvas');
    canvas.id = 'lof-season-confetti';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.height = height + 'px';
    doc.body.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    if (!ctx) { if (canvas.parentNode) canvas.parentNode.removeChild(canvas); return; }
    var dpr = Math.min(root.devicePixelRatio || 1, 2);
    var w = root.innerWidth || 360;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = w + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var colors = ['#d4af37', '#f8e7a2', '#fff8e1', '#0c2340', '#ffffff'];
    var bits = [];
    for (var i = 0; i < 34; i++) {
      bits.push({
        x: Math.random() * w,
        y: -8 - Math.random() * 40,
        vy: 1.1 + Math.random() * 1.5,
        vx: -0.6 + Math.random() * 1.2,
        w: 4 + Math.random() * 4,
        h: 6 + Math.random() * 5,
        rot: Math.random() * Math.PI,
        vr: -0.15 + Math.random() * 0.3,
        color: colors[i % colors.length],
        circle: i % 4 === 0
      });
    }
    var t0 = root.performance && root.performance.now ? root.performance.now() : Date.now();
    var raf = 0;
    var alive = true;
    function done() {
      if (!alive) return;
      alive = false;
      if (raf) root.cancelAnimationFrame(raf);
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    }
    function tick(now) {
      if (!alive) return;
      if (doc.hidden) { raf = root.requestAnimationFrame(tick); return; }
      var elapsed = now - t0;
      ctx.clearRect(0, 0, w, height);
      var fade = elapsed > 1600 ? Math.max(0, 1 - (elapsed - 1600) / 500) : 1;
      for (var n = 0; n < bits.length; n++) {
        var b = bits[n];
        b.x += b.vx;
        b.y += b.vy;
        b.rot += b.vr;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        ctx.fillStyle = b.color;
        if (b.circle) { ctx.beginPath(); ctx.arc(0, 0, b.w * 0.45, 0, Math.PI * 2); ctx.fill(); }
        else ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
        ctx.restore();
      }
      if (elapsed > 2100) { done(); return; }
      raf = root.requestAnimationFrame(tick);
    }
    raf = root.requestAnimationFrame(tick);
    root.setTimeout(done, 2600);
  }

  function bootEffects() {
    if (root.__legacyHoliday && root.__legacyHoliday.snow) startSnow();
    if (root.__legacyHoliday && root.__legacyHoliday.confetti) {
      var tries = 0;
      var timer = root.setInterval(function () {
        tries++;
        startConfetti();
        if (confettiStarted || tries > 40) root.clearInterval(timer);
      }, 200);
    }
  }
  if (doc.body) bootEffects();
  else doc.addEventListener('DOMContentLoaded', bootEffects);
})(typeof window !== 'undefined' ? window : this);
