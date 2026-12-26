import type { FlagshipCase, ProfileData } from '../types';

export interface MessageState {
  taskType: string;
  caseSlug: string;
}

const TASK_LABELS: Record<string, string> = {
  site: 'сайт или каталог',
  bot: 'бота или ИИ-инструмент',
  app: 'приложение (Android / Windows)',
  prototype: 'прототип или промо-видео',
};

export function normalizeTelegramUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const handle = trimmed.replace(/^@/, '');
  return `https://t.me/${handle}`;
}

export function buildFirstMessage(
  state: MessageState,
  flagships: FlagshipCase[],
  profile: ProfileData,
): string {
  const parts: string[] = [`Здравствуйте, ${profile.shortName}!`];
  const taskLabel = TASK_LABELS[state.taskType];
  const matchedCase = flagships.find((c) => c.slug === state.caseSlug);

  if (taskLabel) {
    parts.push(`Нужно обсудить ${taskLabel}.`);
  } else {
    parts.push('Хочу обсудить задачу.');
  }

  if (matchedCase) {
    parts.push(`Из ваших работ ближе всего кейс «${matchedCase.title}».`);
  }

  parts.push('Кратко опишу задачу ниже:');
  return parts.join(' ');
}

export function buildTelegramDraftUrl(telegramRaw: string, text: string): string {
  const base = normalizeTelegramUrl(telegramRaw);
  if (!base) return '';
  const url = new URL(base);
  url.searchParams.set('text', text);
  return url.toString();
}
