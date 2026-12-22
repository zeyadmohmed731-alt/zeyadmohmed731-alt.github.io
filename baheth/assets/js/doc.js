'use strict';
/* يبني ملف البحث كصفحات A4: غلاف، فهرس، أقسام، مصادر، سجل مساهمة. */
(function () {
  var MM = 3.7795275591;          // px per mm at 96dpi
  var PAD_X = 18, PAD_T = 16, PAD_B = 15;
  var HEAD_H = 11, FOOT_H = 10;   // running header / footer heights (mm)
  var PAGE_W = 210, PAGE_H = 297;
  var CONTENT_W = (PAGE_W - 2 * PAD_X) * MM;
  var AVAIL = (PAGE_H - PAD_T - PAD_B - HEAD_H - FOOT_H) * MM;

  function e(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function arDigits(str) {
    return String(str).replace(/[0-9]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.charAt(+c); });
  }
  function d(iso) {
    if (!iso) return '........';
    var p = String(iso).split('-');
    if (p.length !== 3) return arDigits(iso);
    var dd = ('0' + p[2]).slice(-2), mm = ('0' + p[1]).slice(-2);
    return arDigits(dd + '/' + mm + '/' + p[0]);
  }

  /* ---------- blocks ---------- */
  function h1(num, title, id) {
    return '<h2 class="d-h1" id="' + id + '"><span class="d-num">' + num + '</span>' + e(title) + '</h2>';
  }
  function h2s(t) { return '<h3 class="d-h2">' + e(t) + '</h3>'; }
  function p(t) { return '<p class="d-p">' + e(t) + '</p>'; }
  function note(t) { return '<div class="d-note">' + e(t) + '</div>'; }
  function ul(items) {
    return '<ul class="d-ul">' + items.map(function (x) { return '<li>' + e(x) + '</li>'; }).join('') + '</ul>';
  }
  function ol(items) {
    return '<ol class="d-ol">' + items.map(function (x) { return '<li>' + e(x) + '</li>'; }).join('') + '</ol>';
  }
  function blankTable(cap, cols, rows, firstColWide) {
    var th = cols.map(function (c, i) {
      var w = (i === 0 && firstColWide) ? ' style="width:' + firstColWide + '"' : '';
      return '<th' + w + '>' + e(c) + '</th>';
    }).join('');
    var body = rows.map(function (r) {
      return '<tr><td class="rw">' + e(r) + '</td>' +
        cols.slice(1).map(function () { return '<td class="blank"></td>'; }).join('') + '</tr>';
    }).join('');
    return '<table class="d-table"><caption>' + e(cap) + '</caption><thead><tr>' + th + '</tr></thead><tbody>' + body + '</tbody></table>';
  }

  /* ---------- cover ---------- */
  function cover(c) {
    var R = c.research, tm = c.team;
    var members = c.students.map(function (s, i) {
      var a = R.angles[s.angle] || {};
      return '<tr><td class="cv-n">' + e(s.seat || (i + 1)) + '</td><td class="cv-nm">' + e(s.name) + '</td>' +
        '<td class="cv-sec">' + e(a.h || '') + '</td></tr>';
    }).join('');
    function row(x, y) {
      return '<div class="cv-mrow">' +
        '<div class="cv-cell"><span>' + e(x[0]) + '</span>' + e(x[1]) + '</div>' +
        '<div class="cv-cell"><span>' + e(y[0]) + '</span>' + e(y[1]) + '</div></div>';
    }
    return '<div class="cover">' +
      '<div class="cv-head">' +
        '<div class="cv-top"><div>وزارة التربية والتعليم والتعليم الفني</div>' +
        '<div>النشاط التطبيقي «المشروع البحثي»</div>' +
        '<div>نظام البكالوريا المصرية — الصف الثاني الثانوي</div></div>' +
        '<div class="cv-rule"></div>' +
        '<div class="cv-kicker">بحث بعنوان</div>' +
        '<h1 class="cv-title">' + e(R.title) + '</h1>' +
        '<div class="cv-sub">' + e(c.subject.name) + ' · مسار ' + e(c.track.name) + ' · ' + e(c.spec.name) + '</div>' +
      '</div>' +
      '<div class="cv-team">' +
        '<div class="cv-tname">' + e(tm.name || 'اسم المجموعة') + '</div>' +
        '<table class="cv-members"><tbody>' + members + '</tbody></table>' +
      '</div>' +
      '<div class="cv-meta">' +
        row(['المدرسة', tm.school], ['الإدارة التعليمية', tm.admin]) +
        row(['المعلم المشرف', tm.teacher], ['عدد أعضاء الفريق', c.students.length + ' طلاب']) +
        row(['تاريخ البدء', d(tm.start)], ['تاريخ التسليم', d(tm.deadline)]) +
      '</div>' +
      '</div>';
  }


  /* ---------- نسخ البحث: اختيار بلوكات بالبذرة ---------- */
  function hashStr(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  /* خلط البذرة: أرقام النسخ المتتالية (1، 2، 3...) لازم تتوزع على كل الخانات،
     وإلا النسخ الأولى تتشارك في المقدمة والإطار النظري */
  function mix32(x) {
    x = (x ^ (x >>> 16)) >>> 0;
    x = Math.imul(x, 0x7feb352d) >>> 0;
    x = (x ^ (x >>> 15)) >>> 0;
    x = Math.imul(x, 0x846ca68b) >>> 0;
    x = (x ^ (x >>> 16)) >>> 0;
    return x >>> 0;
  }
  function mkRng(seed) {
    var s = (seed || 1) >>> 0;
    return function () {
      s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }
  function pickOne(pool, r) {
    if (!pool || !pool.length) return null;
    var i = Math.floor(r() * pool.length);
    return pool[i < 0 ? 0 : (i >= pool.length ? pool.length - 1 : i)];
  }
  /* البلوكات العامة لكل مادة (مقدمة، مناقشة، خاتمة) بتتجمع مع بلوكات المشروع،
     فأي مشروع بياخد منها نسخة مختلفة حسب بذرته */
  function sharedPool(c, key) {
    var ALL = window.RESEARCH || {};
    var sh = (ALL._shared || {})[c.subjectKey || (c.subject || {}).id] || {};
    return sh[key] || [];
  }
  function pool(R, key, c) {
    var out = [];
    var sh = c ? sharedPool(c, key) : [];
    sh.forEach(function (x) { out.push(x); });
    if (R[key] != null) out.push(R[key]);
    var alt = R.alt || {};
    if (alt[key] && alt[key].length) alt[key].forEach(function (x) { out.push(x); });
    return out;
  }
  /* البذرة: اسم الفريق + أسماء الطلاب + بادئة اختيارية.
     نفس البذرة تعطي نفس البحث دايمًا. */
  /* البذرة: رقم النسخة اللي الفريق اختاره + رقم المشروع.
     النسخة 3 من مشروع معين هي دايمًا نفس البحث، مهما كانت أسماء الفريق،
     فالمدرس يقدر يوزّع أرقام مختلفة على فرق المدرسة ويعرف إن الورق مختلف. */
  function seedOf(c) {
    var v = parseInt((c.team || {}).variant, 10) || 1;
    var pid = (c.research && c.research.id) || (c.project || {}).id || '';
    var parts = ['v' + v, pid, String(window.__seedExtra || '')];
    return hashStr(parts.join('|'));
  }

  /* خلط الفقرات: بناخد الفقرة الأولى من نسخة والثانية من نسخة تانية،
     فالمقدمة الواحدة بتتولد من تركيبات أكتر من عدد النسخ المكتوبة */
  function mixParas(variants, slot) {
    var maxLen = 0;
    variants.forEach(function (v) { if (v && v.length > maxLen) maxLen = v.length; });
    var out = [];
    for (var i = 0; i < maxLen; i++) {
      var cand = variants.filter(function (v) { return v && v.length > i; });
      if (!cand.length) continue;
      out.push(cand[slot(cand.length)][i]);
    }
    return out;
  }

  function resolveVariants(R, seed, c) {
    /* اختيار بالبذرة لكن بنظام العدّ المختلط: كل خانة لها عدد اختيارات،
       والبذرة تتحول إلى رقم في هذا النظام. النتيجة: بذرتان مختلفتان
       تعطيان تركيبة مختلفة، وبنفس البذرة تخرج نفس التركيبة دايمًا. */
    seed = mix32(mix32(seed) ^ 0x9e3779b9);
    var radix = 1, at = [];
    function slot(n) { var i = n ? Math.floor(seed / radix) % n : 0; radix *= (n || 1); at.push(i); return i; }
    var introP = pool(R, 'intro', c), theoryP = pool(R, 'theory'), prevP = pool(R, 'previous');
    var discP = pool(R, 'discussion', c), concP = pool(R, 'conclusion', c);
    var absP = pool(R, 'abstract'), probP = pool(R, 'problem'), sigP = pool(R, 'significance');
    var objP = pool(R, 'objectives');
    var recP = pool(R, 'recommendations');
    var out = {};
    out.objectives = objP[slot(objP.length)] || R.objectives || [];
    out.abstract = absP[slot(absP.length)] || '';
    out.problem = probP[slot(probP.length)] || '';
    out.significance = sigP[slot(sigP.length)] || '';
    out.recommendations = recP[slot(recP.length)] || [];
    out.intro = introP[slot(introP.length)] || [];
    /* الإطار النظري: لو فيه أكثر من نسخة، نختار لكل مبحث نسخته،
       فالمباحث الأربعة بتتوزع على 16 تركيبة من غير أي نص جديد */
    var thIdx = slot(theoryP.length);
    var thSet = theoryP[thIdx] || [];
    out.theory = thSet.map(function (sub, i) {
      if (theoryP.length < 2) return sub;
      var alts = [];
      theoryP.forEach(function (set) { if (set && set[i]) alts.push(set[i]); });
      return alts[slot(alts.length)] || sub;
    });
    /* الدراسات السابقة: بنجمع دراسات النسختين ونختار منها ٦ بترتيب مختلف،
       والتعقيب ياخد نسخة المجموعة اللي جا منها أكبر عدد */
    var prevIdx = slot(prevP.length);
    var prev = prevP[prevIdx];
    var prevList = (prev && prev.list) ? prev.list : (prev || []);
    if (prevP.length > 1) {
      var union = [];
      prevP.forEach(function (set, si) {
        var lst = (set && set.list) ? set.list : (set || []);
        lst.forEach(function (e) { union.push({ e: e, set: si }); });
      });
      var start = slot(union.length);
      var want = Math.min(6, union.length);
      var picked = [], votes = {};
      for (var q = 0; q < union.length && picked.length < want; q++) {
        var item = union[(start + q) % union.length];
        picked.push(item.e);
        votes[item.set] = (votes[item.set] || 0) + 1;
      }
      var winSet = prevIdx;
      Object.keys(votes).forEach(function (k) { if (votes[k] > (votes[winSet] || 0)) winSet = +k; });
      var winObj = prevP[winSet];
      out.previous = picked;
      out.prevComment = (winObj && winObj.comment) ? winObj.comment : R.prevComment;
    } else {
      out.previous = prevList;
      out.prevComment = (prev && prev.comment) ? prev.comment : R.prevComment;
    }
    out.discussion = discP[slot(discP.length)] || [];
    out.conclusion = concP[slot(concP.length)] || '';
    out.angle = (R.angles || []).map(function (a, i) {
      var altA = ((R.alt || {}).angles || [])[i] || {};
      var intros = [a.intro || []]; (altA.intro || []).forEach(function (x) { intros.push(x); });
      var analyses = [a.analysis || '']; (altA.analysis || []).forEach(function (x) { analyses.push(x); });
      var meas = [a.measures || []];
      (altA.measures || []).forEach(function (x) { meas.push(x); });
      return { intro: intros[slot(intros.length)] || [], measures: meas[slot(meas.length)] || a.measures || [],
               analysis: analyses[slot(analyses.length)] || a.analysis || '' };
    });
    out.key = at.join('-');
    return out;
  }

  /* ---------- build blocks ---------- */
  function blocks(c) {
    var R = c.research, DEF = c.def || {}, B = [], n = 0, toc = [];
    var V = c.V || (c.V = resolveVariants(R, seedOf(c), c));
    function f(k) { return R[k] != null ? R[k] : DEF[k]; }
    function sec(title, id) {
      n++; toc.push({ n: n, title: title, id: id });
      B.push({ html: h1(n, title, id), kind: 'h1', id: id });
    }
    sec('ملخص البحث', 's-abs');
    B.push({ html: p(V.abstract || R.abstract), kind: 'p' });
    sec('المقدمة', 's-intro');
    V.intro.forEach(function (t) { B.push({ html: p(t), kind: 'p' }); });
    sec('مشكلة البحث والسؤال الرئيسي', 's-prob');
    B.push({ html: p(V.problem || R.problem), kind: 'p' });
    B.push({ html: '<div class="d-q">' + e(R.mainQuestion) + '</div>', kind: 'p' });
    sec('أسئلة البحث الفرعية', 's-q');
    B.push({ html: p('يتفرع السؤال الرئيسي إلى الأسئلة التالية، ويتولى كل عضو من أعضاء الفريق سؤالًا واحدًا منها:'), kind: 'p' });
    B.push({ html: ol(c.students.map(function (s) { return (R.angles[s.angle] || {}).question; })), kind: 'list' });
    sec('أهداف البحث', 's-obj');
    B.push({ html: ul(V.objectives || R.objectives), kind: 'list' });
    sec('أهمية البحث', 's-sig');
    B.push({ html: p(V.significance || R.significance), kind: 'p' });
    sec('حدود البحث', 's-lim');
    B.push({ html: p(f('limits')), kind: 'p' });
    sec('منهج البحث وأدواته', 's-method');
    var M = R.method || DEF.method;
    B.push({ html: p('يعتمد البحث ' + M.name + '، ' + M.text), kind: 'p' });
    B.push({ html: h2s('أدوات جمع البيانات'), kind: 'h2' });
    B.push({ html: ul(M.tools), kind: 'list' });
    sec('الإطار النظري', 's-theory');
    V.theory.forEach(function (t, i) {
      B.push({ html: h2s((i + 1) + '. ' + t.h), kind: 'h2' });
      t.p.forEach(function (x) { B.push({ html: p(x), kind: 'p' }); });
    });
    sec('الدراسات السابقة', 's-prev');
    V.previous.forEach(function (s) {
      B.push({ html: '<p class="d-p d-study"><b>' + e(s.n) + '.</b> ' + e(s.text) + '</p>', kind: 'p' });
    });
    B.push({ html: h2s('التعقيب على الدراسات السابقة'), kind: 'h2' });
    B.push({ html: p(V.prevComment), kind: 'p' });
    sec('إجراءات التطبيق', 's-apply');
    B.push({ html: p(f('apply')), kind: 'p' });
    B.push({ html: '<div class="d-blanks">' + f('applyBlank').map(function (x) { return '<span>' + e(x) + '</span>'; }).join('') + '</div>', kind: 'p' });
    return { B: B, toc: toc, n: n };
  }

  function studentBlocks(c, B, toc, n) {
    var R = c.research;
    var V = c.V || (c.V = resolveVariants(R, seedOf(c), c));
    c.students.forEach(function (s, i) {
      var a = R.angles[s.angle] || {};
      n++;
      var title = 'السؤال الفرعي: ' + a.h;
      toc.push({ n: n, title: title, id: 's-st' + i });
      B.push({ html: h1(n, title, 's-st' + i), kind: 'h1' });
      B.push({ html: '<div class="d-by">إعداد الطالب: <b>' + e(s.name) + '</b> · الأداة: ' + e(a.tool || '') + '</div>', kind: 'p' });
      B.push({ html: '<div class="d-q">' + e(a.question) + '</div>', kind: 'p' });
      ((V.angle[s.angle] || {}).intro || a.intro || []).forEach(function (x) { B.push({ html: p(x), kind: 'p' }); });
      B.push({ html: h2s('ما يقيسه هذا القسم'), kind: 'h2' });
      B.push({ html: ul((V.angle[s.angle] || {}).measures || a.measures || []), kind: 'list' });
      B.push({ html: h2s('النتائج'), kind: 'h2' });
      B.push({ html: note('يُملأ هذا الجدول من بيانات فريقكم بعد تطبيق الأداة. اكتبوا النسبة أو العدد في كل خانة، ولا تتركوا خانة بلا تفسير في التحليل.'), kind: 'p' });
      B.push({ html: blankTable(a.table.cap, a.table.cols, a.table.rows, '34%'), kind: 'table' });
      B.push({ html: h2s('كيف تُقرأ النتائج'), kind: 'h2' });
      B.push({ html: p((V.angle[s.angle] || {}).analysis || a.analysis), kind: 'p' });
    });
    return n;
  }

  function tailBlocks(c, B, toc, n) {
    var R = c.research, DEF = c.def || {};
    var V = c.V || (c.V = resolveVariants(R, seedOf(c), c));
    function f(k) { return R[k] != null ? R[k] : DEF[k]; }
    function sec(title, id) { n++; toc.push({ n: n, title: title, id: id }); B.push({ html: h1(n, title, id), kind: 'h1', id: id }); }
    sec('النتائج العامة', 's-res');
    B.push({ html: note(f('resultsNote')), kind: 'p' });
    B.push({ html: blankTable('جدول (6): ملخص نتائج المحاور الخمسة', ['المحور', 'أهم نتيجة', 'الجدول المرجعي'], c.students.map(function (s) { return (R.angles[s.angle] || {}).h; }), '40%'), kind: 'table' });
    sec('المناقشة', 's-disc');
    V.discussion.forEach(function (t) { B.push({ html: p(t), kind: 'p' }); });
    sec('التوصيات', 's-rec');
    B.push({ html: ol(V.recommendations), kind: 'list' });
    sec('الخاتمة', 's-conc');
    B.push({ html: p(V.conclusion), kind: 'p' });
    sec('المصادر والمراجع', 's-src');
    B.push({ html: '<div class="d-src">' + R.sources.map(function (s) {
      return '<div class="src"><span class="src-n">[' + s.n + ']</span><span>' + e(s.text) +
        (s.url ? ' <a class="src-u" href="' + e(s.url) + '">' + e(s.url) + '</a>' : '') + '</span></div>';
    }).join('') + '</div>', kind: 'table' });
    sec('ملحق: سجل مساهمة أعضاء الفريق', 's-log');
    B.push({ html: p('يُملأ هذا السجل على مدى تنفيذ المشروع، ويُعتمد من المعلم المشرف. وهو الجزء الذي يوضح من فعل ماذا، ويُطلب عادة عند مناقشة البحث.'), kind: 'p' });
    B.push({ html: logTable(c, R, f('logRoles')), kind: 'table' });
    B.push({ html: '<div class="d-sign"><b>إقرار الفريق:</b> نقر بأن البيانات والجداول الواردة في هذا البحث من جمعنا، وأن المصادر المذكورة قد روجعت من مصادرها الأصلية، وأن البحث لم يُنسخ من عمل سابق.</div>', kind: 'p' });
    B.push({ html: '<div class="d-sigs">' + c.students.map(function (s) {
      return '<div class="sig"><span>' + e(s.name) + '</span><i></i></div>';
    }).join('') + '</div>', kind: 'p' });
    return n;
  }

  function logTable(c, R, roles) {
    roles = roles || ['جمع المصادر', 'تطبيق الأدوات', 'تفريغ النتائج', 'المراجعة اللغوية'];
    var rows = c.students.map(function (s, i) {
      var a = R.angles[s.angle] || {};
      return '<tr><td>' + (i + 1) + '</td><td>' + e(s.name) + '</td>' +
        '<td>' + e(a.h || '') + '</td>' +
        '<td>' + e(roles[i % roles.length]) + '</td>' +
        '<td class="blank"></td><td class="blank"></td></tr>';
    }).join('');
    return '<table class="d-table log"><caption>سجل المساهمة — يُستكمل ويُوقّع</caption>' +
      '<thead><tr><th style="width:6%">#</th><th style="width:22%">الطالب</th><th style="width:24%">القسم المسؤول عنه</th>' +
      '<th style="width:22%">المهمة الأساسية</th><th style="width:13%">تاريخ الإنجاز</th><th style="width:13%">توقيع</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table>';
  }

  /* ---------- pagination ---------- */
  function measure(list) {
    var box = document.createElement('div');
    box.className = 'sheet d-measure';
    box.innerHTML = '<div class="dbody">' +
      list.map(function (b) { return '<div class="mblk">' + b.html + '</div>'; }).join('') + '</div>';
    document.body.appendChild(box);
    var els = box.querySelectorAll('.mblk'), out = [];
    for (var i = 0; i < els.length; i++) out.push(els[i].getBoundingClientRect().height);
    box.remove();
    return out;
  }

  function pack(list, heights, gap) {
    gap = gap == null ? 6 : gap;
    var pages = [], useds = [], cur = [], used = 0;
    for (var i = 0; i < list.length; i++) {
      var h = heights[i];
      var isHead = list[i].kind === 'h1' || list[i].kind === 'h2';
      var need = h + (isHead ? 95 : gap);
      if (cur.length && used + need > AVAIL) { pages.push(cur); useds.push(used); cur = []; used = 0; }
      cur.push(i); used += h + gap;
    }
    if (cur.length) { pages.push(cur); useds.push(used); }
    return { pages: pages, useds: useds };
  }

  /* لو آخر صفحة طلعت شبه فاضية (سطر أو سطرين) نضيّق المسافات بين الفقرات
     ونعيد التوزيع، بشرط إن ده يقلل عدد الصفحات فعلاً */
  function packBest(list, heights) {
    var best = pack(list, heights, 6);
    if (best.pages.length > 2) {
      var lastFill = best.useds[best.useds.length - 1] / AVAIL;
      if (lastFill < 0.30) {
        [2, 0].forEach(function (g) {
          var t = pack(list, heights, g);
          if (t.pages.length < best.pages.length) best = t;
        });
      }
    }
    return best.pages;
  }

  function sheet(inner, cls) {
    return '<div class="sheet-slot"><article class="sheet ' + (cls || '') + '">' + inner + '</article></div>';
  }

  /* ---------- نسخ مكتوبة بالكامل (وارد من الطالب) ---------- */
  function docTable(rows) {
    if (!rows || !rows.length) return '';
    var head = rows[0], body = rows.slice(1);
    var th = head.map(function (c) { return '<th>' + e(c) + '</th>'; }).join('');
    var tr = body.map(function (r) {
      return '<tr>' + r.map(function (c) {
        return c ? '<td>' + e(c) + '</td>' : '<td class="blank"></td>';
      }).join('') + '</tr>';
    }).join('');
    return '<table class="d-table"><thead><tr>' + th + '</tr></thead><tbody>' + tr + '</tbody></table>';
  }
  function docBlocks(doc, B, toc) {
    var n = 0, started = false, i = 0;
    while (i < doc.length) {
      var b = doc[i];
      if (!started) {
        if (b.t !== 'h1') { i++; continue; }
        started = true;
        B.push({ html: '<p class="d-p"><b>' + e(b.x) + '</b></p>', kind: 'p' });
        i++; continue;
      }
      if (b.t === 'h1') {
        n++; toc.push({ n: n, title: b.x, id: 'dv' + n });
        B.push({ html: h1(n, b.x, 'dv' + n), kind: 'h1', id: 'dv' + n });
      } else if (b.t === 'h2') {
        B.push({ html: h2s(b.x), kind: 'h2' });
      } else if (b.t === 'li') {
        var items = [];
        while (i < doc.length && doc[i].t === 'li') { items.push(doc[i].x); i++; }
        B.push({ html: ul(items), kind: 'list' });
        continue;
      } else if (b.t === 'table') {
        B.push({ html: docTable(b.rows), kind: 'table' });
      } else {
        B.push({ html: p(b.x), kind: 'p' });
      }
      i++;
    }
    return n;
  }
  function renderDocVariant(ctx, R, doc) {
    var B = [], toc = [];
    docBlocks(doc, B, toc);
    var heights = measure(B);
    var pages = packBest(B, heights);
    var pageOf = {};
    pages.forEach(function (pg, pi) {
      pg.forEach(function (bi) { if (B[bi].id && pageOf[B[bi].id] == null) pageOf[B[bi].id] = pi + 1; });
    });
    var total = pages.length + 1;
    var out = [sheet(cover(ctx), 'cover-sheet')];
    var tocHtml = '<div class="run"><span>' + e(ctx.team.name || '') + '</span><span>فهرس المحتويات</span></div>' +
      '<h2 class="d-h1 toc-h">فهرس المحتويات</h2><div class="toc">' +
      toc.map(function (t) {
        return '<div class="toc-row"><span class="toc-t"><b>' + t.n + '.</b> ' + e(t.title) + '</span>' +
          '<span class="toc-d"></span><span class="toc-p">' + (pageOf[t.id] ? pageOf[t.id] + 1 : '') + '</span></div>';
      }).join('') + '</div>';
    out.push(sheet(tocHtml + '<div class="run-foot">صفحة 1 من ' + total + '</div>', 'toc-sheet'));
    pages.forEach(function (pg, pi) {
      var body = pg.map(function (bi) { return B[bi].html; }).join('');
      var head = '<div class="run"><span>' + e(ctx.team.name || '') + '</span><span>' + e(R.title) + '</span></div>';
      var foot = '<div class="run-foot">صفحة ' + (pi + 2) + ' من ' + total + '</div>';
      out.push(sheet(head + '<div class="dbody">' + body + '</div>' + foot));
    });
    window.__docPages = out.length;
    window.__variantKey = 'doc' + (parseInt((ctx.team || {}).variant, 10) || 1);
    return out.join('');
  }

  window.renderResearch = function (ctx) {
    var R = ctx.research;
    if (!R) return '';
    var __vi = parseInt((ctx.team || {}).variant, 10) || 1;
    if (R.docs && R.docs.length && __vi >= 2 && R.docs[__vi - 2]) return renderDocVariant(ctx, R, R.docs[__vi - 2]);
    var ALL = window.RESEARCH._defaults || {};
    ctx.def = ALL[ctx.subjectKey || ctx.subject.id] || {};
    var built = blocks(ctx);
    var B = built.B, toc = built.toc, n = built.n;
    n = studentBlocks(ctx, B, toc, n);
    tailBlocks(ctx, B, toc, n);

    var heights = measure(B);
    var pages = packBest(B, heights);
    var pageOf = {};
    pages.forEach(function (pg, pi) {
      pg.forEach(function (bi) { if (B[bi].id && pageOf[B[bi].id] == null) pageOf[B[bi].id] = pi + 1; });
    });

    var total = pages.length + 1;
    var out = [sheet(cover(ctx), 'cover-sheet')];

    var tocHtml = '<div class="run"><span>' + e(ctx.team.name || '') + '</span><span>فهرس المحتويات</span></div>' +
      '<h2 class="d-h1 toc-h">فهرس المحتويات</h2><div class="toc">' +
      toc.map(function (t) {
        return '<div class="toc-row">' +
          '<span class="toc-t"><b>' + t.n + '.</b> ' + e(t.title) + '</span>' +
          '<span class="toc-d"></span><span class="toc-p">' + (pageOf[t.id] ? pageOf[t.id] + 1 : '') + '</span></div>';
      }).join('') + '</div>';
    out.push(sheet(tocHtml + '<div class="run-foot">صفحة 1 من ' + total + '</div>', 'toc-sheet'));

    pages.forEach(function (pg, pi) {
      var body = pg.map(function (bi) { return B[bi].html; }).join('');
      var head = '<div class="run"><span>' + e(ctx.team.name || '') + '</span><span>' + e(R.title) + '</span></div>';
      var foot = '<div class="run-foot">صفحة ' + (pi + 2) + ' من ' + total + '</div>';
      out.push(sheet(head + '<div class="dbody">' + body + '</div>' + foot));
    });

    window.__docPages = out.length;
    try { window.__variantKey = (ctx.V || {}).key || ''; } catch (e) {}
    return out.join('');
  };
})();
