export interface DeepLinkState {
  caseSlug: string;
  slideIndex: number; // 0-based (0..4)
}

export const SLIDE_COUNT = 5;

export function parseDeepLink(hash: string): DeepLinkState | null {
  const raw = hash.replace(/^#/, '').trim();
  if (!raw || !raw.includes('case=')) return null;

  const params = new URLSearchParams(raw);
  const slug = (params.get('case') || '').trim().toLowerCase();
  if (!slug || !/^[a-z0-9-]+$/.test(slug)) return null;

  const slideRaw = Number.parseInt(params.get('slide') || '1', 10);
  const clamped = Number.isFinite(slideRaw)
    ? Math.min(SLIDE_COUNT, Math.max(1, slideRaw))
    : 1;

  return { caseSlug: slug, slideIndex: clamped - 1 };
}

export function buildDeepLinkHash(slug: string, slideIndex: number): string {
  const slideNum = Math.min(SLIDE_COUNT, Math.max(1, slideIndex + 1));
  return `#case=${encodeURIComponent(slug)}&slide=${slideNum}`;
}

export function buildShareableUrl(
  baseLocation: string,
  slug: string,
  slideIndex: number,
  options?: { utm?: boolean; utmParam?: string },
): string {
  const url = new URL(baseLocation);
  url.hash = buildDeepLinkHash(slug, slideIndex);
  if (options?.utm && options.utmParam) {
    const eqIdx = options.utmParam.indexOf('=');
    const k = eqIdx >= 0 ? options.utmParam.slice(0, eqIdx) : options.utmParam;
    const v = eqIdx >= 0 ? options.utmParam.slice(eqIdx + 1) : '1';
    if (k) url.searchParams.set(k, v);
  }
  return url.toString();
}
