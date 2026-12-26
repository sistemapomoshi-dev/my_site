import type { ProfileData } from '../types';

export interface VCardOptions {
  baseUrl?: string;
  phone?: string;
  maxByteLength?: number;
}

function escapeVCard(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function buildVCard(profile: ProfileData, options: VCardOptions = {}): string {
  const lines: string[] = ['BEGIN:VCARD', 'VERSION:3.0'];

  const lastName = profile.lastName.trim();
  const firstName = profile.firstName.trim();
  const fullName = profile.name.trim() || `${firstName} ${lastName}`.trim();

  lines.push(`N;CHARSET=UTF-8:${escapeVCard(lastName)};${escapeVCard(firstName)};;;`);
  lines.push(`FN;CHARSET=UTF-8:${escapeVCard(fullName)}`);

  if (profile.role.trim()) {
    lines.push(`TITLE;CHARSET=UTF-8:${escapeVCard(profile.role.trim())}`);
  }

  const city = profile.city.trim();
  const country = profile.country.trim();
  if (city || country) {
    lines.push(`ADR;CHARSET=UTF-8:;;${escapeVCard(city)};;;;${escapeVCard(country)}`);
  }

  const phone = (options.phone ?? '').trim();
  if (phone) {
    lines.push(`TEL;TYPE=CELL:${escapeVCard(phone)}`);
  }

  const email = profile.contacts.email.trim();
  if (email) {
    lines.push(`EMAIL;TYPE=INTERNET:${escapeVCard(email)}`);
  }

  const url = normalizeUrl(options.baseUrl || profile.defaultBaseUrl || '');
  if (url) {
    lines.push(`URL:${url}`);
  }

  const notes: string[] = [];
  if (profile.contacts.telegram.trim()) notes.push(`TG: ${profile.contacts.telegram.trim()}`);
  if (profile.contacts.max.trim()) notes.push(`MAX: ${profile.contacts.max.trim()}`);
  if (profile.contacts.profi.trim()) notes.push(`Profi: ${profile.contacts.profi.trim()}`);
  if (profile.contacts.github.trim()) notes.push(`GH: ${profile.contacts.github.trim()}`);

  if (notes.length > 0) {
    lines.push(`NOTE;CHARSET=UTF-8:${escapeVCard(notes.join(' | '))}`);
  }

  lines.push('END:VCARD');
  return `${lines.join('\r\n')}\r\n`;
}

export function utf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

export function downloadVCard(profile: ProfileData, baseUrl?: string): void {
  const vcard = buildVCard(profile, { baseUrl });
  const blob = new Blob([vcard], { type: 'text/vcard;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = 'andrey-bushikhin.vcf';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}
