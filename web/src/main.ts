import '@fontsource/golos-text/400.css';
import '@fontsource/golos-text/500.css';
import '@fontsource/golos-text/600.css';
import '@fontsource/golos-text/700.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './styles/tokens.css';
import './styles/app.css';

import rawCases from './data/cases.json';
import rawProfile from './data/profile.json';
import type { CasesData, CategoryId, ProfileData } from './types';
import { createDeckPlayer, type LightboxPayload } from './lib/deck-player';
import { parseDeepLink } from './lib/deep-link';
import { renderRdDiagram } from './lib/diagrams';
import { buildFirstMessage, buildTelegramDraftUrl, normalizeTelegramUrl } from './lib/message-helper';
import { downloadVCard } from './lib/vcard';

const profile = rawProfile as ProfileData;
const cases = rawCases as CasesData;

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getContactEntries(): Array<{ label: string; value: string; href: string }> {
  const out: Array<{ label: string; value: string; href: string }> = [];
  const c = profile.contacts;

  if (c.telegram.trim()) {
    const href = normalizeTelegramUrl(c.telegram);
    out.push({ label: 'Telegram', value: c.telegram.replace(/^https?:\/\/t\.me\//i, '@'), href });
  }
  if (c.max.trim()) {
    const href = /^https?:\/\//i.test(c.max.trim()) ? c.max.trim() : '';
    if (href) out.push({ label: 'MAX', value: 'Открыть чат', href });
  }
  if (c.email.trim()) {
    out.push({ label: 'Email', value: c.email.trim(), href: `mailto:${c.email.trim()}` });
  }
  if (c.profi.trim() && /^https?:\/\//i.test(c.profi.trim())) {
    out.push({ label: 'Профи.ру', value: 'Профиль и отзывы', href: c.profi.trim() });
  }
  if (c.github.trim() && /^https?:\/\//i.test(c.github.trim())) {
    out.push({ label: 'GitHub', value: c.github.replace(/^https?:\/\/github\.com\//i, ''), href: c.github.trim() });
  }
  return out;
}

const fromQr = new URLSearchParams(window.location.search).get('from') === 'qr';
const contactEntries = getContactEntries();
const hasTelegram = Boolean(profile.contacts.telegram.trim());

const categoryCounts: Record<CategoryId, number> = {
  all: cases.flagships.length,
  sites: cases.flagships.filter((c) => c.category === 'sites').length,
  'ai-bots': cases.flagships.filter((c) => c.category === 'ai-bots').length,
  apps: cases.flagships.filter((c) => c.category === 'apps').length,
  video: cases.flagships.filter((c) => c.category === 'video').length,
};

const app = document.getElementById('app');
if (!app) throw new Error('#app mount not found');

app.innerHTML = `
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="#top" aria-label="${esc(profile.name)} — в начало">
        <span class="monogram" aria-hidden="true">${esc(profile.monogram)}</span>
        <span class="brand-meta">
          <span class="brand-name">${esc(profile.name)}</span>
          <span class="brand-loc">${esc(profile.city)} · ${esc(profile.timezone)}</span>
        </span>
      </a>
      <nav class="header-nav" aria-label="Разделы сайта">
        <a href="#projects">Проекты</a>
        <a href="#process">Как работаю</a>
        <a href="#about">Обо мне</a>
        <a href="#contacts">Контакты</a>
      </nav>
      <div class="header-actions">
        <a class="qr-pill" href="./qr/" aria-label="Открыть страницу с QR-кодами">QR</a>
      </div>
    </div>
  </header>

  <main id="main">
    <section class="hero" id="top">
      <div class="container">
        ${fromQr ? `<div class="hero-eyebrow"><span class="qr-welcome">Рад знакомству после встречи</span></div>` : ''}
        <h1>${esc(profile.role)}</h1>
        <p class="hero-lead">${esc(profile.summary)}</p>
        <div class="hero-meta-line">
          <span>Ориентир: <b>${esc(profile.hourlyRate)}</b></span>
          <span>Оценка после разбора задачи</span>
        </div>

        <div class="chip-row" aria-label="Быстрый фильтр по направлениям">
          ${cases.categories
            .filter((c) => c.id !== 'all')
            .map(
              (c) =>
                `<button type="button" class="chip" data-hero-filter="${c.id}">${esc(c.label)} <span class="count">${categoryCounts[c.id]}</span></button>`,
            )
            .join('')}
        </div>

        <div class="hero-ctas">
          <a class="btn btn-primary cta-main" href="#projects">Смотреть проекты (${cases.flagships.length})</a>
          <a class="btn btn-secondary" href="#contacts">${hasTelegram ? 'Написать в Telegram' : 'Написать'}</a>
          <button type="button" class="btn btn-secondary" data-download-vcard>В контакты (.vcf)</button>
        </div>

        <p class="hero-note">${esc(profile.teamNote)}</p>
      </div>
    </section>

    <section class="section" id="scenarios">
      <div class="container">
        <div class="section-head">
          <span class="section-label">Чем могу быть полезен</span>
          <h2 class="section-title">Четыре понятных сценария</h2>
        </div>
        <div class="scenarios-grid">
          <button type="button" class="scenario-card" data-scenario-filter="sites">
            <span class="scenario-idx">01 · Сайты</span>
            <h3>Сайт или каталог, который понятно объясняет и быстро грузится</h3>
            <p>От локальных услуг с калькулятором до B2B-каталога с формами под 152-ФЗ и без тяжёлых комбайнов.</p>
            <span class="scenario-link">Смотреть сайты →</span>
          </button>
          <button type="button" class="scenario-card" data-scenario-filter="ai-bots">
            <span class="scenario-idx">02 · Боты и ИИ</span>
            <h3>Бот или ИИ-инструмент, который снимает рутину</h3>
            <p>Сценарии в MAX и Telegram, голос, поиск по базе, веб-админка и автотесты вместо хрупких скриптов.</p>
            <span class="scenario-link">Смотреть кейс с ботом →</span>
          </button>
          <button type="button" class="scenario-card" data-scenario-filter="apps">
            <span class="scenario-idx">03 · Приложения</span>
            <h3>Приложение под Android или Windows, в том числе офлайн</h3>
            <p>Нативные интерфейсы без лишних зависимостей: от аудиоплеера со своим FFmpeg до рабочих кабинетов.</p>
            <span class="scenario-link">Смотреть приложения →</span>
          </button>
          <button type="button" class="scenario-card" data-scenario-filter="video">
            <span class="scenario-idx">04 · Прототипы и видео</span>
            <h3>Кликабельный прототип и промо-видео до большой разработки</h3>
            <p>Позволяют проверить логику, покликать экраны и показать идею клиентам до вложений в бэкенд.</p>
            <span class="scenario-link">Открыть прототип и видео →</span>
          </button>
        </div>
      </div>
    </section>

    <section class="section" id="projects">
      <div class="container">
        <div class="section-head with-side">
          <div>
            <span class="section-label">Проекты</span>
            <h2 class="section-title">Встроенные презентации кейсов</h2>
            <p class="section-sub">Каждую работу можно полистать по главам (свайпом или стрелками ← →), открыть во весь экран (F), а у АПОЗ и Химчистки — покликать живой прототип прямо внутри слайда.</p>
          </div>
        </div>

        <div class="chip-row" role="tablist" aria-label="Фильтр проектов">
          ${cases.categories
            .map(
              (c) =>
                `<button type="button" class="chip ${c.id === 'all' ? 'is-active' : ''}" data-filter="${c.id}" role="tab" aria-selected="${c.id === 'all'}">${esc(c.label)} <span class="count">${categoryCounts[c.id]}</span></button>`,
            )
            .join('')}
        </div>

        <div class="decks-list" id="decksList"></div>
      </div>
    </section>

    <section class="section" id="more">
      <div class="container">
        <div class="section-head">
          <span class="section-label">Ещё проекты и R&amp;D</span>
          <h2 class="section-title">Дополнительные работы и внутренние утилиты</h2>
          <p class="section-sub">Компактный обзор, чтобы показать ширину задач без перегруза ленты.</p>
        </div>
        <div class="more-grid" id="moreGrid"></div>
      </div>
    </section>

    <section class="section" id="process">
      <div class="container">
        <div class="section-head">
          <span class="section-label">Как я работаю</span>
          <h2 class="section-title">Четыре шага без чёрного ящика</h2>
        </div>

        <div class="steps-grid">
          <div class="step-card">
            <div class="step-num">01</div>
            <h3>Разбор задачи</h3>
            <p>Созваниваемся или переписываемся. Предлагаю план, этапы и ориентир по срокам (ставка ${esc(profile.hourlyRate)}).</p>
          </div>
          <div class="step-card">
            <div class="step-num">02</div>
            <h3>План и прототип</h3>
            <p>Сначала собираю кликабельный прототип или схему, чтобы договориться об экранах до дорогой разработки.</p>
          </div>
          <div class="step-card">
            <div class="step-num">03</div>
            <h3>Сборка с проверками</h3>
            <p>Перед запуском прогоняю автотесты и показываю рабочую версию на тестовом стенде, а не на живых клиентах.</p>
          </div>
          <div class="step-card">
            <div class="step-num">04</div>
            <h3>Передача вам</h3>
            <p>Код, репозитории, домены и доступы полностью переходят к вам — без привязки к одному разработчику.</p>
          </div>
        </div>

        <div class="split-info">
          <div class="info-panel">
            <h3>Команда под задачу</h3>
            <p>${esc(profile.teamNote)} На небольшие и средние задачи лишние посредники не нужны — вы общаетесь напрямую с тем, кто пишет код.</p>
          </div>
          <div class="info-panel">
            <h3>Честные границы</h3>
            <p>Не делаю спам, накрутки и серые схемы. Не обещаю «магический рост продаж» без опоры на продукт и трафик. Если задачу проще и дешевле закрыть готовым сервисом без разработки — скажу об этом сразу.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="section" id="about">
      <div class="container">
        <div class="section-head" style="margin-bottom:12px">
          <span class="section-label">Обо мне</span>
          <h2 class="section-title">${esc(profile.name)}</h2>
        </div>
        <p class="section-sub" style="font-size:16.5px;line-height:1.62;color:var(--ink)">
          Живу в Ярославле, работаю по московскому времени. Делаю сайты, ботов, приложения и ИИ-инструменты для реального бизнеса и специалистов — так, чтобы результатом можно было пользоваться каждый день, спокойно передавать его другим разработчикам и не бояться обновлений. Люблю ясные тексты, предсказуемые сроки и рабочие прототипы вместо длинных презентаций с обещаниями.
        </p>
      </div>
    </section>

    <section class="section" id="contacts" style="border-bottom:0">
      <div class="container">
        <div class="section-head">
          <span class="section-label">Контакты</span>
          <h2 class="section-title">Опишите задачу в двух словах</h2>
          <p class="section-sub">Предложу понятный план, вилку по срокам и честно скажу, если проще решить без разработки. Телефон в открытом доступе не публикую.</p>
        </div>

        <div class="contacts-layout">
          <div class="contact-links">
            ${contactEntries
              .map(
                (entry) => `
                  <a class="contact-item" href="${esc(entry.href)}" target="_blank" rel="noopener noreferrer">
                    <span>${esc(entry.label)}</span>
                    <span>${esc(entry.value)} ↗</span>
                  </a>`,
              )
              .join('')}
            ${
              contactEntries.length === 0
                ? `<div class="contacts-pending">Прямые ссылки на мессенджеры, почту, Профи.ру и GitHub скоро появятся здесь. Пока можно собрать черновик сообщения справа и скопировать его в один клик.</div>`
                : ''
            }
            <button type="button" class="btn btn-secondary" data-download-vcard style="justify-content:space-between">
              <span>Сохранить контакт (.vcf)</span>
              <span class="mono" style="font-size:12px;color:var(--ink-muted)">vCard 3.0</span>
            </button>
          </div>

          <div class="helper-card">
            <p class="helper-group-label">Что нужно сделать (необязательно)</p>
            <div class="chip-row" style="margin-bottom:14px">
              <button type="button" class="chip" data-msg-task="site">Сайт</button>
              <button type="button" class="chip" data-msg-task="bot">Бот / ИИ</button>
              <button type="button" class="chip" data-msg-task="app">Приложение</button>
              <button type="button" class="chip" data-msg-task="prototype">Прототип / видео</button>
            </div>

            <p class="helper-group-label">Какой кейс близок (необязательно)</p>
            <div class="chip-row" style="margin-bottom:14px">
              ${cases.flagships
                .map(
                  (c) => `<button type="button" class="chip" data-msg-case="${esc(c.slug)}">${esc(c.title)}</button>`,
                )
                .join('')}
            </div>

            <label class="helper-group-label" for="msgDraft" style="display:block">Черновик первого сообщения</label>
            <textarea class="helper-preview" id="msgDraft" rows="3"></textarea>
            <div style="display:flex;flex-wrap:wrap;gap:10px">
              <button type="button" class="btn btn-primary btn-sm" id="copyMsgBtn">Скопировать текст</button>
              ${
                hasTelegram
                  ? `<a class="btn btn-secondary btn-sm" id="tgMsgLink" target="_blank" rel="noopener noreferrer">Открыть в Telegram ↗</a>`
                  : ''
              }
            </div>
          </div>
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <span>${esc(profile.name)} · ${esc(profile.city)} (${esc(profile.timezone)})</span>
      <div style="display:flex;gap:16px;align-items:center">
        <a href="./qr/">Экран QR-кодов</a>
        <a href="#top">Наверх ↑</a>
      </div>
    </div>
  </footer>

  <div class="theater-backdrop" id="theaterBackdrop" hidden></div>

  <div class="lightbox" id="lightbox" role="dialog" aria-modal="true" aria-label="Просмотр скриншота" hidden>
    <img class="lightbox-img" id="lightboxImg" alt="" />
    <div class="lightbox-bar">
      <button type="button" class="btn btn-secondary btn-sm" id="lbPrev">←</button>
      <span id="lbCaption" class="mono"></span>
      <button type="button" class="btn btn-secondary btn-sm" id="lbNext">→</button>
      <button type="button" class="btn btn-primary btn-sm" id="lbClose">Закрыть</button>
    </div>
  </div>

  <div class="toast" id="toast" role="status" aria-live="polite" hidden></div>
`;

// ── Toast helper ──
let toastTimer: number | undefined;
const toastEl = document.getElementById('toast')!;
function notify(msg: string): void {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl.hidden = true;
  }, 2600);
}

// ── Lightbox ──
const lightboxEl = document.getElementById('lightbox')!;
const lbImg = document.getElementById('lightboxImg') as HTMLImageElement;
const lbCaption = document.getElementById('lbCaption')!;
const lbPrev = document.getElementById('lbPrev') as HTMLButtonElement;
const lbNext = document.getElementById('lbNext') as HTMLButtonElement;
const lbClose = document.getElementById('lbClose') as HTMLButtonElement;
let lbState: LightboxPayload | null = null;
let lastFocusedBeforeLb: HTMLElement | null = null;

function renderLightbox(): void {
  if (!lbState) return;
  const item = lbState.items[lbState.index];
  if (!item) return;
  lbImg.src = item.src;
  lbImg.alt = item.alt;
  lbCaption.textContent = `${item.label} (${lbState.index + 1}/${lbState.items.length})`;
  lbPrev.disabled = lbState.items.length <= 1;
  lbNext.disabled = lbState.items.length <= 1;
}

function openLightbox(payload: LightboxPayload): void {
  lastFocusedBeforeLb = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  lbState = payload;
  lightboxEl.hidden = false;
  document.body.style.overflow = 'hidden';
  renderLightbox();
  lbClose.focus();
}

function closeLightbox(): void {
  lbState = null;
  lightboxEl.hidden = true;
  const anyTheater = deckControllers.some((d) => d.isTheater());
  if (!anyTheater) document.body.style.overflow = '';
  lastFocusedBeforeLb?.focus();
}

lbPrev.addEventListener('click', () => {
  if (!lbState) return;
  lbState.index = (lbState.index - 1 + lbState.items.length) % lbState.items.length;
  renderLightbox();
});
lbNext.addEventListener('click', () => {
  if (!lbState) return;
  lbState.index = (lbState.index + 1) % lbState.items.length;
  renderLightbox();
});
lbClose.addEventListener('click', closeLightbox);
lightboxEl.addEventListener('click', (e) => {
  if (e.target === lightboxEl) closeLightbox();
});

// ── Theater backdrop ──
const theaterBackdrop = document.getElementById('theaterBackdrop')!;
theaterBackdrop.addEventListener('click', () => {
  deckControllers.forEach((d) => d.exitTheater());
});

// ── Flagship Decks ──
const decksList = document.getElementById('decksList')!;
const deckControllers = cases.flagships.map((item) => {
  const controller = createDeckPlayer(item, {
    onWantSimilar: (slug) => {
      msgState.caseSlug = slug;
      syncMessageHelper();
      document.getElementById('contacts')?.scrollIntoView({ behavior: 'smooth' });
      notify(`Подставил кейс «${item.title}» в черновик сообщения`);
    },
    onOpenLightbox: openLightbox,
    onNotify: notify,
    onTheaterChange: () => {
      const active = deckControllers.some((d) => d.isTheater());
      theaterBackdrop.hidden = !active;
      document.body.style.overflow = active || !lightboxEl.hidden ? 'hidden' : '';
    },
  });
  decksList.appendChild(controller.el);
  return controller;
});

// ── More projects & R&D ──
const moreGrid = document.getElementById('moreGrid')!;
cases.moreProjects.forEach((proj) => {
  const card = document.createElement('article');
  card.className = 'more-card';
  card.dataset.category = proj.category;

  const hasGallery = proj.gallery.length > 0;
  const mediaHtml = hasGallery
    ? `<button type="button" class="more-thumb" data-gallery="${esc(proj.slug)}" aria-label="Открыть скриншоты: ${esc(proj.title)}">
        <img src="${esc(proj.gallery[0].src)}" alt="${esc(proj.gallery[0].alt)}" loading="lazy" />
      </button>`
    : `<div class="more-diagram">${renderRdDiagram(proj.diagram)}</div>`;

  card.innerHTML = `
    ${mediaHtml}
    <div class="more-body">
      <span class="mono" style="font-size:11px;color:var(--accent-text)">${esc(proj.categoryLabel)}</span>
      <h3>${esc(proj.title)}</h3>
      <p style="color:var(--ink);font-weight:500">${esc(proj.subtitle)}</p>
      <p>${esc(proj.description)}</p>
      <div class="more-tags">
        ${proj.tags.map((t) => `<span class="mini-tag">${esc(t)}</span>`).join('')}
        ${
          hasGallery
            ? `<button type="button" class="mini-tag" style="cursor:pointer;border-color:var(--border-strong);color:var(--accent-text)" data-gallery="${esc(proj.slug)}">Экраны (${proj.gallery.length})</button>`
            : ''
        }
      </div>
    </div>
  `;

  card.querySelectorAll<HTMLButtonElement>('[data-gallery]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openLightbox({
        items: proj.gallery.map((g) => ({ src: g.src, label: `${proj.title} — ${g.label}`, alt: g.alt })),
        index: 0,
      });
    });
  });

  moreGrid.appendChild(card);
});

// ── Filters ──
let activeFilter: CategoryId = 'all';

function applyFilter(next: CategoryId, scrollToProjects = false): void {
  activeFilter = next;
  document.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach((btn) => {
    const isAct = btn.dataset.filter === next;
    btn.classList.toggle('is-active', isAct);
    btn.setAttribute('aria-selected', String(isAct));
  });
  deckControllers.forEach((d) => {
    d.el.hidden = next !== 'all' && d.el.dataset.category !== next;
  });
  document.querySelectorAll<HTMLElement>('.more-card').forEach((card) => {
    card.hidden = next !== 'all' && card.dataset.category !== next;
  });
  if (scrollToProjects) {
    document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
  }
}

document.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach((btn) => {
  btn.addEventListener('click', () => applyFilter((btn.dataset.filter as CategoryId) || 'all'));
});
document.querySelectorAll<HTMLButtonElement>('[data-hero-filter]').forEach((btn) => {
  btn.addEventListener('click', () => applyFilter((btn.dataset.heroFilter as CategoryId) || 'all', true));
});
document.querySelectorAll<HTMLButtonElement>('[data-scenario-filter]').forEach((btn) => {
  btn.addEventListener('click', () => applyFilter((btn.dataset.scenarioFilter as CategoryId) || 'all', true));
});

// ── Message helper ──
const msgState = { taskType: '', caseSlug: '' };
const msgDraftEl = document.getElementById('msgDraft') as HTMLTextAreaElement;
const tgMsgLink = document.getElementById('tgMsgLink') as HTMLAnchorElement | null;

function syncMessageHelper(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-msg-task]').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.msgTask === msgState.taskType);
  });
  document.querySelectorAll<HTMLButtonElement>('[data-msg-case]').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.msgCase === msgState.caseSlug);
  });
  const text = buildFirstMessage(msgState, cases.flagships, profile);
  msgDraftEl.value = text;
  if (tgMsgLink && hasTelegram) {
    tgMsgLink.href = buildTelegramDraftUrl(profile.contacts.telegram, text);
  }
}

document.querySelectorAll<HTMLButtonElement>('[data-msg-task]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const val = btn.dataset.msgTask || '';
    msgState.taskType = msgState.taskType === val ? '' : val;
    syncMessageHelper();
  });
});
document.querySelectorAll<HTMLButtonElement>('[data-msg-case]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const val = btn.dataset.msgCase || '';
    msgState.caseSlug = msgState.caseSlug === val ? '' : val;
    syncMessageHelper();
  });
});
msgDraftEl.addEventListener('input', () => {
  if (tgMsgLink && hasTelegram) {
    tgMsgLink.href = buildTelegramDraftUrl(profile.contacts.telegram, msgDraftEl.value);
  }
});
document.getElementById('copyMsgBtn')?.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(msgDraftEl.value);
    notify('Текст сообщения скопирован');
  } catch {
    msgDraftEl.select();
    document.execCommand('copy');
    notify('Текст выделен и скопирован');
  }
});
syncMessageHelper();

// ── vCard download ──
document.querySelectorAll<HTMLButtonElement>('[data-download-vcard]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const siteUrl = profile.defaultBaseUrl.trim() || window.location.origin + window.location.pathname;
    downloadVCard(profile, siteUrl);
    notify('Контакт andrey-bushikhin.vcf сохранён');
  });
});

// ── Global keyboard handling for lightbox / theater ──
document.addEventListener('keydown', (e) => {
  if (!lightboxEl.hidden) {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeLightbox();
    } else if (e.key === 'ArrowRight') {
      lbNext.click();
    } else if (e.key === 'ArrowLeft') {
      lbPrev.click();
    }
    return;
  }
  if (e.key === 'Escape') {
    deckControllers.forEach((d) => d.exitTheater());
  }
});

// ── Deep-link handling (#case=<slug>&slide=<1..5>) ──
function handleDeepLink(shouldScroll = true, instant = false): void {
  const parsed = parseDeepLink(window.location.hash);
  if (!parsed) return;
  const target = deckControllers.find((d) => d.slug === parsed.caseSlug);
  if (!target) return;

  if (activeFilter !== 'all') applyFilter('all');
  target.goToSlide(parsed.slideIndex);
  deckControllers.forEach((d) => d.el.classList.toggle('is-highlighted', d.slug === parsed.caseSlug));
  if (shouldScroll) {
    window.requestAnimationFrame(() => {
      target.el.scrollIntoView({
        behavior: instant ? ('instant' as ScrollBehavior) : 'smooth',
        block: 'start',
      });
    });
  }
}

window.addEventListener('hashchange', () => handleDeepLink(true, false));
handleDeepLink(true, true);
