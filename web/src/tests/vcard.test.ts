import { describe, expect, it } from 'vitest';
import { buildVCard, utf8ByteLength } from '../lib/vcard';
import type { ProfileData } from '../types';

const sampleProfile: ProfileData = {
  name: 'Андрей Бушихин',
  lastName: 'Бушихин',
  firstName: 'Андрей',
  shortName: 'Андрей',
  monogram: 'АБ',
  city: 'Ярославль',
  country: 'Россия',
  timezone: 'МСК',
  hourlyRate: '2 000 ₽/час',
  role: 'Сайты, боты, приложения',
  summary: 'Короткое описание',
  teamNote: 'Один или с партнёрами',
  defaultBaseUrl: '',
  utmEnabled: true,
  utmParam: 'from=qr',
  contacts: {
    telegram: '',
    max: '',
    email: '',
    profi: '',
    github: '',
  },
};

describe('buildVCard', () => {
  it('uses CRLF line endings and UTF-8 charset and skips empty fields', () => {
    const out = buildVCard(sampleProfile);
    expect(out).toContain('BEGIN:VCARD\r\nVERSION:3.0\r\n');
    expect(out).toContain('N;CHARSET=UTF-8:Бушихин;Андрей;;;\r\n');
    expect(out).toContain('FN;CHARSET=UTF-8:Андрей Бушихин\r\n');
    expect(out).not.toContain('EMAIL;');
    expect(out).not.toContain('TEL;');
    expect(out).not.toContain('URL:');
    expect(out.endsWith('END:VCARD\r\n')).toBe(true);
    expect(utf8ByteLength(out)).toBeLessThanOrEqual(450);
  });

  it('escapes commas and semicolons and includes populated optional fields', () => {
    const filled: ProfileData = {
      ...sampleProfile,
      role: 'Сайты; боты, приложения',
      contacts: {
        telegram: '@demo_user',
        max: '',
        email: 'hi@example.org',
        profi: '',
        github: 'https://github.com/demo',
      },
    };
    const out = buildVCard(filled, { baseUrl: 'example.org/card', phone: '+7 900 000-00-00' });
    expect(out).toContain('TITLE;CHARSET=UTF-8:Сайты\\; боты\\, приложения\r\n');
    expect(out).toContain('EMAIL;TYPE=INTERNET:hi@example.org\r\n');
    expect(out).toContain('TEL;TYPE=CELL:+7 900 000-00-00\r\n');
    expect(out).toContain('URL:https://example.org/card\r\n');
    expect(out).toContain('TG: @demo_user');
    expect(utf8ByteLength(out)).toBeLessThanOrEqual(450);
  });
});
