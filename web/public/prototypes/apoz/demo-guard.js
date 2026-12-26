/* Demo guard injected inside my_site copy only. Source projects are untouched. */
(function () {
  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('__demo_guard_toast');
    if (!el) {
      el = document.createElement('div');
      el.id = '__demo_guard_toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.style.cssText = [
        'position:fixed',
        'left:50%',
        'bottom:18px',
        'transform:translateX(-50%)',
        'z-index:2147483647',
        'max-width:min(92vw,420px)',
        'padding:11px 16px',
        'border-radius:10px',
        'background:#17191C',
        'color:#F6F4EF',
        'font:500 13px/1.4 system-ui,-apple-system,sans-serif',
        'box-shadow:0 10px 28px rgba(0,0,0,.28)',
        'text-align:center',
        'pointer-events:none',
        'opacity:0',
        'transition:opacity .18s ease',
      ].join(';');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.style.opacity = '0';
    }, 3200);
  }

  document.addEventListener(
    'submit',
    function (event) {
      event.preventDefault();
      event.stopPropagation();
      showToast('Демо-прототип: отправка заявок отключена.');
    },
    true,
  );

  document.addEventListener(
    'click',
    function (event) {
      var target = event.target;
      var anchor = target && target.closest ? target.closest('a[href]') : null;
      if (!anchor) return;
      var href = (anchor.getAttribute('href') || '').trim();
      var lower = href.toLowerCase();
      if (
        lower.startsWith('tel:') ||
        lower.startsWith('mailto:') ||
        lower.startsWith('https://wa.me') ||
        lower.startsWith('https://t.me') ||
        lower.startsWith('http://wa.me') ||
        lower.startsWith('http://t.me') ||
        lower.startsWith('https://vk.me') ||
        lower.startsWith('https://max.ru')
      ) {
        event.preventDefault();
        event.stopPropagation();
        showToast('Демо-прототип: переход во внешний контакт отключён.');
      }
    },
    true,
  );
})();
