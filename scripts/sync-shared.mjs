import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const strict = process.argv.includes('--strict');
const skipMediaCheck = process.argv.includes('--skip-media-check');

const profilePath = join(root, 'shared', 'profile.json');
const casesPath = join(root, 'shared', 'cases.json');

const profile = JSON.parse(readFileSync(profilePath, 'utf8'));
const cases = JSON.parse(readFileSync(casesPath, 'utf8'));

const errors = [];
const warnings = [];

// Validate profile
for (const field of ['name', 'city', 'timezone', 'hourlyRate', 'role', 'summary']) {
  if (!profile[field] || typeof profile[field] !== 'string') {
    errors.push(`profile.json: missing string field "${field}"`);
  }
}

const emptyContacts = Object.entries(profile.contacts || {})
  .filter(([, value]) => !String(value || '').trim())
  .map(([key]) => key);

if (emptyContacts.length > 0) {
  warnings.push(
    `profile.json: empty contacts (${emptyContacts.join(', ')}). They will be hidden in UI until filled.`,
  );
}
if (!String(profile.defaultBaseUrl || '').trim()) {
  warnings.push(
    'profile.json: defaultBaseUrl is empty. Web /qr/ uses current origin; Android prompts to set URL in Settings.',
  );
}

// Validate cases
const validCategories = new Set(['sites', 'ai-bots', 'apps', 'video']);
const slugs = new Set();

if (!Array.isArray(cases.flagships) || cases.flagships.length === 0) {
  errors.push('cases.json: flagships must be a non-empty array');
} else {
  for (const item of cases.flagships) {
    if (!item.slug || slugs.has(item.slug)) {
      errors.push(`cases.json: duplicate or missing slug "${item.slug}"`);
    }
    slugs.add(item.slug);
    if (!validCategories.has(item.category)) {
      errors.push(`cases.json: invalid category "${item.category}" for ${item.slug}`);
    }
    if (!Array.isArray(item.slides) || item.slides.length !== 5) {
      errors.push(`cases.json: ${item.slug} must have exactly 5 slides`);
    }
    if (!skipMediaCheck) {
      for (const s of item.screens || []) {
        const mediaPath = join(root, 'web', 'public', s.src);
        if (!existsSync(mediaPath)) {
          errors.push(`Missing media file for ${item.slug}: ${s.src}`);
        }
      }
      if (item.prototype?.path) {
        const protoPath = join(root, 'web', 'public', item.prototype.path);
        if (!existsSync(protoPath)) {
          errors.push(`Missing prototype file for ${item.slug}: ${item.prototype.path}`);
        }
      }
      if (item.video?.src) {
        const videoPath = join(root, 'web', 'public', item.video.src);
        if (!existsSync(videoPath)) {
          errors.push(`Missing video file for ${item.slug}: ${item.video.src}`);
        }
      }
      if (item.video?.poster) {
        const posterPath = join(root, 'web', 'public', item.video.poster);
        if (!existsSync(posterPath)) {
          errors.push(`Missing poster file for ${item.slug}: ${item.video.poster}`);
        }
      }
    }
  }
}

if (!Array.isArray(cases.moreProjects)) {
  errors.push('cases.json: moreProjects must be an array');
} else if (!skipMediaCheck) {
  for (const item of cases.moreProjects) {
    for (const s of item.gallery || []) {
      const mediaPath = join(root, 'web', 'public', s.src);
      if (!existsSync(mediaPath)) {
        errors.push(`Missing gallery media for ${item.slug}: ${s.src}`);
      }
    }
  }
}

for (const w of warnings) {
  console.warn(`WARN: ${w}`);
}

if (errors.length > 0) {
  for (const e of errors) console.error(`ERROR: ${e}`);
  process.exit(1);
}

if (strict && warnings.length > 0) {
  console.error('Strict mode failed due to warnings above.');
  process.exit(1);
}

const targets = [
  join(root, 'web', 'src', 'data'),
  join(root, 'android', 'app', 'src', 'main', 'assets', 'shared'),
];

for (const dir of targets) {
  mkdirSync(dir, { recursive: true });
  copyFileSync(profilePath, join(dir, 'profile.json'));
  copyFileSync(casesPath, join(dir, 'cases.json'));
  console.log(`Synced shared JSON -> ${dir}`);
}
