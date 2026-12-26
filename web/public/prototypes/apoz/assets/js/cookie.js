// Плашка о cookie и Яндекс Метрике: показываем, пока посетитель не нажал «Понятно».
// Хранилище бывает недоступно (приватный режим) — тогда плашка просто покажется снова.
(function () {
  var KEY = 'apoz-cookie-ok';
  var bar = document.querySelector('.cookie');
  if (!bar) return;
  try {
    if (localStorage.getItem(KEY)) return;
  } catch (e) {}
  bar.hidden = false;
  bar.querySelector('button').addEventListener('click', function () {
    bar.hidden = true;
    try {
      localStorage.setItem(KEY, '1');
    } catch (e) {}
  });
})();
