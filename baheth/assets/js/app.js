'use strict';
/* بحث البكالوريا — v0.1  |  static, no build, no server */
(function () {
  var D = window.PROJECTS;
  var KEY = 'bk_state_v1';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var screen = $('#screen'), bar = $('#bar'), dotsEl = $('#dots'), labelEl = $('#barLabel');
  var toastEl = $('#toast');

  var STEPS = [
    { id: 'track',   label: 'المسار' },
    { id: 'spec',    label: 'التخصص' },
    { id: 'subject', label: 'المادة' },
    { id: 'project', label: 'المشروع' },
    { id: 'team',    label: 'الفريق' },
    { id: 'students',label: 'الطلاب' },
    { id: 'result',  label: 'البحث' }
  ];

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function iso(d) { return d.toISOString().slice(0, 10); }
  function todayISO() { return iso(new Date()); }
  function addDays(isoStr, n) {
    var d = new Date(isoStr + 'T12:00:00');
    if (isNaN(d)) d = new Date();
    d.setDate(d.getDate() + n);
    return iso(d);
  }
  function fmtDate(isoStr) {
    if (!isoStr) return '';
    var p = String(isoStr).split('-');
    if (p.length !== 3) return isoStr;
    return p[0] + '/' + p[1] + '/' + p[2];
  }
  function toast(msg) {
    toastEl.textContent = msg; toastEl.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.hidden = true; }, 2600);
  }
  function track() { return D.tracks.find(function (t) { return t.id === state.track; }); }
  function spec() { var t = track(); return t && t.specs.find(function (s) { return s.id === state.spec; }); }
  function subject() { return state.subject ? D.subjects[state.subject] : null; }
  function project() {
    var s = subject(); if (!s || !state.project) return null;
    return s.projects.find(function (p) { return p.id === state.project; });
  }


  /* ---------- تحميل ملف مشروع واحد عند فتحه ---------- */
  var __chunkLoaded = {};
  function hasDoc(pid) { return !!(window.RESEARCH_MANIFEST || {})[pid]; }
  function loadProject(pid) {
    return new Promise(function (resolve, reject) {
      if ((window.RESEARCH || {})[pid]) return resolve(true);
      var file = (window.RESEARCH_MANIFEST || {})[pid];
      if (!file) return reject(new Error('no chunk for ' + pid));
      if (__chunkLoaded[file]) return resolve(true);
      var sc = document.createElement('script');
      sc.src = 'data/' + file;
      sc.async = true;
      sc.onload = function () { __chunkLoaded[file] = 1; resolve(true); };
      sc.onerror = function () { reject(new Error('failed ' + file)); };
      document.head.appendChild(sc);
    });
  }

  /* ---------- state ---------- */
  function blank() {
    return {
      step: 'hero', track: null, spec: null, subject: null, project: null,
      team: { name: '', school: '', admin: '', teacher: '', start: todayISO(), deadline: addDays(todayISO(), 42), variant: 1 },
      students: [ { name: '', angle: 0 }, { name: '', angle: 1 }, { name: '', angle: 2 }, { name: '', angle: 3 } ]
    };
  }
  var state = blank();
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) { var saved = JSON.parse(raw); if (saved && saved.team) state = saved; }
  } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  /* ---------- navigation ---------- */
  var history_ = [];
  function go(step, opts) {
    opts = opts || {};
    if (!opts.replace && state.step && state.step !== step) history_.push(state.step);
    state.step = step; save();
    render();
    window.scrollTo(0, 0);
  }
  function back() {
    if (EDIT) { leaveEdit(); return; }
    var prev = history_.pop();
    if (!prev) prev = 'hero';
    state.step = prev; save(); render(); window.scrollTo(0, 0);
  }
  function home() {
    history_ = []; state = blank(); render(); save(); window.scrollTo(0, 0);
  }

  /* ---------- وضع التعديل السريع ---------- */
  var EDIT = null, EDIT_FROM = null;
  function startEdit(which) { EDIT = which; EDIT_FROM = null; go(which); }
  function leaveEdit() {
    var from = EDIT_FROM;
    EDIT = null; EDIT_FROM = null;
    if (from === 'submit') { location.href = 'submit.html'; return; }
    if (state.project && project()) { go('result'); } else { go('project'); }
  }

  function paintBar() {
    var i = STEPS.findIndex(function (s) { return s.id === state.step; });
    if (state.step === 'hero' || i < 0) { bar.hidden = true; return; }
    bar.hidden = false;
    dotsEl.innerHTML = STEPS.map(function (s, k) {
      return '<i class="' + (k <= i ? 'on' : '') + '"></i>';
    }).join('');
    labelEl.textContent = (EDIT ? 'تعديل · ' : 'خطوة ' + (i + 1) + ' من ' + STEPS.length + ' · ') + STEPS[i].label;
  }

  /* ---------- screens ---------- */
  function vHero() {
    return '' +
      '<section class="hero">' +
        '<div class="hero-bg"></div><div class="hero-shade"></div>' +
        '<div class="hero-in">' +
          '<div class="pill"><b></b> الصف الثاني الثانوي · نظام البكالوريا</div>' +
          '<div class="ribbon">تحدّي البكالوريا <span></span></div>' +
          '<h1>بحثك كامل<br><em>وجاهز للطباعة</em></h1>' +
          '<p class="lead">اختار مسارك ومادتك ومشروعك، اكتب أسامي الفريق، وخد بحث كامل بغلاف ومقدمة وإطار نظري ومصادر — مظبوط على أسماء فريقك ومدرستك.</p>' +
          '<div class="actions"><button class="btn primary lg" data-act="start">يلا نبدأ</button></div>' +
          '<div class="hero-foot">من غير تسجيل · جاهز في دقايق · تنزّله PDF</div>' +
        '</div>' +
      '</section>';
  }

  function vTrack() {
    return '<div class="head"><div class="kicker">الخطوة 1</div>' +
      '<h2>انت في أي مسار؟</h2>' +
      '<p>المسار بيحدد المواد التخصصية اللي هتختار منها.</p></div>' +
      '<div class="list">' + D.tracks.map(function (t, i) {
        return '<button class="card" data-act="track" data-val="' + t.id + '">' +
          '<span class="badge' + (i % 2 ? ' amber' : '') + '">' + (i + 1) + '</span>' +
          '<span class="txt"><span class="ttl">' + esc(t.name) + '</span>' +
          '<span class="sub">' + esc(t.tagline) + '</span></span>' +
          '<span class="go">' + chev() + '</span></button>';
      }).join('') + '</div>';
  }

  function vSpec() {
    var t = track();
    return '<div class="head"><div class="kicker">الخطوة 2</div>' +
      '<h2>تخصصك في ' + esc(t.name) + '؟</h2>' +
      '<p>ده المادة الرابعة اللي هتبقى معاك جنب عربي وإنجليزي وتاريخ.</p></div>' +
      '<div class="list">' + t.specs.map(function (s) {
        var sj = D.subjects[s.subject];
        return '<button class="card" data-act="spec" data-val="' + s.id + '">' +
          '<span class="badge">' + esc(sj.letter) + '</span>' +
          '<span class="txt"><span class="ttl">' + esc(s.name) + '</span>' +
          '<span class="sub">' + esc(sj.name) + ' · ' + (sj.projects.length || 'لسه') + ' مشروع متاح</span></span>' +
          '<span class="go">' + chev() + '</span></button>';
      }).join('') + '</div>';
  }

  function vSubject() {
    var sp = spec(), t = track();
    var ids = D.shared.concat([sp.subject]);
    return '<div class="head"><div class="kicker">الخطوة 3</div>' +
      '<h2>بتعمل بحثك في أي مادة؟</h2>' +
      '<p>كل طالب بيعمل 4 بحوث، واحد في كل مادة. اختار المادة اللي بتشتغل عليها دلوقتي.</p></div>' +
      '<div class="list">' + ids.map(function (id) {
        var sj = D.subjects[id];
        var n = sj.projects.length;
        return '<button class="card" data-act="subject" data-val="' + id + '">' +
          '<span class="badge">' + esc(sj.letter) + '</span>' +
          '<span class="txt"><span class="ttl">' + esc(sj.name) +
            (n ? '' : '<span class="tag soon">قريبًا</span>') + '</span>' +
          '<span class="sub">' + (n ? n + ' مشروع جاهز' : 'المشاريع لسه مش موصولة') + '</span></span>' +
          '<span class="go">' + chev() + '</span></button>';
      }).join('') + '</div>' +
      '<div class="notice">مسارات البكالوريا: عربي وإنجليزي وتاريخ مشتركة بين كل المسارات، وكل مسار بيضيف مادة تخصصية. يعني 4 مواد و4 بحوث لكل طالب.</div>';
  }

  function vProject() {
    var sj = subject();
    var ready = sj.projects.filter(function (p) { return hasDoc(p.id); }).length;
    var head = '<div class="head"><div class="kicker">الخطوة 4 · ' + esc(sj.name) + '</div>' +
      '<h2>اختاروا مشروعكم</h2>' +
      '<p>' + (ready ? 'المشاريع المعلَّمة «بحث كامل» بتطلع بحث جاهز للطباعة. الباقي لسه بيتكتب.' :
        'قايمة مشاريع المادة دي موجودة، والبحوث الكاملة لسه بتتكتب.') + '</p></div>';
    if (!sj.projects.length) {
      return head +
        '<div class="empty"><h3>مشاريع ' + esc(sj.name) + ' لسه مش موصولة</h3>' +
        '<p>' + esc(sj.note || '') + '</p></div>' +
        '<div class="actions"><button class="btn" data-act="back">رجوع</button>' +
        '<button class="btn primary" data-act="subject">مادة تانية</button></div>';
    }
    return head + '<div class="list">' + sj.projects.map(function (p, i) {
      var isReady = hasDoc(p.id);
      return '<button class="card" data-act="' + (isReady ? 'project' : 'soon') + '" data-val="' + p.id + '"' +
        (isReady ? '' : ' aria-disabled="true"') + '>' +
        '<span class="badge' + (i % 2 ? ' amber' : '') + '">' + (i + 1) + '</span>' +
        '<span class="txt"><span class="ttl">' + esc(p.title) +
          (isReady ? '<span class="tag">بحث كامل</span>' : '<span class="tag soon">قريبًا</span>') + '</span>' +
        '<span class="sub">' + esc(p.question) + '</span></span>' +
        (isReady ? '<span class="go">' + chev() + '</span>' : '') + '</button>';
    }).join('') + '</div>' +
      '<div class="notice">' + (ready ? 'البحث الكامل متاح دلوقتي لمشروع «التحول الرقمي والهوية» في العربي. باقي المشاريع بتتكتب بنفس الطريقة.' :
        'مفيش بحث كامل في المادة دي لسه. جرّب مادة اللغة العربية ← مشروع التحول الرقمي والهوية.') + '</div>';
  }

  function chev() {
    return '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  function vTeam() {
    var p = project(), sj = subject();
    var tm = state.team;
    return '<div class="head"><div class="kicker">' + (EDIT === 'team' ? 'تعديل بيانات الفريق' : 'الخطوة 5') + '</div>' +
      '<h2>بيانات الفريق</h2>' +
      '<p>دي البيانات اللي بتتكتب مرة واحدة لكل الفريق في أول صفحة من الورقة.</p></div>' +
      '<div class="sum"><b><i>المادة</i>' + esc(sj.name) + '</b><b><i>المشروع</i>' + esc(p.title) + '</b></div>' +
      '<div class="form">' +
        fld('team.name', 'اسم المجموعة البحثية', 'مثال: فريق النيل الرقمي', tm.name, 'text') +
        fld('team.school', 'المدرسة', 'اسم المدرسة', tm.school, 'text') +
        fld('team.admin', 'الإدارة التعليمية', 'مثال: إدارة شبرا الخيمة', tm.admin, 'text') +
        fld('team.teacher', 'اسم المعلم / المشرف', 'اسم المدرس المسؤول', tm.teacher, 'text') +
        '<div class="two">' +
          fld('team.start', 'تاريخ بدء المشروع', '', tm.start, 'date') +
          fld('team.deadline', 'الموعد النهائي للتسليم', '', tm.deadline, 'date') +
        '</div>' +
        '<div class="fld"><label>نسخة البحث <span>رقم من 1 لـ 6</span></label>' +
          '<div class="chip-row">' + [1, 2, 3, 4, 5, 6].map(function (n) {
            return '<button class="chip' + ((tm.variant || 1) === n ? ' on' : '') + '" data-act="variant" data-val="' + n + '">' + n + '</button>';
          }).join('') + '</div>' +
          '<div class="hint">كل رقم بيدي بحث مختلف لنفس المشروع. اختار رقم مختلف لكل فريق في المدرسة عشان الورق ما يتكررش.</div>' +
        '</div>' +
        '<div class="fld"><label>عدد أعضاء الفريق <span>من 3 لـ 5</span></label>' +
          '<div class="chip-row">' + [3, 4, 5].map(function (n) {
            return '<button class="chip' + (state.students.length === n ? ' on' : '') + '" data-act="size" data-val="' + n + '">' + n + ' طلاب</button>';
          }).join('') + '</div>' +
          '<div class="hint">لو زوّدت العدد هتظهر خانة طالب جديدة في الخطوة اللي بعدها.</div>' +
        '</div>' +
      '</div>' +
      (EDIT === 'team'
        ? '<div class="notice">بتعدّل بيانات فريق محفوظ. كل تغيير بيتحفظ أول ما تكتبه، ودوس «حفظ والرجوع» ترجع للبحث.</div>' +
          '<div class="actions"><button class="btn" data-act="back">رجوع</button>' +
          '<button class="btn primary" data-act="saveTeam">حفظ والرجوع</button></div>'
        : '<div class="actions"><button class="btn" data-act="back">رجوع</button>' +
          '<button class="btn primary" data-act="toStudents">الطلاب</button></div>');
  }

  function fld(bind, label, ph, val, type) {
    return '<div class="fld"><label>' + label + '</label>' +
      '<input data-bind="' + bind + '" type="' + type + '" value="' + esc(val || '') + '" placeholder="' + esc(ph || '') + '"></div>';
  }

  function anglesOf(p) {
    var R = (window.RESEARCH || {})[p.id];
    return (R && R.angles) ? R.angles : p.angles;
  }

  function vStudents() {
    var p = project();
    var ANG = anglesOf(p);
    var opts = function (sel) {
      return ANG.map(function (a, i) {
        return '<option value="' + i + '"' + (i === sel ? ' selected' : '') + '>السؤال ' + (i + 1) + ' · ' + esc(a.label) + '</option>';
      }).join('');
    };
    return '<div class="head"><div class="kicker">' + (EDIT === 'students' ? 'تعديل الطلاب والأسئلة' : 'الخطوة 6') + '</div>' +
      '<h2>الطلاب والأسئلة الفرعية</h2>' +
      '<p>كل طالب بياخد سؤال فرعي واحد من الخمسة. حاولوا متكرروش نفس السؤال.</p></div>' +
      '<div class="list">' + state.students.map(function (s, i) {
        return '<div class="stu"><div class="n">' + (i + 1) + '</div><div class="body">' +
          '<input data-bind="students.' + i + '.name" value="' + esc(s.name) + '" placeholder="اسم الطالب ' + (i + 1) + '">' +
          '<input class="seat" data-bind="students.' + i + '.seat" inputmode="numeric" value="' + esc(s.seat || (i + 1)) + '" placeholder="رقم الجلوس">' +
          '<select data-bind="students.' + i + '.angle">' + opts(s.angle) + '</select>' +
          '</div></div>';
      }).join('') + '</div>' +
      '<div class="notice"><b>الأسئلة الفرعية للمشروع:</b><br>' +
        ANG.map(function (a, i) { return (i + 1) + '. ' + esc(a.q); }).join('<br>') + '</div>' +
      (EDIT === 'students'
        ? '<div class="notice">بتعدّل أسماء الطلاب والأسئلة الفرعية. كل تغيير بيتحفظ أول ما تكتبه، ودوس «حفظ والرجوع» ترجع للبحث.</div>' +
          '<div class="actions"><button class="btn" data-act="back">رجوع</button>' +
          '<button class="btn primary" data-act="saveStudents">حفظ والرجوع</button></div>'
        : '<div class="actions"><button class="btn" data-act="back">رجوع</button>' +
          '<button class="btn primary" data-act="finish">طلّع الورقة</button></div>');
  }

  function vResult() {
    var p = project(), sj = subject(), t = track();
    var R = (window.RESEARCH || {})[p.id];
    if (!R) {
      return '<div class="head"><div class="kicker">البحث</div><h2>البحث الكامل لسه مش مكتوب</h2>' +
        '<p>المشروع ده موجود في القايمة، لكن نص البحث بتاعه لسه بيتكتب. النسخة الحالية فيها بحث كامل لمشروع «التحول الرقمي والهوية».</p></div>' +
        '<div class="actions"><button class="btn" data-act="back">رجوع</button></div>';
    }
    var html = window.renderResearch({
      research: R, team: state.team, students: state.students,
      subject: sj, subjectKey: state.subject, track: t, spec: spec()
    });
    var pages = window.__docPages || 0;
    return '<div class="res-head"><div class="kicker">جاهز · ' + pages + ' صفحات</div>' +
      '<h2>البحث جاهز</h2>' +
      '<p>غلاف وفهرس ومقدمة وإطار نظري ودراسات سابقة وقسم لكل طالب ومصادر وسجل مساهمة. اضغط «طباعة / PDF» وحوّله لملف من متصفح الموبايل.</p></div>' +
      '<div class="res-actions">' +
        '<button class="btn primary" data-act="print">حفظ PDF كامل</button>' +
        '<button class="btn" data-act="fillmode">تعبئة الجداول</button>' +
        '<button class="btn" data-act="clearall">مسح كل الخانات</button>' +
        '<button class="btn" data-act="edit">تعديل بيانات الفريق</button>' +
        '<button class="btn" data-act="editStudents">تعديل الطلاب والأسئلة</button>' +
        '<button class="btn" data-act="review">المراجعة والتسليم</button>' +
        '<button class="btn" data-act="newteam">فريق جديد</button>' +
      '</div>' +
      '<div class="sheets" id="sheets">' + html + '</div>' +
      '<div class="notice hint-print" style="margin-top:16px">على الكمبيوتر: اختار «Save as PDF»، حجم الورق A4، والهوامش None. الجداول الفاضية هي خانة النتائج بتاعتكم — بتتملى من بياناتكم.</div>';
  }

  function render() {
    if (state.step === 'result' && state.project && !((window.RESEARCH || {})[state.project])) {
      paintBar();
      screen.className = 'screen pad-top';
      screen.innerHTML = '<div class="head"><div class="kicker">البحث</div><h2>بيتم تحميل البحث…</h2>' +
        '<p>بننزّل ملف المشروع ده بس، عشان الصفحة تفتح بسرعة على الموبايل.</p></div>';
      loadProject(state.project).then(function () {
        if ((window.RESEARCH || {})[state.project]) render();
        else throw new Error('chunk did not register');
      }).catch(function () {
        screen.innerHTML = '<div class="head"><h2>مش قدرنا نحمّل البحث</h2>' +
          '<p>اتأكد إن النت شغال وجرّب تحدّث الصفحة.</p></div>';
      });
      return;
    }
    var map = { hero: vHero, track: vTrack, spec: vSpec, subject: vSubject, project: vProject, team: vTeam, students: vStudents, result: vResult };
    screen.className = 'screen' + (state.step === 'hero' ? '' : ' pad-top');
    screen.innerHTML = (map[state.step] || vHero)();
    paintBar();
    if (state.step === 'result') {
      fitSheets();
      if (window.FILL) { window.FILL.enhance(screen, state.project, state.team.variant); window.FILL.attachSessions(); }
    }
  }

  function fitSheets() {
    var wrap = $('#sheets'); if (!wrap) return;
    var w = wrap.clientWidth || 320;
    var s = Math.min(1, w / 793.7);
    wrap.style.setProperty('--s', s.toFixed(4));
    var slots = wrap.querySelectorAll('.sheet-slot');
    for (var i = 0; i < slots.length; i++) slots[i].style.height = (297 * 3.7795 * s) + 'px';
  }
  window.addEventListener('resize', function () { if (state.step === 'result') fitSheets(); });

  /* ---------- events ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]'); if (!t) return;
    var act = t.dataset.act, val = t.dataset.val;
    if (act === 'start') { go('track'); }
    else if (act === 'track') { state.track = val; state.spec = null; state.subject = null; state.project = null; go('spec'); }
    else if (act === 'spec') { state.spec = val; state.subject = null; state.project = null; go('subject'); }
    else if (act === 'subject') { state.subject = val; state.project = null; go('project'); }
    else if (act === 'project') {
      state.project = val;
      loadProject(val).catch(function () {});
      go('team');
    }
    else if (act === 'soon') { toast('البحث الكامل للمشروع ده لسه بيتكتب'); }
    else if (act === 'variant') {
      state.team.variant = parseInt(val, 10) || 1;
      save(); render();
    }
    else if (act === 'size') {
      var n = parseInt(val, 10);
      while (state.students.length < n) state.students.push({ name: '', angle: state.students.length % 5 });
      while (state.students.length > n) state.students.pop();
      save(); render();
    }
    else if (act === 'toStudents') {
      var tm = state.team;
      if (!tm.name || !tm.school || !tm.teacher) { toast('كمّل اسم المجموعة والمدرسة واسم المعلم'); return; }
      if (!tm.start || !tm.deadline) { toast('حدّد تاريخ البدء والموعد النهائي'); return; }
      go('students');
    }
    else if (act === 'finish') {
      var missing = state.students.filter(function (s) { return !s.name.trim(); });
      if (missing.length) { toast('اكتب أسماء كل الطلاب'); return; }
      var seen = {}, dup = false;
      state.students.forEach(function (s) { if (seen[s.angle]) dup = true; seen[s.angle] = 1; });
      if (dup) { toast('كل طالب لازم ياخد سؤال فرعي مختلف'); return; }
      go('result');
    }
    else if (act === 'back') { back(); }
    else if (act === 'home') { home(); }
    else if (act === 'edit') { startEdit('team'); }
    else if (act === 'editStudents') { startEdit('students'); }
    else if (act === 'saveTeam' || act === 'saveStudents') { leaveEdit(); }
    else if (act === 'print') { window.print(); }
    else if (act === 'fillmode') { if (window.FILL) window.FILL.open(state.project, state.team.variant); }
    else if (act === 'closefill') { if (window.FILL) window.FILL.close(); }
    else if (act === 'clearall') {
      if (window.confirm('هل تمسح كل الأرقام اللي كتبتوها في جداول البحث ده؟')) { if (window.FILL) window.FILL.clearAll(); }
    }
    else if (act === 'review') { location.href = 'submit.html'; }
    else if (act === 'newteam') {
      if (window.confirm('فريق جديد؟ ده هيمسح بيانات الفريق وكل الأرقام من المتصفح.')) { if (window.FILL) window.FILL.resetTeam(); }
    }
    else if (act === 'json') { downloadJSON(); }
    else if (act === 'zoom') { $('#sheets').classList.toggle('zoom'); fitSheets(); }
  });

  document.addEventListener('input', function (e) {
    var el = e.target.closest('[data-bind]'); if (!el) return;
    var path = el.dataset.bind.split('.');
    var o = state;
    for (var i = 0; i < path.length - 1; i++) o = o[path[i]];
    o[path[path.length - 1]] = el.value;
    save();
  });
  document.addEventListener('change', function (e) {
    var el = e.target.closest('select[data-bind]'); if (!el) return;
    var path = el.dataset.bind.split('.');
    var o = state;
    for (var i = 0; i < path.length - 1; i++) o = o[path[i]];
    o[path[path.length - 1]] = parseInt(el.value, 10);
    save();
  });
  $('#backBtn').addEventListener('click', back);
  $('#homeBtn').addEventListener('click', home);

  function downloadJSON() {
    var data = {
      version: D.meta.version, generated: new Date().toISOString(),
      track: track() && track().name, specialisation: spec() && spec().name,
      subject: subject() && subject().name, project: project() && project().title,
      mainQuestion: project() && project().question,
      team: state.team,
      students: state.students.map(function (s, i) {
        var A = anglesOf(project())[s.angle] || {};
        return { name: s.name, angle: A.label || '', subQuestion: A.q || '' };
      })
    };
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'baheth-' + (state.team.name || 'team').replace(/\s+/g, '-') + '.json';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    toast('نزّل ملف البيانات');
  }

  /* ---------- demo / deep link ---------- */
  var q = new URLSearchParams(location.search);
  var demo = q.get('demo');
  if (demo && window.SAMPLE) {
    state = (demo === 'form-ar' && window.SAMPLE_AR) ? window.SAMPLE_AR() : window.SAMPLE();
    if (demo === 'track') state.step = 'track';
    if (demo === 'spec') state.step = 'spec';
    if (demo === 'subject') state.step = 'subject';
    if (demo === 'projects') state.step = 'project';
    if (demo === 'team') state.step = 'team';
    if (demo === 'students') state.step = 'students';
    if (q.get('p')) {
      state.project = q.get('p');
      /* لو المشروع مش من المادة الافتراضية، نلاقي مادته الحقيقية */
      var allSub = (window.PROJECTS || {}).subjects || {};
      Object.keys(allSub).forEach(function (k) {
        (allSub[k].projects || []).forEach(function (pr) {
          if (pr.id === state.project) state.subject = k;
        });
      });
    }
    if (q.get('v')) state.team.variant = parseInt(q.get('v'), 10) || 1;
    if (q.get('n')) state.students = state.students.slice(0, parseInt(q.get('n'), 10) || 4);
    if (demo === 'form' || demo === 'result' || demo === 'form-ar') state.step = 'result';
  }
  var editParam = q.get('edit');
  if ((editParam === 'team' || editParam === 'students') && state.project && project()) {
    EDIT = editParam;
    EDIT_FROM = q.get('from') === 'submit' ? 'submit' : null;
    state.step = editParam;
  }
  try { window.__seedExtra = ''; } catch (e) { window.__seedExtra = ''; }
  var __autoPrint = q.get('print') === '1';
  function boot() {
    if (__autoPrint && state.project) state.step = 'result';
    render();
    window.__state = state;
    if (__autoPrint && state.step === 'result') setTimeout(function () { window.print(); }, 900);
  }
  /* القياس لازم يحصل بعد تحميل الخط، وإلا الصفحات تطلع ناقصة */
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(boot).catch(boot);
  } else {
    boot();
  }
})();
