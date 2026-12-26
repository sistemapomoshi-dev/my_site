import type { FlagshipCase } from '../types';
import { buildDeepLinkHash, buildShareableUrl } from './deep-link';

export interface LightboxPayload {
  items: Array<{ src: string; label: string; alt: string }>;
  index: number;
}

export interface DeckPlayerCallbacks {
  onWantSimilar: (slug: string) => void;
  onOpenLightbox: (payload: LightboxPayload) => void;
  onNotify: (message: string) => void;
  onTheaterChange: (active: boolean) => void;
}

type UiMode = 'screens' | 'prototype' | 'video';

interface DeckController {
  slug: string;
  el: HTMLElement;
  goToSlide: (index: number) => void;
  exitTheater: () => void;
  isTheater: () => boolean;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function badgeClass(tone: FlagshipCase['badgeTone']): string {
  if (tone === 'ok') return 'badge badge-ok';
  if (tone === 'accent') return 'badge badge-accent';
  return 'badge';
}

export function createDeckPlayer(
  item: FlagshipCase,
  callbacks: DeckPlayerCallbacks,
): DeckController {
  let slideIndex = 0;
  let screenIndex = 0;
  let uiMode: UiMode = 'screens';
  let protoDevice: 'desktop' | 'mobile' = 'desktop';
  let theater = false;
  let protoLoadTimer: number | undefined;

  const el = document.createElement('article');
  el.className = 'case-deck';
  el.id = `case-${item.slug}`;
  el.dataset.slug = item.slug;
  el.dataset.category = item.category;
  el.setAttribute('aria-label', `Презентация проекта ${item.title}`);

  const stage = document.createElement('div');
  stage.className = 'deck-stage';

  // Touch swipe inside deck (disabled while interacting with live prototype or video scrubber)
  let touchStartX = 0;
  let touchStartY = 0;
  stage.addEventListener(
    'touchstart',
    (e) => {
      if ((uiMode === 'prototype' || uiMode === 'video') && slideIndex === 2) return;
      const t = e.changedTouches[0];
      if (!t) return;
      touchStartX = t.clientX;
      touchStartY = t.clientY;
    },
    { passive: true },
  );
  stage.addEventListener(
    'touchend',
    (e) => {
      if ((uiMode === 'prototype' || uiMode === 'video') && slideIndex === 2) return;
      const t = e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - touchStartX;
      const dy = t.clientY - touchStartY;
      if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0 && slideIndex < item.slides.length - 1) goToSlide(slideIndex + 1);
        if (dx > 0 && slideIndex > 0) goToSlide(slideIndex - 1);
      }
    },
    { passive: true },
  );

  function renderSlideContent(): void {
    window.clearTimeout(protoLoadTimer);
    protoLoadTimer = undefined;
    const slide = item.slides[slideIndex];
    const hasHeroScreen = slide.id === 'summary' && item.screens[0];

    if (slide.id === 'summary') {
      const first = item.screens[0];
      const screenHtml = first ? renderSingleFrame(first, item.liveLabel || item.title) : '';
      const protoShortcut = item.prototype
        ? `<button type="button" class="btn btn-primary btn-sm" data-open-proto>Открыть живой прототип</button>`
        : '';
      const liveShortcut = item.liveUrl
        ? `<a class="btn btn-secondary btn-sm" href="${escapeHtml(item.liveUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.liveLabel || 'Открыть сайт')} ↗</a>`
        : '';

      stage.innerHTML = `
        <div class="slide-layout ${hasHeroScreen ? 'has-media' : ''}">
          <div>
            <div class="slide-chapter-label">${escapeHtml(slide.chapter)} · ${escapeHtml(item.categoryLabel)}</div>
            <h4 class="slide-heading">${escapeHtml(slide.heading)}</h4>
            <p class="slide-body">${escapeHtml(slide.body)}</p>
            ${
              slide.points?.length
                ? `<ul class="slide-points">${slide.points.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ul>`
                : ''
            }
            <div class="slide-facts-strip">
              ${item.facts.map((f) => `<div class="fact-box">${escapeHtml(f)}</div>`).join('')}
            </div>
            ${
              protoShortcut || liveShortcut
                ? `<div class="slide-actions-inline">${protoShortcut}${liveShortcut}</div>`
                : ''
            }
          </div>
          ${screenHtml ? `<div class="preview-well">${screenHtml}</div>` : ''}
        </div>
      `;
    } else if (slide.id === 'ui') {
      const canProto = Boolean(item.prototype);
      const canVideo = Boolean(item.video);
      const modeSwitch =
        canProto || canVideo
          ? `<div class="segmented" role="tablist" aria-label="Режим просмотра">
              <button type="button" class="seg-btn ${uiMode === 'screens' ? 'is-active' : ''}" data-mode="screens" role="tab" aria-selected="${uiMode === 'screens'}">Скриншоты (${item.screens.length})</button>
              ${
                canProto
                  ? `<button type="button" class="seg-btn ${uiMode === 'prototype' ? 'is-active' : ''}" data-mode="prototype" role="tab" aria-selected="${uiMode === 'prototype'}">Живой прототип</button>`
                  : ''
              }
              ${
                canVideo
                  ? `<button type="button" class="seg-btn ${uiMode === 'video' ? 'is-active' : ''}" data-mode="video" role="tab" aria-selected="${uiMode === 'video'}">Промо-видео</button>`
                  : ''
              }
            </div>`
          : '';

      let mediaArea = '';
      if (uiMode === 'prototype' && item.prototype) {
        mediaArea = `
          <div class="proto-shell">
            <div class="proto-bar">
              <span><strong>${escapeHtml(item.prototype.label)}</strong> · демо-режим (отправка форм отключена)</span>
              <div class="deck-tools">
                <button type="button" class="icon-btn" data-proto-device="desktop" aria-pressed="${protoDevice === 'desktop'}">Десктоп</button>
                <button type="button" class="icon-btn" data-proto-device="mobile" aria-pressed="${protoDevice === 'mobile'}">390px</button>
                <button type="button" class="icon-btn" data-toggle-theater>${theater ? 'Выйти' : 'Во весь экран'}</button>
                <button type="button" class="icon-btn" data-mode="screens">К скриншотам</button>
              </div>
            </div>
            <div class="proto-stage ${protoDevice === 'mobile' ? 'is-mobile' : ''}">
              <div class="proto-loading" data-proto-loading>Загрузка прототипа…</div>
              <iframe
                class="proto-iframe"
                title="${escapeHtml(item.prototype.label)}"
                src="${escapeHtml(item.prototype.path)}"
                sandbox="allow-scripts allow-forms allow-same-origin"
                loading="lazy"
                data-proto-iframe
              ></iframe>
            </div>
          </div>
        `;
      } else if (uiMode === 'video' && item.video) {
        mediaArea = `
          <div class="video-wrap">
            <video controls preload="none" poster="${escapeHtml(item.video.poster)}" playsinline>
              <source src="${escapeHtml(item.video.src)}" type="video/mp4" />
              Ваш браузер не поддерживает воспроизведение видео.
            </video>
          </div>
        `;
      } else {
        const current = item.screens[screenIndex] || item.screens[0];
        mediaArea = `
          <div class="preview-well">
            ${current ? renderSingleFrame(current, `${item.liveLabel || item.title} · ${current.label}`) : ''}
            <div class="screen-tabs" role="tablist" aria-label="Экраны проекта ${escapeHtml(item.title)}">
              ${item.screens
                .map(
                  (s, idx) =>
                    `<button type="button" class="screen-tab ${idx === screenIndex ? 'is-active' : ''}" data-screen="${idx}" role="tab" aria-selected="${idx === screenIndex}">${escapeHtml(s.label)}</button>`,
                )
                .join('')}
            </div>
          </div>
        `;
      }

      stage.innerHTML = `
        <div>
          <div class="ui-toolbar">
            <div>
              <div class="slide-chapter-label">${escapeHtml(slide.chapter)}</div>
              <h4 class="slide-heading" style="margin-bottom:4px">${escapeHtml(slide.heading)}</h4>
              <p class="slide-body" style="margin-bottom:0">${escapeHtml(slide.body)}</p>
            </div>
            ${modeSwitch}
          </div>
          ${mediaArea}
        </div>
      `;

      // Bind prototype iframe loading & fallback state
      const iframe = stage.querySelector<HTMLIFrameElement>('[data-proto-iframe]');
      const loadingEl = stage.querySelector<HTMLElement>('[data-proto-loading]');
      if (iframe && loadingEl) {
        protoLoadTimer = window.setTimeout(() => {
          loadingEl.textContent = 'Если прототип не открылся, переключитесь на скриншоты.';
        }, 6500);
        iframe.addEventListener('load', () => {
          window.clearTimeout(protoLoadTimer);
          protoLoadTimer = undefined;
          loadingEl.hidden = true;
        });
        iframe.addEventListener('error', () => {
          window.clearTimeout(protoLoadTimer);
          protoLoadTimer = undefined;
          loadingEl.textContent = 'Не удалось загрузить прототип — посмотрите скриншоты.';
        });
      }
    } else if (slide.id === 'result') {
      const liveBtn = item.liveUrl
        ? `<a class="btn btn-secondary" href="${escapeHtml(item.liveUrl)}" target="_blank" rel="noopener noreferrer">Открыть ${escapeHtml(item.liveLabel || 'сайт')} ↗</a>`
        : '';
      const protoBtn = item.prototype
        ? `<button type="button" class="btn btn-secondary" data-open-proto>Покликать прототип</button>`
        : '';
      stage.innerHTML = `
        <div class="slide-layout">
          <div>
            <div class="slide-chapter-label">${escapeHtml(slide.chapter)}</div>
            <h4 class="slide-heading">${escapeHtml(slide.heading)}</h4>
            <p class="slide-body">${escapeHtml(slide.body)}</p>
            ${
              slide.points?.length
                ? `<ul class="slide-points">${slide.points.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ul>`
                : ''
            }
            <div class="slide-actions-inline">
              <button type="button" class="btn btn-primary" data-want-similar>Хочу похожее решение</button>
              ${liveBtn}
              ${protoBtn}
            </div>
          </div>
        </div>
      `;
    } else {
      stage.innerHTML = `
        <div class="slide-layout">
          <div>
            <div class="slide-chapter-label">${escapeHtml(slide.chapter)}</div>
            <h4 class="slide-heading">${escapeHtml(slide.heading)}</h4>
            <p class="slide-body">${escapeHtml(slide.body)}</p>
            ${
              slide.points?.length
                ? `<ul class="slide-points">${slide.points.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ul>`
                : ''
            }
          </div>
        </div>
      `;
    }

    bindStageControls();
  }

  function renderSingleFrame(
    screen: FlagshipCase['screens'][number],
    caption: string,
  ): string {
    const imgHtml = `
      <button type="button" class="shot-trigger" data-zoom-screen aria-label="Увеличить скриншот: ${escapeHtml(screen.label)}">
        <img src="${escapeHtml(screen.src)}" alt="${escapeHtml(screen.alt)}" loading="lazy" />
        <span class="shot-zoom-hint">Увеличить</span>
      </button>
    `;

    if (screen.device === 'phone') {
      return `<div class="phone-frame">${imgHtml}</div>`;
    }

    return `
      <div class="browser-frame">
        <div class="browser-bar" aria-hidden="true">
          <span class="browser-dot"></span>
          <span class="browser-dot"></span>
          <span class="browser-dot"></span>
          <span class="browser-url">${escapeHtml(caption)}</span>
        </div>
        ${imgHtml}
      </div>
    `;
  }

  function bindStageControls(): void {
    stage.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.mode as UiMode;
        if (next) {
          uiMode = next;
          renderSlideContent();
        }
      });
    });

    stage.querySelectorAll<HTMLButtonElement>('[data-open-proto]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiMode = 'prototype';
        goToSlide(2);
      });
    });

    stage.querySelectorAll<HTMLButtonElement>('[data-screen]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number.parseInt(btn.dataset.screen || '0', 10);
        if (Number.isFinite(idx)) {
          screenIndex = idx;
          renderSlideContent();
        }
      });
    });

    stage.querySelectorAll<HTMLButtonElement>('[data-proto-device]').forEach((btn) => {
      btn.addEventListener('click', () => {
        protoDevice = btn.dataset.protoDevice === 'mobile' ? 'mobile' : 'desktop';
        const protoStage = stage.querySelector<HTMLElement>('.proto-stage');
        if (protoStage) {
          protoStage.classList.toggle('is-mobile', protoDevice === 'mobile');
        }
        stage.querySelectorAll<HTMLButtonElement>('[data-proto-device]').forEach((b) => {
          b.setAttribute('aria-pressed', String(b.dataset.protoDevice === protoDevice));
        });
      });
    });

    stage.querySelectorAll<HTMLButtonElement>('[data-toggle-theater]').forEach((btn) => {
      btn.addEventListener('click', () => toggleTheater());
    });

    stage.querySelectorAll<HTMLButtonElement>('[data-zoom-screen]').forEach((btn) => {
      btn.addEventListener('click', () => {
        callbacks.onOpenLightbox({
          items: item.screens.map((s) => ({ src: s.src, label: `${item.title} — ${s.label}`, alt: s.alt })),
          index: slideIndex === 0 ? 0 : screenIndex,
        });
      });
    });

    stage.querySelector<HTMLButtonElement>('[data-want-similar]')?.addEventListener('click', () => {
      if (theater) exitTheater();
      callbacks.onWantSimilar(item.slug);
    });
  }

  function updateChrome(): void {
    el.querySelectorAll<HTMLButtonElement>('[data-chapter]').forEach((btn, idx) => {
      const active = idx === slideIndex;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    const bar = el.querySelector<HTMLElement>('.deck-progress-bar');
    if (bar) bar.style.width = `${((slideIndex + 1) / item.slides.length) * 100}%`;
    const counter = el.querySelector<HTMLElement>('.deck-counter');
    if (counter) counter.textContent = `${slideIndex + 1} / ${item.slides.length}`;
    const prevBtn = el.querySelector<HTMLButtonElement>('[data-prev]');
    const nextBtn = el.querySelector<HTMLButtonElement>('[data-next]');
    if (prevBtn) prevBtn.disabled = slideIndex === 0;
    if (nextBtn) nextBtn.disabled = slideIndex === item.slides.length - 1;
    const theaterBtn = el.querySelector<HTMLButtonElement>('[data-head-theater]');
    if (theaterBtn) {
      theaterBtn.textContent = theater ? 'Закрыть' : 'Во весь экран';
      theaterBtn.setAttribute('aria-pressed', String(theater));
    }
    const inlineTheaterBtn = stage.querySelector<HTMLButtonElement>('[data-toggle-theater]');
    if (inlineTheaterBtn) {
      inlineTheaterBtn.textContent = theater ? 'Выйти' : 'Во весь экран';
    }
  }

  function goToSlide(index: number): void {
    slideIndex = Math.max(0, Math.min(item.slides.length - 1, index));
    renderSlideContent();
    updateChrome();
  }

  function toggleTheater(): void {
    theater = !theater;
    el.classList.toggle('is-theater', theater);
    callbacks.onTheaterChange(theater);
    updateChrome();
  }

  function exitTheater(): void {
    if (!theater) return;
    theater = false;
    el.classList.remove('is-theater');
    callbacks.onTheaterChange(false);
    updateChrome();
  }

  // Render shell
  el.innerHTML = `
    <div class="deck-head">
      <div class="deck-head-top">
        <div class="deck-title-group">
          <div class="deck-badges">
            <span class="${badgeClass(item.badgeTone)}">${escapeHtml(item.badge)}</span>
            <span class="badge">${escapeHtml(item.categoryLabel)}</span>
            ${item.prototype ? `<span class="badge badge-accent">Есть живой прототип</span>` : ''}
          </div>
          <h3 class="deck-title">${escapeHtml(item.title)}</h3>
          <p class="deck-subtitle">${escapeHtml(item.subtitle)}</p>
        </div>
        <div class="deck-tools">
          <button type="button" class="icon-btn" data-copy-link title="Скопировать ссылку на этот слайд">Ссылка</button>
          <button type="button" class="icon-btn" data-head-theater aria-pressed="false" title="Полноэкранный режим (клавиша F)">Во весь экран</button>
        </div>
      </div>
      <div class="chapter-tabs" role="tablist" aria-label="Главы презентации ${escapeHtml(item.title)}">
        ${item.slides
          .map(
            (s, idx) =>
              `<button type="button" class="chapter-tab" data-chapter="${idx}" role="tab">${escapeHtml(s.chapter)}</button>`,
          )
          .join('')}
      </div>
    </div>
    <div class="deck-progress" aria-hidden="true"><div class="deck-progress-bar"></div></div>
    <div class="deck-stage-slot"></div>
    <div class="deck-foot">
      <button type="button" class="btn btn-ghost btn-sm" data-prev>← Назад</button>
      <span class="deck-counter">1 / ${item.slides.length}</span>
      <button type="button" class="btn btn-secondary btn-sm" data-next>Дальше →</button>
    </div>
  `;

  el.querySelector('.deck-stage-slot')?.replaceWith(stage);

  el.querySelectorAll<HTMLButtonElement>('[data-chapter]').forEach((btn, idx) => {
    btn.addEventListener('click', () => goToSlide(idx));
  });
  el.querySelector<HTMLButtonElement>('[data-prev]')?.addEventListener('click', () => goToSlide(slideIndex - 1));
  el.querySelector<HTMLButtonElement>('[data-next]')?.addEventListener('click', () => goToSlide(slideIndex + 1));
  el.querySelector<HTMLButtonElement>('[data-head-theater]')?.addEventListener('click', toggleTheater);

  el.querySelector<HTMLButtonElement>('[data-copy-link]')?.addEventListener('click', async () => {
    const shareUrl = buildShareableUrl(window.location.href, item.slug, slideIndex);
    try {
      await navigator.clipboard.writeText(shareUrl);
      callbacks.onNotify(`Ссылка скопирована: ${buildDeepLinkHash(item.slug, slideIndex)}`);
    } catch {
      window.location.hash = buildDeepLinkHash(item.slug, slideIndex);
      callbacks.onNotify('Ссылка добавлена в адресную строку');
    }
  });

  // Keyboard navigation when focused inside deck or in Theater Mode
  el.tabIndex = -1;
  el.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goToSlide(slideIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goToSlide(slideIndex - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      goToSlide(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      goToSlide(item.slides.length - 1);
    } else if (e.key.toLowerCase() === 'f') {
      e.preventDefault();
      toggleTheater();
    } else if (e.key === 'Escape' && theater) {
      e.preventDefault();
      exitTheater();
    }
  });

  renderSlideContent();
  updateChrome();

  return {
    slug: item.slug,
    el,
    goToSlide,
    exitTheater,
    isTheater: () => theater,
  };
}
