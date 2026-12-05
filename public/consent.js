(function () {
  var MEASUREMENT_ID = 'G-VZFF1Q1BXJ';
  var STORAGE_KEY = 'webbudget.site.consent';
  var VALID_MONTHS = 12;
  var root = document.documentElement;
  var loaded = false;
  var disabled = false;
  var videoSent = false;
  var memoryChoice = null;

  function isValidDate(date) {
    return date instanceof Date && !isNaN(date.getTime());
  }

  function readChoice() {
    var raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      return memoryChoice;
    }
    if (!raw) return memoryChoice;
    try {
      var parsed = JSON.parse(raw);
      if (!parsed || (parsed.value !== 'granted' && parsed.value !== 'denied')) return null;
      var date = new Date(parsed.date);
      if (!isValidDate(date)) return null;
      var expires = new Date(date.getTime());
      expires.setMonth(expires.getMonth() + VALID_MONTHS);
      if (expires.getTime() <= Date.now()) return null;
      return parsed.value;
    } catch (error) {
      return null;
    }
  }

  function storeChoice(value) {
    memoryChoice = value;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ value: value, date: new Date().toISOString() }));
    } catch (error) {}
  }

  function loadAnalytics() {
    if (loaded) {
      disabled = false;
      window['ga-disable-' + MEASUREMENT_ID] = false;
      window.gtag('consent', 'update', { analytics_storage: 'granted' });
      return;
    }
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
    gtag('js', new Date());
    gtag('config', MEASUREMENT_ID, { allow_google_signals: false, allow_ad_personalization_signals: false, cookie_expires: 31536000 });
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + MEASUREMENT_ID;
    document.head.appendChild(script);
  }

  function expireCookies() {
    document.cookie.split(';').forEach(function (part) {
      var name = part.split('=')[0].replace(/^\s+|\s+$/g, '');
      if (!/^_ga(_|$)/.test(name)) return;
      document.cookie = name + '=; Max-Age=0; path=/; domain=.webbudget.com.br';
      document.cookie = name + '=; Max-Age=0; path=/';
    });
  }

  function disableAnalytics() {
    if (loaded) {
      disabled = true;
      window['ga-disable-' + MEASUREMENT_ID] = true;
      window.gtag('consent', 'update', { analytics_storage: 'denied' });
    }
    expireCookies();
  }

  function sendEvent(name) {
    if (!loaded || disabled) return false;
    window.gtag('event', name);
    return true;
  }

  var saved = readChoice();
  if (saved) {
    if (saved === 'granted') loadAnalytics();
  } else {
    root.setAttribute('data-consent', 'primeira');
  }

  function init() {
    var card = document.getElementById('consent');
    var open = document.getElementById('abrirCookies');
    if (!card || !open) return;

    var choices = card.querySelectorAll('[data-consent-escolha]');
    var close = card.querySelector('[data-consent-fechar]');
    var main = document.getElementById('topo');

    function markCurrent() {
      var current = readChoice();
      Array.prototype.forEach.call(choices, function (button) {
        button.setAttribute('aria-pressed', String(current !== null && button.getAttribute('data-consent-escolha') === current));
      });
    }

    function reserve() {
      root.style.setProperty('--consent-reserva', card.offsetHeight + 24 + 'px');
    }

    function leave(reopened) {
      var hadFocus = card.contains(document.activeElement);
      root.removeAttribute('data-consent');
      if (reopened) {
        open.focus();
      } else if (main && hadFocus) {
        main.setAttribute('tabindex', '-1');
        main.focus({ preventScroll: true });
      }
    }

    function choose(value) {
      var reopened = root.getAttribute('data-consent') === 'reaberto';
      storeChoice(value);
      if (value === 'granted') loadAnalytics();
      else disableAnalytics();
      leave(reopened);
    }

    Array.prototype.forEach.call(choices, function (button) {
      button.addEventListener('click', function () {
        choose(button.getAttribute('data-consent-escolha'));
      });
    });

    open.addEventListener('click', function () {
      root.setAttribute('data-consent', 'reaberto');
      markCurrent();
      card.focus({ preventScroll: true });
    });

    if (close) {
      close.addEventListener('click', function () {
        leave(true);
      });
    }

    card.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && root.getAttribute('data-consent') === 'reaberto') leave(true);
    });

    if (typeof ResizeObserver === 'function') {
      new ResizeObserver(reserve).observe(card);
    }
    reserve();

    var video = document.querySelector('#video video');
    if (video) {
      video.addEventListener('play', function () {
        if (videoSent) return;
        if (sendEvent('video_play')) videoSent = true;
      });
    }

    Array.prototype.forEach.call(document.querySelectorAll('a[href^="https://demo.webbudget.com.br"]'), function (link) {
      link.addEventListener('click', function () {
        sendEvent('demo_click');
      });
    });

    var item = open.parentNode;
    if (item) item.hidden = false;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
