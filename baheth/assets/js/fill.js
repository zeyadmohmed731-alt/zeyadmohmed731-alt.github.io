'use strict';
/* تعبئة جداول النتائج داخل الصفحة + حفظها في المتصفح + تصدير PDF.
   لا يغيّر أي نص من البحث: يحوّل خانات البيانات الفارغة إلى خانات إدخال فقط. */
(function () {
  var CELLS_KEY = 'bk_cells_v1';
  var STATE_KEY = 'bk_state_v1';
  var docKey = '', root = null;

  function load() {
    try { return JSON.parse(localStorage.getItem(CELLS_KEY) || '{}'); } catch (e) { return {}; }
  }
  function saveStore(s) {
    try { localStorage.setItem(CELLS_KEY, JSON.stringify(s)); } catch (e) {}
  }
  function get(k) {
    var s = load();
    var v = s[docKey] ? s[docKey][k] : '';
    if (v == null || v === 'undefined' || v === 'null') return '';
    return String(v);
  }
  function set(k, v) {
    v = (v == null) ? '' : String(v);
    if (v === 'undefined' || v === 'null') v = '';
    var s = load();
    if (!s[docKey]) s[docKey] = {};
    if (v === '') delete s[docKey][k]; else s[docKey][k] = v;
    saveStore(s);
  }
  function syncInputs(k, v) {
    var all = document.querySelectorAll('input[data-k="' + k + '"]');
    for (var i = 0; i < all.length; i++) if (all[i].value !== v) all[i].value = v;
  }

  function cellInput(k, wide) {
    var inp = document.createElement('input');
    inp.className = 'cell' + (wide ? ' wide' : '');
    inp.type = 'text';
    inp.setAttribute('data-k', k);
    inp.setAttribute('inputmode', 'text');
    inp.setAttribute('autocomplete', 'off');
    inp.setAttribute('aria-label', 'خانة نتيجة');
    inp.value = get(k);
    inp.addEventListener('input', function () {
      set(k, inp.value);
      syncInputs(k, inp.value);
    });
    return inp;
  }

  function enhanceTables(scope, projectId, variant) {
    docKey = projectId + '|' + (variant || 1);
    var tables = scope.querySelectorAll('.sheet .d-table');
    for (var ti = 0; ti < tables.length; ti++) {
      var tb = tables[ti];
      if (tb.getAttribute('data-fill') === '1') continue;
      tb.setAttribute('data-fill', '1');
      var rows = tb.querySelectorAll('tbody tr');
      for (var r = 0; r < rows.length; r++) {
        var cells = rows[r].children;
        for (var c = 1; c < cells.length; c++) {
          var td = cells[c];
          if (td.querySelector('input')) continue;
          var k = 't' + ti + '.r' + r + '.c' + c;
          td.classList.add('fillcell');
          td.appendChild(cellInput(k, false));
        }
      }
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tbl-clear';
      btn.textContent = 'مسح هذا الجدول';
      btn.setAttribute('data-clear-table', String(ti));
      btn.addEventListener('click', function () {
        var idx = this.getAttribute('data-clear-table');
        var inputs = scope.querySelectorAll('input[data-k^="t' + idx + '.r"]');
        for (var i = 0; i < inputs.length; i++) {
          inputs[i].value = '';
          set(inputs[i].getAttribute('data-k'), '');
        }
      });
      if (tb.parentNode) tb.parentNode.insertBefore(btn, tb);
    }
  }

  /* نسخة مكبّرة للتعبئة على الموبايل بنفس الجداول والخانات */
  function openSheetEditor(projectId, variant) {
    var host = document.getElementById('fillPanel');
    if (!host) return;
    var body = host.querySelector('.fp-body');
    body.innerHTML = '';
    var tables = document.querySelectorAll('#sheets .sheet .d-table');
    if (!tables.length) { body.innerHTML = '<p class="fp-empty">مفيش جداول في البحث ده.</p>'; }
    for (var i = 0; i < tables.length; i++) {
      var wrap = document.createElement('div');
      wrap.className = 'fp-tbl';
      var clone = tables[i].cloneNode(true);
      clone.removeAttribute('data-fill');
      var ins = clone.querySelectorAll('input');
      for (var j = 0; j < ins.length; j++) {
        var inp = ins[j];
        inp.addEventListener('input', (function (el) {
          return function () { set(el.getAttribute('data-k'), el.value); syncInputs(el.getAttribute('data-k'), el.value); };
        })(inp));
      }
      wrap.appendChild(clone);
      body.appendChild(wrap);
    }
    host.hidden = false;
    document.body.classList.add('fp-open');
  }
  function closeSheetEditor() {
    var host = document.getElementById('fillPanel');
    if (host) host.hidden = true;
    document.body.classList.remove('fp-open');
  }


  /* ---------- سجل الجلسات الست ---------- */
  var SESS_KEY = 'bk_sessions_v1';
  var SESS_DATES = ['2026-12-08', '2026-12-22', '2027-01-11', '2027-02-10', '2027-02-22', '2027-03-16'];
  function loadSessions() {
    var o = {};
    try { o = JSON.parse(localStorage.getItem(SESS_KEY) || '{}') || {}; } catch (e) { o = {}; }
    return o;
  }
  function arDigits(str) {
    return String(str).replace(/[0-9]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.charAt(+c); });
  }
  function fmtDate(iso) {
    var p = String(iso || '').split('-');
    if (p.length !== 3) return arDigits(iso || '');
    return arDigits(('0' + p[2]).slice(-2) + '/' + ('0' + p[1]).slice(-2) + '/' + p[0]);
  }
  function esc2(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function sessionsSheet() {
    var S = loadSessions();
    var rows = SESS_DATES.map(function (dt, i) {
      var r = S[i] || {};
      return '<tr><td>' + arDigits(i + 1) + '</td><td>' + esc2(fmtDate(r.date || dt)) + '</td>' +
        '<td>' + esc2(r.done || '') + '</td><td>' + esc2(r.notes || '') + '</td>' +
        '<td>' + esc2(r.next || '') + '</td><td class="blank"></td></tr>';
    }).join('');
    return '<div class="sheet-slot"><article class="sheet">' +
      '<div class="run"><span>' + esc2((window.__state && window.__state.team && window.__state.team.name) || '') + '</span><span>ملحق: سجل الجلسات</span></div>' +
      '<div class="dbody">' +
      '<h2 class="d-h1"><span class="d-num">1</span>ملحق: سجل الجلسات الست للمتابعة</h2>' +
      '<p class="d-p">تُوثَّق في هذا السجل ست جلسات متابعة مع المعلم المشرف خلال مدة تنفيذ المشروع. يُكتب في كل جلسة ما تم تنفيذه فعلًا، وملاحظات المعلم، والمهام المطلوبة قبل الجلسة التالية.</p>' +
      '<table class="d-table"><caption>سجل الجلسات — يُستكمل ويُوقّع</caption><thead><tr>' +
      '<th style="width:5%">#</th><th style="width:13%">التاريخ</th><th style="width:29%">ما تم تنفيذه</th>' +
      '<th style="width:22%">ملاحظات المعلم</th><th style="width:21%">مهام الجلسة القادمة</th><th style="width:10%">توقيع</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table>' +
      '</div><div class="run-foot">ملحق يُطبع مع البحث</div></article></div>';
  }
  function attachSessions() {
    var host = document.getElementById('sheets');
    if (!host || document.getElementById('sessSheet')) return;
    var wrap = document.createElement('div');
    wrap.id = 'sessSheet';
    wrap.innerHTML = sessionsSheet();
    host.appendChild(wrap);
  }

  window.FILL = {
    enhance: function (scope, projectId, variant) { root = scope; enhanceTables(scope, projectId, variant); },
    open: openSheetEditor,
    attachSessions: attachSessions,
    sessionsDates: function () { return SESS_DATES.slice(); },
    close: closeSheetEditor,
    clearAll: function () {
      var s = load(); delete s[docKey]; saveStore(s);
      var all = document.querySelectorAll('#sheets input.cell');
      for (var i = 0; i < all.length; i++) all[i].value = '';
      var panel = document.querySelectorAll('#fillPanel input.cell');
      for (var j = 0; j < panel.length; j++) panel[j].value = '';
    },
    resetTeam: function () {
      try {
        localStorage.removeItem(CELLS_KEY);
        localStorage.removeItem(STATE_KEY);
        localStorage.removeItem('bk_sessions_v1');
        localStorage.removeItem('bk_blanks_v1');
      } catch (e) {}
      location.href = location.pathname;
    },
    docKey: function () { return docKey; }
  };
})();
