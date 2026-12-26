// Общая форма, членство и сотрудничество используют один обработчик.
(function () {
  document.querySelectorAll('form.form').forEach(function (form) {
    var tema = form.getAttribute('data-tema');
    var select = form.elements.tema;
    if (tema && select) select.value = tema;

    // форма сотрудничества: поле «свой статус» нужно только при «Иное»
    var status = form.elements.status;
    var inoe = form.querySelector('[data-inoe]');
    if (status && inoe) {
      var other = inoe.querySelector('input');
      var sync = function () {
        var on = status.value === 'Иное';
        inoe.hidden = !on;
        other.required = on;
        other.disabled = !on;
      };
      status.addEventListener('change', sync);
      sync();
    }

    var pending = false;
    var output = form.querySelector('.form-status');
    var button = form.querySelector('button[type="submit"]');
    form.addEventListener('submit', async function (e) {
      if (pending) { e.preventDefault(); return; }
      if (form.getAttribute('data-enabled') !== 'true') {
        e.preventDefault();
        output.textContent = 'Отправка формы станет доступна после запуска сайта. Пока напишите на info@apoz.pro или позвоните по общему телефону ассоциации.';
        return;
      }
      // Без fetch — обычный POST с HTML-страницей результата.
      if (!window.fetch) return;
      e.preventDefault();
      pending = true;
      button.disabled = true;
      form.setAttribute('aria-busy', 'true');
      output.textContent = 'Отправляем обращение…';
      var controller = window.AbortController ? new AbortController() : null;
      var timeout = controller ? setTimeout(function () { controller.abort(); }, 20000) : null;
      try {
        var response = await fetch(form.action, {
          method: 'POST', body: new FormData(form),
          headers: { Accept: 'application/json' }, credentials: 'same-origin',
          signal: controller ? controller.signal : undefined
        });
        var result = await response.json();
        if (typeof result.message !== 'string' || typeof result.ok !== 'boolean') throw new Error('Invalid response');
        output.textContent = result.message;
        if (response.ok && result.ok) {
          form.reset();
          if (tema && select) select.value = tema;
          if (status && inoe) sync();
        }
      } catch (error) {
        output.textContent = 'Не удалось получить подтверждение отправки. Данные сохранены в форме. Повторите попытку позже или напишите на info@apoz.pro.';
      } finally {
        if (timeout) clearTimeout(timeout);
        pending = false;
        button.disabled = false;
        form.removeAttribute('aria-busy');
      }
    });
  });
})();
