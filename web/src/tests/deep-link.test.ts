import { describe, expect, it } from 'vitest';
import { buildDeepLinkHash, buildShareableUrl, parseDeepLink } from '../lib/deep-link';

describe('deep-link helpers', () => {
  it('parses valid case and slide hashes', () => {
    expect(parseDeepLink('#case=apoz&slide=3')).toEqual({ caseSlug: 'apoz', slideIndex: 2 });
    expect(parseDeepLink('case=ekvilos')).toEqual({ caseSlug: 'ekvilos', slideIndex: 0 });
  });

  it('clamps slide numbers to 1..5 and rejects invalid hashes', () => {
    expect(parseDeepLink('#case=sonex&slide=99')).toEqual({ caseSlug: 'sonex', slideIndex: 4 });
    expect(parseDeepLink('#case=sonex&slide=0')).toEqual({ caseSlug: 'sonex', slideIndex: 0 });
    expect(parseDeepLink('#projects')).toBeNull();
    expect(parseDeepLink('#case=bad/slug')).toBeNull();
  });

  it('builds shareable URLs preserving GitHub Pages subpaths', () => {
    expect(buildDeepLinkHash('himchistka', 2)).toBe('#case=himchistka&slide=3');
    expect(
      buildShareableUrl('https://user.github.io/my-site/', 'apoz', 2, { utm: true, utmParam: 'from=qr' }),
    ).toBe('https://user.github.io/my-site/?from=qr#case=apoz&slide=3');
  });
});
