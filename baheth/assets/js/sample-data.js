'use strict';
/* بيانات تجريبية للعرض — مش بيانات مستخدم حقيقي */
(function () {
  var TEAM = {
    name: 'فريق النيل الرقمي', school: 'مدرسة الشهيد عبد المنعم رياض الثانوية',
    admin: 'إدارة شبرا الخيمة التعليمية', teacher: 'أ. هدى مصطفى',
    start: '2026-12-28', deadline: '2027-02-08'
  };
  var NAMES = ['أحمد سيد إبراهيم', 'مريم خالد فتحي', 'يوسف عمرو حسن', 'سلمى طارق عبد الله', 'كريم مصطفى عادل'];
  function build(n) {
    return {
      step: 'result', track: 'eng', spec: 'prog', subject: 'arabic', project: 'ar-digital',
      team: TEAM,
      students: NAMES.slice(0, n).map(function (nm, i) { return { name: nm, angle: i }; })
    };
  }
  window.SAMPLE = function () { return build(4); };
  window.SAMPLE_AR = function () { return build(5); };
})();
