import '@fontsource/golos-text/400.css';
import '@fontsource/golos-text/500.css';
import '@fontsource/golos-text/600.css';
import '@fontsource/golos-text/700.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './styles/tokens.css';
import './styles/app.css';

import QRCode from 'qrcode';
import rawCases from './data/cases.json';
import rawProfile from './data/profile.json';
import type { CasesData, ProfileData } from './types';
import { buildVCard, downloadVCard } from './lib/vcard';

const profile = rawProfile as ProfileData;
const cases = rawCases as CasesData;

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getBaseSiteUrl(): string {
  const configured = profile.defaultBaseUrl.trim();
  if (configured) return configured.replace(/\/+$/, '');
  // Handle /qr, /qr/, and /qr/index.html cleanly even on GitHub Pages subpaths
  const current = new URL(window.location.href);
  if (current.pathname.endsWith('/index.html')) {
    current.pathname = current.pathname.slice(0, -'index.html'.length);
  } else if (!current.pathname.endsWith('/')) {
    current.pathname = `${current.pathname}/`;
  }
  const url = new URL('../', current);
  return url.toString().replace(/\/+$/, '');
}

interface QrCardOption {
  id: string;
  chip: string;
  title: string;
  subtitle: string;
  payload: string;
  displayText: string;
  isUrl: boolean;
}

const baseUrl = getBaseSiteUrl();
const utm = profile.utmEnabled ? `?${profile.utmParam}` : '';

const cards: QrCardOption[] = [
  {
    id: 'home',
    chip: 'Визитка',
    title: `${profile.name} — сайт-визитка`,
    subtitle: 'Все проекты и чем занимаюсь',
    payload: `${baseUrl}/${utm}`,
    displayText: `${baseUrl}/${utm}`,
    isUrl: true,
  },
  ...cases.flagships
    .filter((c) => c.showInQr)
    .map((c) => {
      const url = `${baseUrl}/${utm}#case=${c.slug}`;
      return {
        id: c.slug,
        chip: (c.qrTitle || c.title).split(/[\s·/]+/)[0],
        title: c.qrTitle,
        subtitle: c.qrSubtitle,
        payload: url,
        displayText: url,
        isUrl: true,
      };
    }),
  {
    id: 'vcard',
    chip: 'Контакт',
    title: 'Офлайн-контакт (vCard)',
    subtitle: 'Сохраняется в телефонную книгу без интернета',
    payload: buildVCard(profile, { baseUrl }),
    displayText: 'vCard 3.0 · UTF-8 (работает офлайн)',
    isUrl: false,
  },
];

let activeId = cards[0].id;
const root = document.getElementById('qr-app');
if (!root) throw new Error('#qr-app mount not found');

root.innerHTML = `
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="../">
        <span class="monogram" aria-hidden="true">${esc(profile.monogram)}</span>
        <span class="brand-meta">
          <span class="brand-name">${esc(profile.name)}</span>
          <span class="brand-loc">Экран QR-кодов</span>
        </span>
      </a>
      <a class="qr-pill" href="../">← На сайт</a>
    </div>
  </header>

  <main class="qr-main" id="qr-main">
    <div class="chip-row" style="justify-content:center;margin-bottom:0" id="qrTabs" role="tablist" aria-label="Выбор QR-карточки">
      ${cards
        .map(
          (card) =>
            `<button type="button" class="chip ${card.id === activeId ? 'is-active' : ''}" data-qr-id="${esc(card.id)}" role="tab" aria-selected="${card.id === activeId}">${esc(card.chip)}</button>`,
        )
        .join('')}
    </div>

    <section class="qr-plate" aria-live="polite">
      <div>
        <div class="mono" style="font-size:11.5px;color:var(--accent-text);margin-bottom:4px" id="qrCounter"></div>
        <h1 style="margin:0;font-size:21px;line-height:1.2" id="qrTitle"></h1>
        <p style="margin:4px 0 0;font-size:14px;color:var(--ink-muted)" id="qrSubtitle"></p>
      </div>
      <div class="qr-svg-wrap" id="qrSvgWrap" aria-label="QR-код для сканирования камерой"></div>
      <div class="qr-url-preview" id="qrPreview"></div>
      <div class="qr-actions">
        <button type="button" class="btn btn-primary btn-sm" id="qrCopyBtn">Копировать</button>
        <button type="button" class="btn btn-secondary btn-sm" id="qrActionBtn">Открыть</button>
      </div>
    </section>

    <p style="margin:0;text-align:center;font-size:13px;color:var(--ink-muted)">
      QR-код строится прямо в браузере без внешних сервисов. На смартфоне удобнее показывать его из Android-приложения с автояркостью.
    </p>
  </main>
  <div class="toast" id="qrToast" role="status" aria-live="polite" hidden></div>
`;

const toastEl = document.getElementById('qrToast')!;
let toastTimer: number | undefined;
function notify(msg: string): void {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl.hidden = true;
  }, 2400);
}

let renderSeq = 0;

async function renderCard(id: string): Promise<void> {
  const seq = ++renderSeq;
  const index = cards.findIndex((c) => c.id === id);
  const card = cards[index >= 0 ? index : 0];
  activeId = card.id;

  document.querySelectorAll<HTMLButtonElement>('[data-qr-id]').forEach((btn) => {
    const active = btn.dataset.qrId === card.id;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  document.getElementById('qrCounter')!.textContent = `${index + 1} / ${cards.length}`;
  document.getElementById('qrTitle')!.textContent = card.title;
  document.getElementById('qrSubtitle')!.textContent = card.subtitle;
  document.getElementById('qrPreview')!.textContent = card.displayText;

  const actionBtn = document.getElementById('qrActionBtn') as HTMLButtonElement;
  actionBtn.textContent = card.isUrl ? 'Открыть ↗' : 'Скачать .vcf';

  const wrap = document.getElementById('qrSvgWrap')!;
  try {
    const svg = await QRCode.toString(card.payload, {
      type: 'svg',
      errorCorrectionLevel: 'M',
      margin: 2,
      color: {
        dark: '#111111',
        light: '#FFFFFF',
      },
    });
    if (seq !== renderSeq) return;
    wrap.innerHTML = svg;
  } catch {
    if (seq !== renderSeq) return;
    wrap.innerHTML = '';
    notify('Не удалось построить QR-код');
  }
}

document.querySelectorAll<HTMLButtonElement>('[data-qr-id]').forEach((btn) => {
  btn.addEventListener('click', () => {
    void renderCard(btn.dataset.qrId || 'home');
  });
});

document.getElementById('qrCopyBtn')?.addEventListener('click', async () => {
  const card = cards.find((c) => c.id === activeId);
  if (!card) return;
  try {
    await navigator.clipboard.writeText(card.payload);
    notify(card.isUrl ? 'Ссылка скопирована' : 'vCard скопирован');
  } catch {
    const ta = document.createElement('textarea');
    ta.value = card.payload;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    notify(card.isUrl ? 'Ссылка скопирована' : 'vCard скопирован');
  }
});

document.getElementById('qrActionBtn')?.addEventListener('click', () => {
  const card = cards.find((c) => c.id === activeId);
  if (!card) return;
  if (card.isUrl) {
    window.open(card.payload, '_blank', 'noopener,noreferrer');
  } else {
    downloadVCard(profile, baseUrl);
    notify('Контакт сохранён');
  }
});

void renderCard(activeId);
