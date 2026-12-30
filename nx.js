/* Tawazun, new shell. It only draws and calls the app's own functions through window.TZ:
   the points, the day closing and what gets saved all stay in the original code. */
(function () {
  var T = window.TZ, A = window.TZART, d = document;
  if (!T || !A) return;
  var X3 = true; // day schedule, food advice, yesterday's misses
  var PR = T.PR, NA = { office: 'walk', strength: 'gym', cycle: 'bike', both: 'gym' };
  function L(k, w) { return '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + A.line[k] + '"/></svg>'; }
  function art(k) { return '<span class="art">' + (A.icon[k] || A.icon.plate) + '</span>'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(n) { return T.fmtNum(Math.round(n)); }
  function put(el, html) { if (el._h !== html) { el._h = html; el.innerHTML = html; } }
  function sum(l, f) { return l.reduce(function (t, x) { return t + f(x); }, 0); }
  function dow(iso) { return T.DAYS[T.parse(iso).getDay()]; }
  function dm(iso) { var x = T.parse(iso); return x.getDate() + ' ' + T.MONTHS[x.getMonth()]; }
  function act(ic, k, v, b, a) { return '<div class="act">' + art(ic) + '<div class="m"><div class="k">' + k + '</div><div class="v">' + v + '</div></div><button class="press" data-a="' + a + '">' + b + '</button></div>'; }

  /* ---------- frame ---------- */
  var nx = d.createElement('div'); nx.id = 'nx'; nx.lang = 'ar'; nx.dir = 'rtl';
  var TABS = [['home', 'today', 'النهارده'], ['akhira', 'pray', 'الآخرة'], null, ['body', 'gym', 'جسمك'], ['progress', 'prog', 'تقدّمك']];
  nx.innerHTML = '<main id="nxm"></main><nav id="nxbar" aria-label="التنقل">' + TABS.map(function (t) {
    return t ? '<button class="t" role="tab" data-a="tab:' + t[0] + '">' + L(t[1], 1.8) + '<span>' + t[2] + '</span></button>' : '<button class="nxadd press" data-a="log:" aria-label="تسجيل جديد">' + L('plus', 2.6) + '</button>';
  }).join('') + '</nav><div id="nxshade" data-a="close" hidden></div><section id="nxs" role="dialog" aria-modal="true" hidden><div class="gr"><i></i><div><h2></h2><button class="x" data-a="close" aria-label="قفل">' + L('x', 2.4) + '</button></div></div><div class="nxsb"></div></section>';
  d.body.appendChild(nx);
  var P = d.createElement('section'); P.id = 'nxp'; P.lang = 'ar'; P.dir = 'rtl'; P.hidden = true; P.setAttribute('aria-label', 'تفاصيل');
  P.innerHTML = '<div class="pbh"><button data-a="back" aria-label="رجوع">' + L('back', 2.4) + '</button><h2></h2></div><div id="nxpb"></div>'; d.body.appendChild(P);
  // dialogs that live inside the old hidden frame must still be able to open
  Array.prototype.forEach.call(d.querySelectorAll('.app .dlg-backdrop,.app #session,.app #toast'), function (e) { d.body.appendChild(e); });
  var M = nx.querySelector('#nxm'), S = nx.querySelector('#nxs'), SB = nx.querySelector('.nxsb'), SH = nx.querySelector('#nxshade'), PB = P.querySelector('#nxpb');
  var tab = 'home', pos = {}, open = false, monthOff = 0, sheet = null, page = null;

  /* ---------- prayers ---------- */
  function pst(iso, k) { // state of one prayer
    var a = T.ak(iso), dt = T.parse(iso), at = T.times(dt)[k], now = new Date();
    var s = (a.p || {})[k] || 0, q = (a.qd || {})[k];
    var lock = !T.isNew(iso) || iso > T.todayIso || (iso === T.todayIso && !s && !q && at > now);
    return { s: s, q: q, at: at, lock: lock, ended: T.prEnd(dt, k) <= now, c: q ? 'q' : s === 2 ? 'j' : s === 1 ? 'f' : '', l: q ? 'متعوّض' : s === 2 ? 'جماعة' : s === 1 ? 'فردي' : '' };
  }
  function five(iso, a, sel) {
    var n = iso === T.todayIso ? T.next() : null, dt = T.parse(iso);
    return '<div class="p5">' + PR.map(function (k) {
      var x = pst(iso, k), nxt = n && n.dt === T.today && n.k === k, due = !x.l && !x.lock;
      var ic = x.c === 'q' ? L('redo', 2.4) : x.c ? L('tick', 2.8) : x.lock && !nxt ? '' : '';
      return '<button data-a="' + a + iso + ':' + k + '"' + (sel !== undefined ? ' aria-pressed="' + (sel === k) + '"' : '') + ' aria-label="' + T.prName(k, dt) + '، ' + T.fmtTP(x.at) + '، ' + (x.l || (x.lock ? 'لسه' : 'سجّلها')) + '"><span class="n">' + T.prName(k, dt) + '</span><span class="o ' + (x.c || (due ? 'nx' : nxt ? 'nt' : '')) + '">' + ic + '</span><span class="s' + (due ? ' go' : '') + '">' + (x.l || (due ? 'سجّل' : T.fmtT(x.at))) + '</span></button>';
    }).join('') + '</div>';
  }

  /* ---------- home ---------- */
  var ROW = [['أذكار الصبح', 'sebha', 1], ['الضحى', 'sun', 2], ['وجبة', 'food', 3], ['وزن', 'scale', 3], ['مية', 'water', 4], ['السنن', 'rug', 5], ['رقبة', 'neck', 6], ['الورد', 'quran', 7], ['العلم', 'ear', 7], ['درس', 'mosque', 7], ['حفظ', 'quran', 7], ['سماع', 'ear', 7], ['الكهف', 'quran', 2], ['الصدقة', 'heart', 7], ['الصيام', 'lantern', 7], ['تقوية', 'dumb', 8], ['عجلة', 'bike', 8], ['راحة', 'walk', 8], ['خطوات', 'shoe', 8], ['قيام', 'walk', 8], ['بروتين', 'chick', 8], ['شمس', 'sun', 8], ['صحيان', 'bed', 1], ['نوم', 'bed', 1], ['Angular', 'code', 9], ['English', 'chat', 9], ['أذكار المسا', 'sebha', 10], ['المطبخ', 'lock', 11], ['قفل', 'lock', 11], ['الوتر', 'night', 12], ['الموبايل', 'phone', 13]];
  function meta(l) { for (var i = 0; i < ROW.length; i++) if (l.indexOf(ROW[i][0]) === 0) return ROW[i]; return [l, 'dumb', 8]; }
  var NAME = { 'مية': 'المية', 'رقبة': 'روتين الرقبة', 'شمس 10 دقايق': 'شمس، 10 دقايق' };
  function chips() { return Array.prototype.slice.call(d.querySelectorAll('#chips-ak>.chip4,#chips-du>.chip4')); }
  function chipOf(l) { return chips().filter(function (c) { return c.getAttribute('data-lbl') === l; })[0]; }
  function rows(iso) {
    var out = [], isT = iso === T.todayIso, now = new Date(), t = T.times(T.parse(iso)), future = iso > T.todayIso;
    if (future) return out;
    chips().forEach(function (c) {
      if (c.hidden) return;
      var l = c.getAttribute('data-lbl'), m = meta(l), n = c.querySelector('.c4-n'), on = c.classList.contains('on'), wait = c.classList.contains('notyet'), v = n ? n.textContent.replace('/', ' من ') : '';
      if (l === 'مية') v = Math.min(T.waterT(iso), T.water(iso)) + ' من ' + T.waterT(iso);
      if (l === 'رقبة' && T.neckT(iso) === 1) v = on ? '' : '3 دقايق';
      var late = 0;
      if (isT && !on) {
        if (l === 'أذكار المسا' && now < t.asr) { v = 'بعد العصر'; late = 1; }
        if (l === 'الوتر' && now < t.isha) { v = 'بعد العشاء'; late = 1; }
        if (wait) late = 1;
      }
      out.push({ l: NAME[l] || l, raw: l, ic: m[1], o: m[2] + late * 20, v: v, on: on, add: l === 'مية' && !on, a: 'chip:' + l });
    });
    if (T.isNew(iso)) {
      var fs = T.food(iso);
      if (fs.next) { var ml = fs.next, it = ml.changed ? T.adj(ml) : ml.plan; out.push({ l: T.defName(ml.n), ic: 'food', o: 3, v: fmt(T.sumK(it)) + ' سعرة', on: false, a: 'eat:' + ml.i, tap: 'meal:' + ml.i }); }
      else if (fs.meals.length) out.push({ l: 'وجبات اليوم', ic: 'food', o: 3, v: fmt(fs.eatK) + ' سعرة', on: true, a: 'log:food', tap: 'log:food' });
      if (T.parse(iso).getDay() === 5) { var w = T.weightOn(iso); out.push({ l: 'وزن الجمعة', ic: 'scale', o: 3, v: w ? w.kg + ' كجم' : '', on: !!w, a: 'log:wt', tap: 'log:wt' }); }
    }
    return out.sort(function (a, b) { return a.o - b.o; });
  }
  var AK_RE = /^(أذكار|الوتر|السنن|الضحى|الورد|العلم|درس المسجد|حفظ|الكهف|الصدقة|الصيام|سماع)/;
  function secH(name, n, col) { return '<div class="sec ' + col + '"><b>' + name + '</b>' + (n ? '<span>فاضل ' + n + '</span>' : '') + '</div>'; }
  function grouped(list) {
    var a = list.filter(function (r) { return AK_RE.test(r.raw || r.l); }), d = list.filter(function (r) { return a.indexOf(r) < 0; });
    return (a.length ? secH('الآخرة', a.length, 'ak') + '<div class="rows">' + a.map(rowH).join('') + '</div>' : '') + (d.length ? secH('الدنيا', d.length, 'du') + '<div class="rows">' + d.map(rowH).join('') + '</div>' : '');
  }
  function rowH(r) {
    return '<div class="row' + (r.on ? ' done' : '') + '"><button class="b" data-a="' + esc(r.tap || r.a) + '"' + (r.tap ? '' : ' tabindex="-1" aria-hidden="true"') + '>' + art(r.ic) + '<span class="t">' + esc(r.l) + '</span><span class="v">' + esc(r.v) + '</span></button><button class="c" data-a="' + esc(r.a) + '" aria-pressed="' + r.on + '" aria-label="' + esc((r.add ? 'زوّد كوباية مية' : r.l) + (r.on ? '، خلص' : '')) + '">' + (r.add ? '<span class="add">' + L('plus', 2.6) + '</span>' : '<span class="o ' + (r.on ? 'j' : '') + '">' + (r.on ? L('tick', 2.8) : '') + '</span>') + '</button></div>';
  }
  function laySk() { var hs = [66, 44, 58]; try { var v = (localStorage.getItem('tz-lay3') || '').split(',').map(Number).filter(function (n) { return n >= 30 && n <= 140; }); if (v.length && v.length < 5) hs = v; } catch (e) {} return hs.map(function (h) { return '<div class="spb' + (h === 66 ? ' act' : h === 44 ? ' note' : '') + '" style="height:' + h + 'px"></div>'; }).join(''); }
  function secSk() { return '<div class="sech"><i style="width:62px"></i><i style="width:67px;border-radius:99px"></i></div><div class="rows"><div class="sk"></div><div class="sk"></div><div class="sk"></div></div>'; }
  function home() {
    if (M.dataset.t !== 'home') { M.dataset.t = 'home'; M.innerHTML = '<div class="hd"></div><div class="wrap"><div id="h1"></div><div id="h2"></div><div id="h3"></div><div id="h4"></div></div>'; }
    var iso = T.sel(), isT = iso === T.todayIso, dt = T.parse(iso), t = T.times(dt), g = T.game(), yest = T.iso(T.add(T.today, -1));
    put(M.querySelector('.hd'), '<div><h1>' + (isT ? 'النهارده' : iso === yest ? 'امبارح' : dow(iso)) + '</h1><button class="dp" data-a="days" aria-label="اختار يوم تاني">' + dow(iso) + ' ' + dm(iso) + L('down', 2.6) + '</button></div><button class="pts press" data-a="me" aria-label="نقطك وحسابك، ' + g.total + ' نقطة">' + L('star', 1.9) + fmt(g.total) + '</button>');
    var c;
    if (isT) {
      var n = T.next(), m = Math.max(0, Math.ceil((n.at - new Date()) / 6e4)), h = Math.floor(m / 60);
      c = '<div class="pc">' + A.scene[n.k] + '<div class="in"><div class="k">الصلاة الجاية</div><div class="n">' + T.prName(n.k, n.dt) + '</div><div class="l">بعد ' + (h ? h + ' س ' : '') + (m % 60 || !h ? m % 60 + ' د' : '') + '</div></div><span class="at" style="color:' + A.pill[n.k] + '">' + A.sun[n.k] + (n.dt !== T.today ? 'بكره ' : 'الساعة ') + T.fmtT(n.at) + '</span></div>';
    } else {
      var dn = PR.filter(function (k) { return pst(iso, k).c; }).length, jn = PR.filter(function (k) { return pst(iso, k).s === 2; }).length;
      c = '<div class="pc">' + A.scene.dhuhr + '<div class="in">' + (T.isNew(iso) ? '<div class="k">صلوات اليوم ده</div><div class="n">' + dn + ' من 5</div><div class="l">' + jn + ' جماعة</div>' : '<div class="k">قبل تسجيل الصلوات</div><div class="n">' + T.points(iso) + '</div><div class="l">نقطة</div>') + '</div><button class="at press" data-a="day:' + T.todayIso + '" style="color:' + A.pill.dhuhr + '">ارجع للنهارده</button></div>';
    }
    put(M.querySelector('#h1'), c);
    put(M.querySelector('#h2'), T.isNew(iso) ? five(iso, 'pray:') : '');
    if (!T.ready()) { put(M.querySelector('#h3'), laySk()); put(M.querySelector('#h4'), secSk()); return; } // data not here yet: skeleton with the real sizes
    var na = isT ? T.now() : null, h3 = '', open5 = isT ? PR.filter(function (k) { var x = pst(iso, k); return !x.lock && !x.c; }) : [], neck = !open5.length && na && /الرقبة/.test(na.t);
    if (open5.length) h3 = act('mosque', 'عليك دلوقتي', 'سجّل ' + (open5.length > 3 ? open5.length + ' صلوات' : open5.map(function (k) { return T.prName(k, dt); }).join(' و')), 'سجّل', 'popen');
    else if (na) h3 = neck ? act('neckW', 'عليك دلوقتي', T.neckT(iso) > 1 ? na.t.replace('، مرة', '،').replace('روتين ', '') : 'روتين الرقبة، 3 دقايق', 'ابدأ', 'neck') : act('waterW', 'عليك دلوقتي', 'كوباية مية، ' + (T.water(iso) + 1) + ' من ' + T.waterT(iso), 'شربتها', 'chip:مية');
    if (isT && T.missedYest()) h3 += '<button class="note" data-a="day:' + yest + '">امبارح لسه ما اتسجلش' + L('next', 2.4) + '</button>';
    if (X3) {
      var my = isT && !T.missedYest() ? T.missY() : null;
      if (my) { var nm = (my.seen ? my.ak.filter(function (m) { return m.warn; }) : my.ak.concat(my.du)).map(function (m) { return m.name; }); h3 += '<button class="nxl press" data-a="ymiss"><span class="tm w">' + nm.length + '</span><span class="m"><small>فاتك امبارح</small><b>' + esc(nm.join('، ')) + '</b></span>' + L('next', 2.4) + '</button>'; }
      if (T.isNew(iso)) { var dr = T.dayRows(iso), nxI = isT ? dr.items.filter(function (x) { return x.at && x.at > new Date() && !x.gone && !/^(من غير|صلاة|الفجر|الظهر|العصر|المغرب|العشاء|الجمعة)/.test(x.t); })[0] : null; h3 += '<button class="nxl press" data-a="plan">' + (nxI ? '<span class="tm">' + T.fmtT(nxI.at) + '</span><span class="m"><small>الجاي</small><b>' + esc(nxI.t) + '</b></span>' : '<span class="tm">' + L('clock', 2) + '</span><span class="m"><b>' + (isT ? 'يومك كله' : 'جدول اليوم ده') + '</b></span>') + L('next', 2.4) + '</button>'; }
    }
    put(M.querySelector('#h3'), h3);
    if (isT && T.synced && T.synced()) { try { requestAnimationFrame(function () { var hs = Array.prototype.map.call(M.querySelector('#h3').children, function (c) { return Math.round(c.getBoundingClientRect().height); }).filter(function (n) { return n > 20; }); if (hs.length) localStorage.setItem('tz-lay3', hs.join(',')); }); } catch (e) {} }
    if (!T.ready()) { put(M.querySelector('#h4'), secSk()); return; }
    var R = rows(iso), todo = R.filter(function (r) { return !r.on && !(neck && r.raw === 'رقبة'); }), done = R.filter(function (r) { return r.on; });
    var allDone = !todo.length && !na && T.isNew(iso) && PR.every(function (k) { return pst(iso, k).c; });
    put(M.querySelector('#h4'), grouped(todo) + (allDone ? '<div class="note">' + (T.base(iso).left ? 'خلصت كل اللي عليك.' : 'اليوم اتقفل، ربنا يتقبّل.') + '</div>' : '') + (done.length ? '<button class="fold" data-a="fold" aria-expanded="' + open + '">خلصت ' + done.length + L('down', 2.6) + '</button>' + (open ? '<div class="rows" style="margin-top:0">' + done.map(rowH).join('') + '</div>' : '') : ''));
  }

  /* ---------- الآخرة ---------- */
  function hero(title, k, big, wide, u, s, a) { return '<div class="nxhero">' + a + '<h1>' + title + '</h1>' + (k ? '<div class="k">' + k + '</div>' : '') + '<div class="big"><b' + (wide ? ' class="w"' : '') + '>' + big + '</b><span>' + u + '</span></div><div class="s">' + s + '</div></div>'; }
  function ring(iso, dn) {
    var s = 2 * Math.PI / 5, o = { g: '', r: '', q: '', e: '' }, tdy = iso === T.todayIso, old = !T.isNew(iso), fut = iso > T.todayIso, words = 0;
    function at(a) { return (17 + 14 * Math.sin(a)).toFixed(1) + ' ' + (17 - 14 * Math.cos(a)).toFixed(1); }
    PR.forEach(function (k, i) {
      var x = old || fut ? { c: '', ended: false } : pst(iso, k), z = x.c === 'q' ? 'q' : x.c ? 'g' : x.ended ? 'r' : 'e';
      if (x.c) words++;
      o[z] += 'M' + at(i * s + .16) + 'A14 14 0 0 1 ' + at((i + 1) * s - .16);
    });
    return '<button data-a="prayers:' + iso + '"' + (old || fut ? ' disabled' : '') + ' aria-label="' + dm(iso) + '، ' + words + ' من 5"><svg viewBox="0 0 34 34" fill="none" aria-hidden="true">' + (tdy ? '<circle cx="17" cy="17" r="10.5" fill="#17808C"/>' : '') + [['g', '#238C3F', 2.6], ['r', '#D93A2E', 2.6], ['q', '#17808C', 2.6], ['e', '#CBD5D7', 1.8]].map(function (z) { return o[z[0]] ? '<path d="' + o[z[0]] + '" stroke="' + z[1] + '" stroke-width="' + z[2] + '"/>' : ''; }).join('') + '</svg><span' + (tdy ? ' style="color:#fff;font-weight:700"' : '') + '>' + dn + '</span></button>';
  }
  function tile(a, ic, k, v, s, x) { return '<button class="tile" data-a="' + a + '">' + art(ic) + '<span class="k">' + k + '</span><span class="v">' + v + '</span>' + (x || '') + '<span class="s">' + s + '</span></button>'; }
  function akhira() {
    var ws = T.weekStart(T.today), tot = 0, on = 0, jm = 0, now = new Date();
    for (var i = 0; i < 7; i++) { var dt = T.add(ws, i), iso = T.iso(dt); if (iso > T.todayIso || !T.isNew(iso)) continue; PR.forEach(function (k) { if (iso < T.todayIso || T.times(dt)[k] < now) { var s = pst(iso, k).s; tot++; if (s) on++; if (s === 2) jm++; } }); }
    var first = new Date(T.today.getFullYear(), T.today.getMonth() + monthOff, 1), days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), c = '', hasQ = false;
    ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'].forEach(function (x) { c += '<span class="w">' + x + '</span>'; });
    for (i = 0; i < (first.getDay() + 1) % 7; i++) c += '<span></span>';
    for (i = 1; i <= days; i++) { var di = T.iso(new Date(first.getFullYear(), first.getMonth(), i)); if (T.ak(di).qd) hasQ = true; c += ring(di, i); }
    var a = T.ak(T.todayIso), q = a.q || 0, pg = (T.quranPage(T.today) + q - 1) % 604 + 1;
    var hp = T.hifzPage(T.today), il = T.isIlm(T.today) ? T.ilm(T.today) : null, ql = T.qada(), left = ql.filter(function (m) { return !m.by; }).length, madeUp = ql.length - left;
    var canPrev = T.iso(first) > '2026-10-30';
    return hero('الآخرة', '', on, 0, 'من ' + tot, 'الأسبوع ده، ' + jm + ' جماعة', A.head.akhira) + '<div class="sh"><div class="cd" style="padding:6px 10px 10px"><div class="calh"><h2>' + T.MONTHS[first.getMonth()] + '</h2><button data-a="mon:-1"' + (canPrev ? '' : ' disabled') + ' aria-label="الشهر اللي قبله">' + L('back', 2.4) + '</button><button data-a="mon:1"' + (monthOff < 0 ? '' : ' disabled') + ' aria-label="الشهر اللي بعده">' + L('next', 2.4) + '</button><span class="lg"><span style="color:#238C3F">صليت</span>' + (hasQ ? '<span style="color:#17808C">متعوّض</span>' : '') + '<span style="color:#D93A2E">فاتت</span></span></div><div class="cal">' + c + '</div></div>'
      + '<button class="qd press" data-a="page:qada">' + art('rug') + '<span class="m"><b>تعويض الصلوات</b><small>' + (left ? 'لسه ' + left + '، وعوّضت ' + madeUp : madeUp ? 'عوّضت كل اللي فاتك' : 'مفيش صلاة عليك') + '</small></span>' + L('next', 2.4) + '</button>'
      + act('quranW', q ? 'قريت النهارده ' + (q === 1 ? 'صفحة' : q === 2 ? 'صفحتين' : q + ' صفحات') : 'وردك النهارده', 'صفحة ' + pg + '، سورة ' + T.surah(pg).name, 'قريتها', 'quran')
      + '<div class="g2">' + tile('page:quran', 'quran', 'الحفظ', T.surah(hp).name, 'صفحة ' + hp)
      + tile('page:ilm', 'ear', 'علم النهارده', il ? esc(il.tr.name) : 'مفيش', il ? (a.ilm ? 'خلصته' : esc(il.tr.mode.split('،')[0].replace('سماع في المواصلات', 'في الطريق'))) : 'اليوم ده راحة') + '</div></div>';
  }

  /* ---------- جسمك ---------- */
  function wText(p) { return p.workout === 'cycle' ? 'عجلة، ' + p.g.bike + ' دقيقة' : p.workout === 'both' ? 'تقوية وعجلة' : 'تقوية، 10 دقايق'; }
  function nextTrain() { for (var i = 0; i < 15; i++) { var dt = T.add(T.today, i), p = T.plan(dt); if (p.workout !== 'office' && !(i === 0 && T.rec(T.todayIso)['c-train'])) return { i: i, dt: dt, p: p }; } return null; }
  function hm(m) { return Math.floor(m / 60) + ':' + ('0' + Math.round(m % 60)).slice(-2); }
  function body() {
    var n = nextTrain(), ws = T.weekStart(T.today), w = '', i;
    for (i = 0; i < 7; i++) { var dt = T.add(ws, i), iso = T.iso(dt), p = T.plan(dt), ok = T.rec(iso)['c-train'], rest = p.workout === 'office'; w += '<span class="' + (iso === T.todayIso ? 'to' : ok ? 'on' : '') + '" aria-label="' + dow(iso) + '، ' + (rest ? 'راحة ومشي' : wText(p)) + (ok ? '، خلصت' : '') + '">' + ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'][i] + '<span class="d">' + L(ok ? 'tick' : NA[p.workout] || 'walk', ok ? 2.8 : 2) + '</span></span>'; }
    var fs = T.food(T.todayIso), left = fs.T - fs.eatK, ns = (T.nights() || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 7).reverse();
    var av = ns.length ? sum(ns, T.nightTotal) / ns.length : 0, mo = T.todayIso.slice(0, 7), rd = (T.rides() || []).filter(function (r) { return r.date.slice(0, 7) === mo; }), km = Math.round(sum(rd, function (r) { return r.km; }) * 10) / 10;
    var bars = ns.length ? '<span class="bars">' + ns.map(function (x) { var m = T.nightTotal(x) / 60; return '<i class="' + (m >= 7 ? 'g' : '') + '" style="height:' + Math.max(4, Math.min(26, Math.round((m - 5) * 9))) + 'px"></i>'; }).join('') + '</span>' : '';
    var nt = T.neckT(T.todayIso);
    return hero('جسمك', 'التمرينة الجاية', n ? n.i === 0 ? 'النهارده' : n.i === 1 ? 'بكره' : dow(T.iso(n.dt)) : 'راحة', 1, '', n ? wText(n.p) : '', A.head.body) + '<div class="sh"><button class="cd wk" data-a="page:plan">' + w + '</button>'
      + '<div class="cd fd mt">' + art('food') + '<div class="m"><b>' + fmt(Math.abs(left)) + '</b> <small>' + (left >= 0 ? 'سعرة فاضلة' : 'سعرة زيادة') + '</small><div class="pb"><i style="width:' + Math.min(100, Math.max(0, fs.eatK / fs.T * 100)) + '%"></i></div></div><button class="bt press" data-a="log:food">سجّل أكل</button></div>'
      + '<div class="g2">' + tile('page:train', 'dumb', 'التمرين', n && n.i === 0 ? 'ابدأ النهارده' : 'تمرينة التقوية', 'بالرسم والعدّ') + tile('page:sleep', 'bed', 'متوسط نومك', ns.length ? hm(av) : 'مفيش', ns.length ? 'آخر ' + ns.length + ' ليالي' : 'سجّل أول ليلة', bars) + tile('page:cycle', 'bike', 'العجلة', km ? km + ' كم' : 'مفيش', rd.length ? (rd.length === 1 ? 'مرة واحدة' : rd.length === 2 ? 'مرتين' : rd.length + ' مرات') + ' الشهر ده' : 'الشهر ده') + tile('page:neck', 'neck', 'روتين الرقبة', Math.min(nt, T.neck(T.todayIso)) + ' من ' + nt, '3 دقايق') + tile('page:food', 'chick', 'البروتين', fmt(fs.eatP) + ' جم', 'من ' + T.PROT + ' جم') + tile('page:move', 'shoe', 'المشي والحركة', T.steps(T.todayIso) ? fmt(T.steps(T.todayIso)) : '0 خطوة', 'هدفك ' + fmt(T.stepT(T.todayIso)) + ' خطوة') + '</div></div>';
  }

  /* ---------- تقدّمك ---------- */
  function closed(iso) { return T.hasAny(iso) && (!T.base(iso, 0, 0).left || T.isGood(iso)); }
  function progress() {
    var wk = T.repWeeks().slice(0, 8), n = wk.map(function (e) { var c = 0; for (var i = 0; i < 7; i++) if (closed(T.iso(T.add(T.parse(e), -i)))) c++; return c; }), last = n[0] || 0, r = n.slice().reverse(), mx = Math.max(4, Math.max.apply(null, r.concat(0)));
    var bars = r.map(function (v, i) { return '<div class="' + (i === r.length - 1 ? 'l' : '') + '"><span>' + v + '</span><i style="height:' + v / mx * 46 + 'px"></i></div>'; }).join('');
    var W = T.weights(), lw = W[W.length - 1], fr = T.today; while (fr.getDay() !== 5) fr = T.add(fr, 1);
    var tw = T.weightOn(T.todayIso), isF = T.today.getDay() === 5, rec = (T.inbody() || [])[0];
    function ib(l, v, u, g) { return '<div><div class="n">' + l + '</div><b>' + (typeof v === 'number' ? v : '–') + '</b>' + u + '<div class="g">الهدف ' + g + '</div></div>'; }
    return hero('تقدّمك', 'أيام قفلتها الأسبوع اللي فات', wk.length ? last : 0, 0, 'من 7', '', A.head.progress) + '<div class="sh">' + (r.length ? '<div class="cd"><h2 style="margin-bottom:8px">أيام قفلتها كل أسبوع</h2><div class="col">' + bars + '</div><div class="sb"><span>' + (r.length > 1 ? 'من ' + r.length + (r.length > 10 ? ' أسبوع' : ' أسابيع') : '') + '</span><span>آخر أسبوع</span></div><p class="hint">اليوم بيتقفل لما تخلّص أساسياته: الخمس صلوات جماعة، وأذكار الصبح والمسا، والوتر، والرقبة، ووجبة مظبوطة، والمية.</p></div>' : '')
      + act('scaleW', lw ? 'آخر وزن ' + lw.kg + ' كجم' : 'وزن الجمعة', tw ? 'اتسجل النهارده' : isF ? 'النهارده يوم الوزن' : 'الجاي الجمعة ' + dm(T.iso(fr)), tw ? 'عدّل' : 'سجّل', 'log:wt')
      + (rec ? '<button class="cd mt" data-a="page:inbody" style="display:block;width:100%;padding:12px 8px"><div style="display:flex;justify-content:space-between;align-items:baseline;padding:0 8px 8px"><h2>آخر InBody</h2><span style="font-size:13px;color:var(--mu)">' + dm(rec.date) + '</span></div><div class="nib">' + ib('العضل', rec.smm, 'كجم', 30) + ib('الدهون', rec.pbf, 'في المية', 28) + ib('دهون البطن', rec.visceral, 'درجة', 7) + '</div></button>' : '')
      + '<div class="g2"><button class="tile b" data-a="page:reports">' + art('report') + 'تقارير الأسابيع</button><button class="tile b" data-a="page:plan">' + art('cal') + 'جدول الأسبوع</button></div></div>';
  }

  /* ---------- sheets ---------- */
  var CATS = [['pr', 'mosque', 'صلاة'], ['food', 'food', 'أكل'], ['water', 'water', 'مية'], ['neck', 'neck', 'رقبة'], ['train', 'dumb', 'تمرين'], ['wt', 'scale', 'وزن'], ['bed', 'bed', 'نوم'], ['dh', 'sebha', 'ذكر']];
  function btns(l, cls) { return '<div class="bs ' + (cls || '') + '">' + l.map(function (b) { return '<button class="press' + (b[2] ? ' p' : '') + '" data-a="' + b[1] + '">' + b[0] + '</button>'; }).join('') + '</div>'; }
  function duePr(iso) { var r = null; PR.forEach(function (k) { var x = pst(iso, k); if (!x.lock && !x.c) r = k; }); if (!r) PR.forEach(function (k) { if (!pst(iso, k).lock) r = k; }); return r; }
  function prPanel(iso, k) {
    var x = k && pst(iso, k), dt = T.parse(iso);
    if (!k) return '<div class="pn">' + five(iso, 'psel:', '') + '<div class="k">لسه مفيش صلاة دخل وقتها.</div></div>';
    var b = [['جماعة', 'pset:j', x.c === 'j'], ['فردي', 'pset:f', x.c === 'f']];
    if (x.ended && (!x.s || x.q)) b.push(['متعوّض', 'pset:q', x.c === 'q']);
    return '<div class="pn">' + five(iso, 'psel:', k) + '<div class="k">' + T.fmtTP(x.at) + '</div><div class="v">' + T.prName(k, dt) + '</div>' + btns(b) + (x.c ? '<button class="link" data-a="pset:">امسح التسجيل</button>' : '') + '</div>';
  }
  function cup(on) { return '<svg viewBox="0 0 44 56" fill="none" stroke-linecap="round" aria-hidden="true"><path d="M5 5h34l-4 44a4 4 0 0 1-4 3.5H13A4 4 0 0 1 9 49z" fill="#fff"/>' + (on ? '<path d="M7.5 20q5 4 10 1t10 0 9 .5L33 49a4 4 0 0 1-4 3.5H15A4 4 0 0 1 11 49z" fill="#4DB0BC"/><path d="M12.5 28l1.500 14" stroke="#fff" stroke-width="2.6" opacity=".7"/>' : '') + '<path d="M5 5h34l-4 44a4 4 0 0 1-4 3.5H13A4 4 0 0 1 9 49z" stroke="' + (on ? '#17808C' : '#8FA3A8') + '" stroke-width="2.500" stroke-linejoin="round"/></svg>'; }
  function panel(c) {
    var iso = sheet.iso, isT = iso === T.todayIso, day = isT ? 'النهارده' : 'يوم ' + dow(iso) + ' ' + dm(iso), i;
    if (c === 'pr') return prPanel(iso, sheet.k || (sheet.k = duePr(iso)));
    if (c === 'water') { var w = T.water(iso), W = T.waterT(iso), h = ''; for (i = 1; i <= W; i++) h += '<button data-a="cup:' + i + '" aria-label="' + i + ' كوبايات" aria-pressed="' + (i <= w) + '">' + cup(i <= w) + '</button>'; return '<div class="pn"><div class="k">مية ' + day + '</div><div class="v">' + Math.min(w, W) + ' من ' + W + '</div><div class="cups' + (W > 5 ? ' sm' : '') + '">' + h + '</div>' + btns([['تمام', 'close', 1]]) + '</div>'; }
    if (c === 'neck') { var n = T.neck(iso), N = T.neckT(iso); return '<div class="pn"><div class="k">روتين الرقبة، 3 دقايق</div><div class="v">' + Math.min(n, N) + ' من ' + N + '</div>' + btns((isT ? [['ابدأ الروتين', 'neck', n < N]] : []).concat([n < N ? ['عملته خلاص', 'neckadd', !isT] : ['تمام', 'close', 1]])) + (n ? '<button class="link" data-a="neckdel">شيل مرة</button>' : '') + '</div>'; }
    if (c === 'train') { var p = T.plan(T.parse(iso)), ok = T.rec(iso)['c-train'], rest = p.workout === 'office', st = p.workout === 'strength' || p.workout === 'both', nt = nextTrain(); return '<div class="pn"><div class="k">' + (rest ? day + ' راحة من التمرين' : (ok ? 'خلصت تمرينة ' : 'تمرينة ') + day) + '</div><div class="v" style="font-size:26px">' + (rest ? (nt ? 'الجاية ' + dow(T.iso(nt.dt)) : 'راحة') : wText(p)) + '</div>' + btns((st && !ok && isT ? [['ابدأ التمرينة', 'train', 1]] : []).concat(rest ? [['سجّل الخطوات', 'steps', 1], ['تمرينة التقوية', 'page:train']] : [[ok ? 'شيل العلامة' : 'عملتها خلاص', 'traintick', (!st || !isT) && !ok]])) + (rest ? '' : '<button class="link" data-a="steps">سجّل الخطوات</button>') + '</div>'; }
    if (c === 'wt') { var cw = T.weightOn(iso), l = T.weights(), lw = l[l.length - 1]; return '<div class="pn"><div class="k">' + (lw ? 'آخر مرة ' + lw.kg + ' كجم، ' + dow(lw.date) + ' ' + dm(lw.date) : 'وزنك النهارده') + '</div><div class="fl"><input class="kg" id="nxkg" inputmode="decimal" autocomplete="off" dir="ltr" placeholder="0.0" aria-label="وزنك بالكيلو" value="' + (cw ? cw.kg : '') + '"><span>كجم</span></div>' + btns([['سجّل الوزن', 'wtsave', 1]]) + '</div>'; }
    if (c === 'bed') { var b = d.getElementById('slm-bed'), k = d.getElementById('slm-wake'); return '<div class="pn"><div class="k">' + (isT ? 'نوم ليلة امبارح' : 'النوم اللي صحيت منه ' + day) + '</div><div class="fl"><label>نمت الساعة<input type="time" id="nxbed" value="' + b.value + '"></label><label>صحيت الساعة<input type="time" id="nxwake" value="' + k.value + '"></label></div><div class="er" role="alert"></div>' + btns([['سجّل النوم', 'bedsave', 1]]) + '<button class="link" data-a="page:sleep">تفاصيل النوم</button></div>'; }
    if (c === 'dh') { var a = T.ak(iso), ad = a.adh || {}; return '<div class="pn"><div class="ls">' + [['أذكار الصبح', 'sebha', !!ad.m, 'ak:m', ''], ['أذكار المسا', 'sebha', !!ad.e, 'ak:e', ''], ['الوتر', 'night', !!a.witr, 'ak:witr', ''], ['ورد القرآن', 'quran', (a.q || 0) >= 1, 'quran', a.q ? a.q + (a.q > 2 && a.q < 11 ? ' صفحات' : ' صفحة') : 'صفحة ' + T.quranPage(T.parse(iso))]].map(function (r) { return rowH({ l: r[0], ic: r[1], on: r[2], a: r[3], v: r[4] }).replace('class="row done"', 'class="row"'); }).join('') + '</div></div>'; }
    if (c === 'food') { var fs = T.food(iso); return '<div class="pn"><div class="k">فاضل من هدفك</div><div class="v">' + fmt(Math.max(0, fs.T - fs.eatK)) + ' <small>سعرة</small></div>' + advice(fs) + '<div class="ls" style="margin-top:8px">' + fs.meals.map(function (m) { var it = m.log ? m.log.it : m.changed ? T.adj(m) : m.plan; return rowH({ l: T.defName(m.n), ic: 'food', on: !!m.log, a: (m.log ? 'meal:' : 'eat:') + m.i, tap: 'meal:' + m.i, v: m.log && m.log.h === 's' ? 'اتفوّتت' : fmt(T.sumK(it)) + ' سعرة' }); }).join('') + fs.x.map(function (e, j) { return '<div class="row done"><button class="b" data-a="xmeal:' + j + '">' + art('plate') + '<span class="t">' + esc(T.listText(e.it)) + '</span><span class="v" style="padding-inline-end:16px">' + fmt(T.sumK(e.it)) + ' سعرة</span></button></div>'; }).join('') + '</div>' + btns([['أكلة مختلفة', 'xmeal:', 1]]) + '</div>'; }
    return '';
  }
  function fi(e) {
    if (!e.f) return 'plate'; var f = e.f.replace(/^w_/, ''), c = (T.FOODS[e.f] || {}).c;
    var M_ = { breast: 'chick', thigh: 'chick', chick: 'chick', liver: 'chick', tilapia: 'fish', tuna: 'fish', egg: 'egg', milk: 'milk', yog: 'milk', greek: 'milk', qar: 'milk', wcheese: 'milk', foul: 'bean', cowpea: 'bean', chickpea: 'bean', beans: 'bean', peas: 'bean', lentil: 'bean', rice: 'rice', brice: 'rice', brownrice: 'rice', pasta: 'rice', oats: 'rice', baladi: 'bread', shami: 'bread', fino: 'bread', toast: 'bread', peanut: 'nuts', oil: 'oil', tea: 'coffee', coffee: 'coffee' };
    return M_[f] || (c === 'f' ? 'fruit' : c === 'v' ? 'salad' : 'plate');
  }
  function amount(e) { // "كوب، 158 جم"
    var f = T.FOODS[e.f], q = e.q; if (!f) return '';
    if (f.g) return fmt(q * f.g) + ' جم';
    function wd(s) { var p = s.split(' '); return p[0] === 'نص' ? p[0] + ' ' + p[1] : p[0]; }
    var u = wd(f.one), t = q === 1 ? u : q === 0.5 ? 'نص ' + u : q === 1.5 ? u + ' ونص' : q === 2 ? wd(f.two) : q + ' ' + (q > 2 && q < 11 && q % 1 === 0 ? wd(f.many) : u), g = /(\d+(?:\.\d+)?) (جم|مل)/.exec(f.one);
    return t + (g ? '، ' + fmt(+g[1] * q) + ' ' + g[2] : '');
  }
  function mealSheet(i) {
    var fs = T.food(sheet.iso), m = fs.meals.filter(function (x) { return x.i === i; })[0]; if (!m) return '';
    var it = m.log ? m.log.it : m.changed ? T.adj(m) : m.plan, ks = []; it.forEach(function (e) { var k = fi(e); if (ks.indexOf(k) < 0 && k !== 'oil') ks.push(k); });
    var top = ks.indexOf('chick') >= 0 && ks.indexOf('rice') >= 0 ? '<div class="tb">' + A.plate.replace('<svg ', '<svg preserveAspectRatio="xMidYMax slice" ') + '</div>' : '<div class="tb g"><div class="its n' + Math.min(4, ks.length) + '">' + ks.slice(0, 4).map(art).join('') + '</div></div>';
    return (it.length ? top : '') + '<div class="nu"><span><b>' + fmt(T.sumK(it)) + '</b> سعرة</span><span><b>' + fmt(T.sumP(it)) + '</b> جم بروتين</span></div><div>' + (it.length ? it.map(function (e) { var f = T.FOODS[e.f]; return '<div class="ing">' + art(fi(e)) + '<span class="t">' + esc(f ? (f.g ? f.name : f.L) : e.n) + '</span><span class="q">' + (f ? amount(e) : fmt(e.k) + ' سعرة') + '</span></div>'; }).join('') : '<div class="ing">فوّت الوجبة دي.</div>') + '</div>' + (m.changed && !m.log ? '<p class="hint">الكمية اتعدّلت على حسب اللي كلته قبلها.</p>' : '') + btns(m.log ? [['تمام', 'close', 1], ['عدّلها', 'medit:' + i]] : [['كلته', 'eat:' + i, 1], ['أكلت غيره', 'medit:' + i]], 'w') + (m.log ? '<button class="link" data-a="mclear:' + i + '">امسح التسجيل</button>' : '');
  }
  /* the whole day, hour by hour */
  function planSheet() {
    var iso = sheet.iso, isT = iso === T.todayIso, r = T.dayRows(iso), h = '';
    if (isT && T.lateCan()) h += '<div class="ltw"><button class="lt press" data-a="late" aria-pressed="' + T.lateOn() + '">' + L('clock', 2) + (T.lateOn() ? 'ارجع للجدول العادي' : 'صحيت متأخر؟ ظبّط اليوم') + '</button></div>';
    return h + '<ol class="tl">' + r.items.map(function (it, i) {
      var now = isT && i === r.now, past = isT && i < r.now, x = T.rowOf(it, iso), op = sheet.o === i, s = String(it.s || '').replace(/<[^>]*>/g, '').replace(/من تاب التطوير/g, 'من صفحة التعلّم');
      return '<li class="' + (now ? 'now' : past ? 'past' : '') + '"><span class="tm">' + (it.at ? T.fmtT(it.at) : '') + '</span><i></i><button class="m' + (op ? ' op' : '') + '" data-a="more:' + i + '"><b>' + esc(it.t) + '</b>' + (s ? '<small>' + esc(s) + '</small>' : '') + '</button>' + (x ? '<button class="ck" data-a="prow:' + i + '" aria-pressed="' + x.on + '" aria-label="' + esc(it.t) + '"><span class="o ' + (x.on ? 'j' : '') + '">' + (x.on ? L('tick', 2.8) : '') + '</span></button>' : '') + '</li>';
    }).join('') + '</ol>';
  }
  function missSheet() {
    var y = sheet.y;
    function g(t, l) { return l.length ? '<h3 class="gt">' + t + '</h3><div class="ls">' + l.map(function (m) { return '<div class="ms' + (m.warn ? ' f' : '') + '"><b>' + esc(m.name) + '</b><span>' + m.tag + '</span></div>'; }).join('') + '</div>' : ''; }
    var fard = y.ak.some(function (m) { return m.warn; });
    return g('الآخرة', y.ak) + g('الدنيا', y.du) + '<p class="hint">لو عملت حاجة منهم ونسيت تسجّلها، سجّلها دلوقتي.</p>' + btns([['سجّل ليوم امبارح', 'day:' + y.iso, 1]].concat(fard ? [['عوّض الصلاة', 'page:qada']] : []), 'w');
  }
  // the app's own food advice, as short lines
  function advice(fs) {
    var m = /^(عشان تفضل في هدفك|قلّل اللي فاضل): (.*?)\. (.*)$/.exec(fs.body || ''); if (!X3 || !m) return '';
    var end = (/على ([\d,]+ سعرة)/.exec(m[3]) || [])[1];
    var ex = (/كلت ([\d,]+) سعرة زيادة/.exec(fs.head) || [])[1], on = !!sheet.ad;
    return '<div class="adv"><button class="h" data-a="advt" aria-expanded="' + on + '">' + art('scale') + '<b class="m">' + (ex ? 'زدت ' + ex + ' سعرة، فخفّفنا باقي اليوم' : 'ظبّطنا باقي اليوم على هدفك') + '</b>' + L('down', 2.4) + '</button>' + (on ? '<ul>' + m[2].split('، و').map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' + (end ? '<small>كده يومك يقفل على ' + end + '، وهدفك ' + fmt(fs.T) + '.</small>' : '') : '') + '</div>';
  }
  function firstDay() { var f = '2026-10-30'; try { var x = window.__tz.first(); if (x < f) f = x; } catch (e) {} return f; }
  function daysSheet() { // a whole month at a time, back to the first recorded day
    var m = sheet.m, y = m.getFullYear(), n = m.getMonth(), len = new Date(y, n + 1, 0).getDate(), min = firstDay(), out = '', i;
    ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'].forEach(function (x) { out += '<span class="w">' + x + '</span>'; });
    for (i = 0; i < (m.getDay() + 1) % 7; i++) out += '<span></span>';
    for (i = 1; i <= len; i++) { var iso = T.iso(new Date(y, n, i)), off = iso > T.todayIso || iso < min, ok = !off && closed(iso); out += '<button data-a="day:' + iso + '" class="' + (ok ? 'ok' : '') + (iso === T.todayIso ? ' td' : '') + '" aria-pressed="' + (iso === T.sel()) + '"' + (off ? ' disabled' : '') + ' aria-label="' + dow(iso) + ' ' + dm(iso) + (ok ? '، اتقفل' : '') + '"><b>' + i + '</b></button>'; }
    return '<div class="calh"><h2>' + T.MONTHS[n] + ' ' + y + '</h2><span class="ar"><button data-a="dmon:-1"' + (T.iso(m) > min ? '' : ' disabled') + ' aria-label="الشهر اللي قبله">' + L('back', 2.4) + '</button><button data-a="dmon:1"' + (T.iso(new Date(y, n + 1, 1)) <= T.todayIso ? '' : ' disabled') + ' aria-label="الشهر اللي بعده">' + L('next', 2.4) + '</button></span></div><div class="days">' + out + '</div><p class="hint">الدايرة الخضرا يوم اتقفل. اختار أي يوم من ' + dm(min) + ' وسجّل اللي فاتك فيه.</p>';
  }
  function drawSheet() {
    if (!sheet) return;
    var t = 'سجّل', b = '';
    if (sheet.t === 'log' && sheet.iso !== T.todayIso) t = 'سجّل ليوم ' + dow(sheet.iso) + ' ' + T.parse(sheet.iso).getDate();
    if (sheet.t === 'log') b = '<div class="cats">' + CATS.map(function (c) { return '<button data-a="cat:' + c[0] + '" aria-pressed="' + (c[0] === sheet.c) + '">' + art(c[1]) + c[2] + '</button>'; }).join('') + '</div>' + panel(sheet.c);
    else if (sheet.t === 'prayers') { t = sheet.iso === T.todayIso ? 'صلوات النهارده' : 'صلوات ' + dow(sheet.iso) + ' ' + dm(sheet.iso); b = prPanel(sheet.iso, sheet.k || (sheet.k = duePr(sheet.iso))); }
    else if (sheet.t === 'meal') { var m = T.food(sheet.iso).meals.filter(function (x) { return x.i === sheet.i; })[0]; t = m ? T.defName(m.n) : ''; b = mealSheet(sheet.i); }
    else if (sheet.t === 'plan') { t = sheet.iso === T.todayIso ? 'يومك كله' : 'جدول ' + dow(sheet.iso) + ' ' + dm(sheet.iso); b = planSheet(); }
    else if (sheet.t === 'miss') { t = 'فاتك امبارح'; b = missSheet(); }
    else if (sheet.t === 'days') { t = 'اختار اليوم'; b = daysSheet(); }
    var f = d.activeElement; if (f && SB.contains(f) && f.tagName === 'INPUT') return; // do not rebuild under the keyboard
    S.querySelector('h2').textContent = t; S.setAttribute('aria-label', t); put(SB, b);
  }

  /* ---------- layers: the phone's back gesture closes what is on top ---------- */
  var stack = [];
  function hist(n) { try { history.pushState({ nx: n }, ''); } catch (e) {} }
  function hideSheet() { sheet = null; nx.classList.remove('sheet'); S.style.transform = ''; setTimeout(function () { if (!sheet) { S.hidden = SH.hidden = true; } }, 330); }
  function hidePage() { var p = page; page = null; P.classList.remove('on'); setTimeout(function () { p.back(); if (!page) P.hidden = true; }, 340); draw(); }
  function pop() { var x = stack.pop(); if (x === 'sheet') hideSheet(); else if (x === 'page') hidePage(); }
  function close() { if (!stack.length) return; pop(); if (history.state && history.state.nx > stack.length) { try { history.back(); } catch (e) {} } }
  addEventListener('popstate', function () { var n = (history.state && history.state.nx) || 0; if (history.state && (history.state.tzl || history.state.tzsheet || history.state.tzd)) return; while (stack.length > n) pop(); });
  function openSheet(o) {
    var f = d.activeElement; if (f && f.blur && SB.contains(f)) f.blur();
    sheet = o; if (!o.iso) o.iso = T.sel(); SB._h = null; drawSheet(); SB.scrollTop = 0;
    if (stack[stack.length - 1] !== 'sheet') { stack.push('sheet'); hist(stack.length); }
    S.hidden = SH.hidden = false; void S.offsetWidth; nx.classList.add('sheet');
  }
  var PG = { qada: ['تعويض الصلوات', qadaPage], week: ['الأسبوع ده', 'ak:prayer'], quran: ['الورد والحفظ', 'ak:quran'], ilm: ['العلم', 'ak:ilm'], fast: ['الصيام', 'ak:fast'], train: ['تمرينة التقوية', 'bodyseg:strength'], neck: ['روتين الرقبة', 'bodyseg:neck'], cycle: ['العجلة', 'bodyseg:cycle'], move: ['المشي والحركة', 'bodyseg:move'], food: ['خطة الأكل', 'bodyseg:food'], sleep: ['النوم', 'bodyseg:sleep'], reports: ['تقارير الأسابيع', 'prog:reports'], inbody: ['InBody والوزن', 'prog:body'], plan: ['جدول الأسبوع', 'prog:plan'], msg: ['رسالة النهارده', '#msg-card'] };
  function openPage(k) {
    var c = PG[k]; if (!c) return;
    if (typeof c[1] === 'function') {
      var was = stack[stack.length - 1];
      if (was === 'sheet') { stack[stack.length - 1] = 'page'; hideSheet(); } else if (was !== 'page') { stack.push('page'); hist(stack.length); }
      if (page) page.back();
      PB._h = null; PB.textContent = ''; Q = { d: 0, k: '', n: 30 }; page = { back: function () { PB._h = null; PB.textContent = ''; }, draw: c[1] };
      P.querySelector('h2').textContent = c[0]; c[1](); PB.scrollTop = 0; P.hidden = false; void P.offsetWidth; P.classList.add('on'); return;
    }
    var one = c[1].charAt(0) === '#', g = c[1].split(':'), seg = one ? null : d.querySelector('[data-seg-group="' + g[0] + '"][data-seg-value="' + g[1] + '"]'), pane = one ? d.querySelector(c[1]) : d.querySelector('[data-pane-group="' + g[0] + '"][data-pane-value="' + g[1] + '"]');
    if (!pane) return;
    function go() {
      if (page) page.back();
      var mark = d.createComment('nx'); pane.parentNode.insertBefore(mark, pane);
      var w = d.createElement('div'); w.className = 'screen nxw'; PB.textContent = ''; PB.appendChild(w); w.appendChild(pane);
      page = { back: function () { if (mark.parentNode) { mark.parentNode.insertBefore(pane, mark); mark.remove(); } } };
      P.querySelector('h2').textContent = c[0]; PB.scrollTop = 0; P.hidden = false; void P.offsetWidth; P.classList.add('on');
      if (seg) seg.click(); pane.hidden = false;
      if (g[0] === 'bodyseg') T.charts();
    }
    if (stack[stack.length - 1] === 'sheet') { stack[stack.length - 1] = 'page'; hideSheet(); go(); return; } // same history step, new layer
    if (stack[stack.length - 1] !== 'page') { stack.push('page'); hist(stack.length); }
    go();
  }
  /* prayers to make up, and the ones made up */
  var Q = { d: 0, k: '', n: 30 };
  function qadaPage() {
    var all = T.qada(), done = all.filter(function (m) { return m.by; }), left = all.filter(function (m) { return !m.by; }), src = Q.d ? done : left;
    var l = (Q.k ? src.filter(function (m) { return m.k === Q.k; }) : src).slice().reverse();
    function n(k) { return src.filter(function (m) { return m.k === k; }).length; }
    var h = '<div class="qs">' + art('rug') + '<div class="m"><b>' + (left.length || 'مفيش') + '</b> <span>' + (left.length ? 'لسه محتاج تعوّضها' : 'صلاة عليك') + '</span><div class="pb"><i style="width:' + (all.length ? done.length / all.length * 100 : 100) + '%"></i></div><small>' + (all.length ? 'عوّضت ' + done.length + ' من ' + all.length : 'من أول يوم تسجيل') + '</small></div></div>'
      + '<div class="sg"><button data-q="d:0" aria-pressed="' + !Q.d + '">لسه ' + left.length + '</button><button data-q="d:1" aria-pressed="' + !!Q.d + '">اتعوّضت ' + done.length + '</button></div>'
      + (src.length ? '<div class="qf">' + [['', 'الكل', src.length]].concat(PR.map(function (k) { return [k, T.prName(k), n(k)]; })).map(function (x) { return '<button data-q="k:' + x[0] + '" aria-pressed="' + (Q.k === x[0]) + '">' + x[1] + ' <b>' + x[2] + '</b></button>'; }).join('') + '</div>' : '');
    h += l.length ? '<div class="ql">' + l.slice(0, Q.n).map(function (m) { var dt = T.parse(m.iso); return '<div><span class="su">' + A.sun[m.k] + '</span><span class="m"><b>' + T.prName(m.k, dt) + '</b><small>' + dow(m.iso) + ' ' + dm(m.iso) + (m.by ? '، عوّضتها ' + (m.by === T.todayIso ? 'النهارده' : dm(m.by)) : '') + '</small></span><button class="' + (m.by ? 'un' : '') + '" data-q="s:' + m.iso + ':' + m.k + ':' + (m.by ? 0 : 1) + '" aria-label="' + (m.by ? 'تراجع عن تعويض ' : 'عوّضت ') + T.prName(m.k, dt) + ' ' + dm(m.iso) + '">' + (m.by ? 'تراجع' : 'عوّضتها') + '</button></div>'; }).join('') + '</div>' + (l.length > Q.n ? '<button class="mo" data-q="n:30">وريني كمان</button>' : '')
      : '<p class="em">' + (Q.d ? 'لسه ما عوّضتش صلاة.' : 'مفيش صلاة محتاج تعوّضها هنا.') + '</p>';
    put(PB, h + '<button class="mo" data-q="w:">صلوات الأسبوع ده ومواعيدها</button>');
  }
  P.addEventListener('click', function (e) {
    var b = e.target.closest('[data-q]'); if (!b) return; var a = b.getAttribute('data-q').split(':');
    if (a[0] === 'd') { Q.d = +a[1]; Q.k = ''; Q.n = 30; } else if (a[0] === 'k') { Q.k = a[1]; Q.n = 30; } else if (a[0] === 'n') Q.n += 30;
    else if (a[0] === 's') T.qadaSet(a[1], a[2], +a[3] ? T.todayIso : null); else if (a[0] === 'w') { openPage('week'); return; }
    if (page && page.draw) page.draw();
  });

  // drag the sheet down to close it
  (function () {
    var y0 = null, dy = 0, g = S.querySelector('.gr');
    g.addEventListener('touchstart', function (e) { y0 = e.touches[0].clientY; dy = 0; S.style.transition = 'none'; }, { passive: true });
    g.addEventListener('touchmove', function (e) { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); S.style.transform = 'translateY(' + dy + 'px)'; }, { passive: true });
    function end() { if (y0 == null) return; y0 = null; S.style.transition = ''; if (dy > 80) close(); else S.style.transform = ''; }
    g.addEventListener('touchend', end); g.addEventListener('touchcancel', end);
  })();

  /* ---------- taps ---------- */
  function setPr(v) {
    var iso = sheet.iso, k = sheet.k; if (!k) return;
    T.setAk(iso, function (x) { // same shapes the app has always saved
      x.p = x.p || {}; var q = Object.assign({}, x.qd || {});
      if (v === 'j') { x.p[k] = 2; delete q[k]; } else if (v === 'f') { x.p[k] = 1; delete q[k]; } else if (v === 'q') { x.p[k] = 0; q[k] = T.todayIso; } else { x.p[k] = 0; delete q[k]; }
      x.qd = q;
    }, 'pr-' + k);
    if (sheet.adv && v) { var nk = PR.filter(function (q) { var x = pst(iso, q); return !x.lock && !x.c; })[0]; if (nk) { sheet.k = nk; drawSheet(); } else close(); return; }
    if (sheet.once && v) close();
  }
  function noChipDay(iso) { if (T.sel() !== iso) T.setDay(iso); }
  var DO = {
    tab: function (v) { if (stack.length) close(); if (v === tab) { M.scrollTo({ top: 0, behavior: 'smooth' }); return; } pos[tab] = M.scrollTop; tab = v; if (v !== 'home') noChipDay(T.todayIso); monthOff = 0; draw(); M.scrollTop = pos[v] || 0; },
    log: function (v) { openSheet({ t: 'log', c: v || (duePrOpen() ? 'pr' : 'water'), iso: v && tab === 'home' ? T.sel() : T.todayIso }); },
    cat: function (v) { sheet.c = v; sheet.k = null; var f = d.activeElement; if (f && f.blur) f.blur(); drawSheet(); },
    close: close, back: close,
    days: function () { var x = T.parse(T.sel()); openSheet({ t: 'days', m: new Date(x.getFullYear(), x.getMonth(), 1) }); },
    plan: function () { openSheet({ t: 'plan' }); var n = SB.querySelector('.now'); if (n) SB.scrollTop = Math.max(0, n.offsetTop - SB.offsetTop - (SB.querySelector(".lt") ? 74 : 14)); }, more: function (v) { sheet.o = sheet.o === +v ? null : +v; drawSheet(); }, prow: function (v) { var it = T.dayRows(sheet.iso).items[+v], x = it && T.rowOf(it, sheet.iso); if (x) x.tick(); }, late: function () { T.lateTap(); SB.scrollTop = 0; },
    ymiss: function () { openSheet({ t: 'miss', y: T.missY() }); T.missSeen(); },
    dmon: function (v) { sheet.m = new Date(sheet.m.getFullYear(), sheet.m.getMonth() + +v, 1); drawSheet(); },
    day: function (v) { if (sheet) close(); T.setDay(v); M.scrollTop = 0; },
    pray: function (v) { var a = v.split(':'), x = pst(a[0], a[1]); if (x.lock) { T.toast('لسه بدري على ' + T.prName(a[1], T.parse(a[0])) + '، بتتفتح الساعة ' + T.fmtTP(x.at) + '.'); return; } openSheet({ t: 'prayers', iso: a[0], k: a[1], once: 1 }); },
    popen: function () { var k = PR.filter(function (q) { var x = pst(T.todayIso, q); return !x.lock && !x.c; })[0]; if (k) openSheet({ t: 'prayers', iso: T.todayIso, k: k, adv: 1 }); },
    advt: function () { sheet.ad = !sheet.ad; drawSheet(); },
    prayers: function (v) { openSheet({ t: 'prayers', iso: v }); },
    psel: function (v) { var a = v.split(':'), x = pst(a[0], a[1]); if (x.lock) { T.toast('لسه بدري على ' + T.prName(a[1], T.parse(a[0])) + '، بتتفتح الساعة ' + T.fmtTP(x.at) + '.'); return; } sheet.k = a[1]; sheet.once = 0; drawSheet(); },
    pset: setPr,
    chip: function (v) { var c = chipOf(v); if (!c) return; if (v === 'مية' && c.classList.contains('on')) { openSheet({ t: 'log', c: 'water', iso: T.sel() }); return; } c.querySelector('.c4-main').click(); },
    cup: function (v) { var w = T.water(sheet.iso); T.setWater(sheet.iso, +v === w ? w - 1 : +v); },
    neck: function () { if (sheet) close(); T.session('neck'); },
    neckadd: function () { T.setNeck(sheet.iso, T.neck(sheet.iso) + 1); }, neckdel: function () { T.setNeck(sheet.iso, T.neck(sheet.iso) - 1); },
    train: function () { if (sheet) close(); T.session('train'); }, traintick: function () { T.toggle(sheet.iso, 'c-train'); },
    steps: function () { var iso = sheet.iso; close(); T.openSteps(iso); },
    wtsave: function () { var i = d.getElementById('nxkg'); if (T.saveWeight(sheet.iso, T.parseKg(i.value))) { i.blur(); close(); } },
    bedsave: function () { d.getElementById('slm-date').value = sheet.iso; d.getElementById('slm-bed').value = d.getElementById('nxbed').value; d.getElementById('slm-wake').value = d.getElementById('nxwake').value; d.getElementById('slm-nap').value = ''; d.getElementById('slm-save').click(); var er = SB.querySelector('.er'); setTimeout(function () { var m = d.getElementById('slm-msg').textContent; if (/^اتسجلت/.test(m)) { if (d.activeElement) d.activeElement.blur(); close(); } else er.textContent = m; }, 60); },
    ak: function (v) { T.setAk(sheet.iso, function (x) { if (v === 'witr') { if (x.witr) delete x.witr; else x.witr = true; } else { x.adh = x.adh || {}; if (x.adh[v]) delete x.adh[v]; else x.adh[v] = true; } }); },
    quran: function () { T.setAk(sheet ? sheet.iso : T.todayIso, function (x) { x.q = Math.min(60, (x.q || 0) + 1); }, 'quran'); T.toast('اتسجلت صفحة. تقدر ترجع عنها من «الحفظ».'); },
    meal: function (v) { openSheet({ t: 'meal', i: +v, iso: sheet ? sheet.iso : T.sel() }); },
    eat: function (v) { var iso = sheet ? sheet.iso : T.sel(), m = T.food(iso).meals.filter(function (x) { return x.i === +v; })[0]; if (!m) return; var was = sheet && sheet.t === 'meal'; T.logMeal(iso, m); if (was) close(); },
    medit: function (v) { var iso = sheet.iso; close(); T.editFood(iso, +v); }, mclear: function (v) { T.setFood(sheet.iso, function (f) { if (f.m) delete f.m[+v]; }); },
    xmeal: function (v) { var iso = sheet.iso; close(); if (v === '') T.editFood(iso, 'x'); else T.editFood(iso, 'x', +v); },
    page: openPage, fold: function () { open = !open; draw(); }, mon: function (v) { monthOff += +v; draw(); },
    me: function () { var b = d.getElementById('tz-av'); if (b) b.click(); }
  };
  function duePrOpen() { return PR.some(function (k) { var x = pst(T.todayIso, k); return !x.lock && !x.c; }); }
  nx.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (!b || b.disabled) return; var s = b.getAttribute('data-a'), i = s.indexOf(':'); var f = DO[i < 0 ? s : s.slice(0, i)]; if (f) f(i < 0 ? '' : s.slice(i + 1)); });
  P.querySelector('[data-a=back]').addEventListener('click', close);
  nx.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'nxkg') { e.preventDefault(); DO.wtsave(); } });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && stack.length && !d.querySelector('.dlg-backdrop:not([hidden])')) close(); });

  // the daily message used to open over the whole screen; now it is a row in the account page
  (function add(n) {
    var l = d.querySelector('#tzsheet .tzs-list'); if (!l) { if (n < 20) setTimeout(function () { add(n + 1); }, 300); return; }
    var b = d.createElement('button'); b.type = 'button'; b.className = 'tzs-row'; b.innerHTML = '<span>رسالة النهارده</span><em>‹</em>'; l.insertBefore(b, l.firstChild);
    b.addEventListener('click', function () { d.querySelector('#tzsheet .tzs-x').click(); setTimeout(function () { openPage('msg'); var f = d.getElementById('msg-fold'); if (f) f.open = true; }, 360); });
  })(0);

  /* ---------- draw ---------- */
  var V = { akhira: akhira, body: body, progress: progress }, raf = 0;
  function draw() {
    if (tab === 'home') home();
    else { if (M.dataset.t !== tab) { M.dataset.t = tab; M._h = null; } put(M, V[tab]()); }
    if (tab === 'home') M._h = null;
    Array.prototype.forEach.call(nx.querySelectorAll('#nxbar .t'), function (b) { b.setAttribute('aria-selected', b.getAttribute('data-a') === 'tab:' + tab); });
    var th = tab === 'home' ? '#F1F6F7' : '#0F6672'; Array.prototype.forEach.call(d.querySelectorAll('meta[name=theme-color]'), function (m) { m.removeAttribute('media'); if (m.content !== th) m.content = th; });
    drawSheet(); if (page && page.draw) page.draw();
  }
  window.__nxPing = function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; draw(); }); };
  T.watch(window.__nxPing);
  draw(); setInterval(draw, 20000);
  d.addEventListener('visibilitychange', function () { if (!d.hidden) draw(); });
  setTimeout(window.__nxPing, 3200);
  /* the dialogs (food editor, steps, day, ...) close on the phone's Back instead of leaving the app */
  (function () {
    var open = [], skipN = 0, lastBack = 0, hb = history.back.bind(history);
    // any programmatic history.back() (a sheet closing before a dialog opens, say) reports its popstate late: never count that as the person's Back
    history.back = function () { lastBack = Date.now(); return hb(); };
    function repush() { if (open.length) { try { history.pushState({ tzd: open.length }, ''); } catch (e) {} } }
    Array.prototype.forEach.call(d.querySelectorAll('.dlg-backdrop'), function (b) {
      new MutationObserver(function () {
        var i = open.indexOf(b);
        if (!b.hidden && i < 0) { open.push(b); try { history.pushState({ tzd: open.length }, ''); } catch (e) {} }
        else if (b.hidden && i >= 0) { open.splice(i, 1); if (history.state && history.state.tzd) { skipN++; hb(); } }
      }).observe(b, { attributes: true, attributeFilter: ['hidden'] });
    });
    addEventListener('popstate', function () {
      if (skipN > 0) { skipN--; repush(); return; }
      if (Date.now() - lastBack < 700) { repush(); return; }
      var b = open[open.length - 1]; if (!b) return;
      var x = b.querySelector('.navbtn,[aria-label="اقفل"]');
      if (x) x.click(); else b.hidden = true;
    });
  })();
})();
