import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import cases from '../data/cases.json';
import profile from '../data/profile.json';

const FORBIDDEN_PHRASES = [
  'в современном мире',
  'комплексный подход',
  'индивидуальный подход',
  'полный цикл',
  'инновационные решения',
  'синергия',
  'максимизация эффективности',
  'трансформация бизнеса',
  'от идеи до реализации',
  'воплощаю мечты в код',
  'повышаем конверсию',
  'команда профессионалов',
  'уникальный опыт',
  'давайте разберёмся',
  'ваш надёжный партнёр',
  'вам помочь?',
  'не знаете, с чего начать?',
  'наш менеджер перезвонит',
];

const EXCLUDED_KEYWORDS = ['text emotion analyzer', 'семейный бюджет', 'svp'];

describe('SSOT data integrity and anti-slop guard', () => {
  it('contains 6 flagships with 5 slides each and 7 compact projects', () => {
    expect(cases.flagships).toHaveLength(6);
    expect(cases.moreProjects).toHaveLength(7);

    const slugs = new Set<string>();
    for (const item of cases.flagships) {
      expect(slugs.has(item.slug)).toBe(false);
      slugs.add(item.slug);
      expect(item.slides).toHaveLength(5);
      expect(item.screens.length).toBeGreaterThanOrEqual(4);
    }
  });

  it('keeps excluded projects out of the showcase', () => {
    const serialized = JSON.stringify(cases).toLowerCase();
    for (const kw of EXCLUDED_KEYWORDS) {
      expect(serialized).not.toContain(kw);
    }
  });

  it('contains zero forbidden AI clichés in profile, case copy, and web UI copy', () => {
    const mainTs = readFileSync(resolve(__dirname, '../main.ts'), 'utf8');
    const indexHtml = readFileSync(resolve(__dirname, '../../index.html'), 'utf8');
    const serialized = `${JSON.stringify(profile)} ${JSON.stringify(cases)} ${mainTs} ${indexHtml}`.toLowerCase();
    for (const phrase of FORBIDDEN_PHRASES) {
      expect(serialized, `Found forbidden phrase: ${phrase}`).not.toContain(phrase);
    }
  });

  it('keeps profile rate and city accurate without placeholder contacts', () => {
    expect(profile.city).toBe('Ярославль');
    expect(profile.hourlyRate).toBe('2 000 ₽/час');
    const allContacts = Object.values(profile.contacts).join(' ').toLowerCase();
    expect(allContacts).not.toContain('username');
    expect(allContacts).not.toContain('example.com');
  });
});
