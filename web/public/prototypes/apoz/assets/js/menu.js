// Меню на телефоне: кнопка открывает и закрывает список разделов.
// Без JS меню показывается списком под шапкой (класс js-off на <html>).
(function () {
  document.documentElement.classList.remove('js-off');
  var btn = document.querySelector('.burger');
  var nav = document.getElementById('nav');
  if (!btn || !nav) return;

  function setOpen(open) {
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    nav.classList.toggle('open', open);
  }

  btn.addEventListener('click', function () {
    setOpen(btn.getAttribute('aria-expanded') !== 'true');
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !nav.classList.contains('open')) return;
    var focusInNav = nav.contains(document.activeElement);
    setOpen(false);
    if (focusInNav) btn.focus();
  });
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) setOpen(false);
  });
})();
