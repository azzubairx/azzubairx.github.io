/* ============================================================
   إدارة النمط (فاتح / داكن) — تتبع إعداد الجهاز تلقائيًا
   القيم المخزنة: auto (الافتراضي) | light | dark
   ============================================================ */
(function () {
  'use strict';

  /* وجود هذا الصنف يعني أن JavaScript يعمل؛ تُبنى عليه حركات الظهور،
     فلا يختفي المحتوى إذا تعطّل السكربت. */
  document.documentElement.classList.add('js');

  var STORAGE_KEY = 'theme-mode';
  var root = document.documentElement;
  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
  var mode = readMode();

  function readMode() {
    try {
      var stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'auto' || stored === 'light' || stored === 'dark') { return stored; }
    } catch (error) { /* التخزين غير متاح */ }
    return 'auto';
  }

  function systemTheme() {
    return media && media.matches ? 'light' : 'dark';
  }

  function activeTheme() {
    return mode === 'auto' ? systemTheme() : mode;
  }

  function applyTheme() {
    root.setAttribute('data-theme-mode', mode);
    root.setAttribute('data-theme', activeTheme());
  }

  function storeMode(value) {
    try { localStorage.setItem(STORAGE_KEY, value); } catch (error) { /* تجاهل */ }
  }

  function labels() {
    var isArabic = (root.lang || '').toLowerCase().indexOf('ar') === 0;

    if (isArabic) {
      return {
        auto: {
          icon: 'fas fa-circle-half-stroke',
          text: 'النمط التلقائي، يتبع إعداد الجهاز. اضغط للتبديل إلى ' +
            (systemTheme() === 'light' ? 'الوضع الليلي' : 'الوضع النهاري')
        },
        light: {
          icon: 'fas fa-sun',
          text: 'الوضع النهاري. اضغط للتبديل إلى الوضع الليلي'
        },
        dark: {
          icon: 'fas fa-moon',
          text: 'الوضع الليلي. اضغط للعودة إلى النمط التلقائي'
        }
      };
    }

    return {
      auto: {
        icon: 'fas fa-circle-half-stroke',
        text: 'Automatic theme, follows your device. Click to switch to ' +
          (systemTheme() === 'light' ? 'dark mode' : 'light mode')
      },
      light: {
        icon: 'fas fa-sun',
        text: 'Light mode. Click to switch to dark mode'
      },
      dark: {
        icon: 'fas fa-moon',
        text: 'Dark mode. Click to return to the automatic theme'
      }
    };
  }

  function syncButton() {
    var button = document.getElementById('themeToggle');
    if (!button) { return; }
    var info = labels()[mode];
    button.setAttribute('aria-label', info.text);
    button.setAttribute('title', info.text);
    var icon = button.querySelector('i');
    if (icon) { icon.className = info.icon; }
  }

  function nextMode() {
    if (mode === 'auto') { return systemTheme() === 'light' ? 'dark' : 'light'; }
    return mode === 'light' ? 'dark' : 'auto';
  }

  function handleSystemChange() {
    if (mode !== 'auto') { return; }
    applyTheme();
    syncButton();
  }

  applyTheme();

  if (media) {
    if (media.addEventListener) {
      media.addEventListener('change', handleSystemChange);
    } else if (media.addListener) {
      media.addListener(handleSystemChange);
    }
  }

  function init() {
    var button = document.getElementById('themeToggle');
    if (button) {
      syncButton();
      button.addEventListener('click', function () {
        mode = nextMode();
        storeMode(mode);
        applyTheme();
        syncButton();
      });
    }
    markCurrentPage();
  }

  /* وسم الصفحة الحالية للقارئ الصوتي وللنمط البصري، مع قبول الروابط
     الممتدة (.html) والروابط النظيفة على حد سواء. */
  function normalizePath(value) {
    var path = value.replace(/index\.html$/, '').replace(/\.html$/, '').replace(/\/+$/, '');
    return path === '' ? '/' : path;
  }

  function markCurrentPage() {
    var links = document.querySelectorAll('.nav-links a[href]');
    if (!links.length) { return; }
    var current = normalizePath(window.location.pathname);
    Array.prototype.forEach.call(links, function (link) {
      if (normalizePath(link.getAttribute('href')) === current) {
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/* تسجيل Service Worker لتخزين الأصول الثابتة طويل الأمد مع إبقاء HTML حديثًا. */
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js').catch(function () {});
  });
}
