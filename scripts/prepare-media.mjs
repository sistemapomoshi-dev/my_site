import { mkdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const outBase = join(root, 'web', 'public', 'media');

const desk = 'C:/Users/Tor/Desktop/Кейсы на профи ру';
const ekv = 'C:/Projects/ClodeCode/ekvilos-meeting-followup/wordpress/.cache/equipment-pilot/catalog-series';
const shp = 'C:/Projects/ClodeCode/Shpargalki/screenshots/v2';

/** @type {Array<{ src: string; dst: string; maxWidth: number; quality?: number }>} */
const images = [
  // Эквилос
  { src: `${ekv}/catalog-1440.png`, dst: 'ekvilos/01-catalog.webp', maxWidth: 1200, quality: 78 },
  { src: `${ekv}/modular-cover-1440.png`, dst: 'ekvilos/02-modular.webp', maxWidth: 1200, quality: 80 },
  { src: `${ekv}/series-preview.png`, dst: 'ekvilos/03-series.webp', maxWidth: 1000, quality: 68 },
  { src: `${ekv}/catalog-390.png`, dst: 'ekvilos/04-mobile.webp', maxWidth: 540, quality: 80 },

  // Шпаргалки для мамы (синтетические демо-скриншоты v2 без ПДн)
  { src: `${shp}/after-home-1440.png`, dst: 'shpargalki/01-home.webp', maxWidth: 1200, quality: 80 },
  { src: `${shp}/after-chat-375-phone.png`, dst: 'shpargalki/02-chat-mobile.webp', maxWidth: 540, quality: 80 },
  { src: `${shp}/v2-chat-gift-1440.png`, dst: 'shpargalki/03-gift.webp', maxWidth: 1200, quality: 78 },
  { src: `${shp}/after-admin-1440.png`, dst: 'shpargalki/04-admin.webp', maxWidth: 1200, quality: 80 },

  // Почтовые реестры / СКС
  { src: `${desk}/СКС сайт/01 — Главная.png`, dst: 'sks/01-home.webp', maxWidth: 1200, quality: 82 },
  { src: `${desk}/СКС сайт/02 — Услуги.png`, dst: 'sks/02-services.webp', maxWidth: 1200, quality: 82 },
  { src: `${desk}/СКС сайт/03 — Как отправить письма.png`, dst: 'sks/03-flow.webp', maxWidth: 1200, quality: 82 },
  { src: `${desk}/СКС сайт/04 — История доставки.png`, dst: 'sks/04-history.webp', maxWidth: 1200, quality: 82 },
  { src: `${desk}/СКС сайт/05 — Мобильная версия.png`, dst: 'sks/05-mobile.webp', maxWidth: 540, quality: 80 },

  // АПОЗ
  { src: `${desk}/Апоз сайт/01 — Главная.png`, dst: 'apoz/01-home.webp', maxWidth: 1200, quality: 82 },
  { src: `${desk}/Апоз сайт/02 — Направления деятельности.png`, dst: 'apoz/02-directions.webp', maxWidth: 1200, quality: 80 },
  { src: `${desk}/Апоз сайт/03 — Стандартизация.png`, dst: 'apoz/03-standards.webp', maxWidth: 1200, quality: 80 },
  { src: `${desk}/Апоз сайт/04 — Заявка на вступление.png`, dst: 'apoz/04-form.webp', maxWidth: 824, quality: 82 },
  { src: `${desk}/Апоз сайт/05 — Мобильная версия.png`, dst: 'apoz/05-mobile.webp', maxWidth: 540, quality: 80 },

  // Химчистка
  { src: `${desk}/Химчистка/01 — Главная.png`, dst: 'himchistka/01-home.webp', maxWidth: 1200, quality: 82 },
  { src: `${desk}/Химчистка/02 — Услуги.png`, dst: 'himchistka/02-services.webp', maxWidth: 1200, quality: 78 },
  { src: `${desk}/Химчистка/03 — Команда.png`, dst: 'himchistka/03-team.webp', maxWidth: 1200, quality: 82 },
  { src: `${desk}/Химчистка/04 — Прайс.png`, dst: 'himchistka/04-price.webp', maxWidth: 1200, quality: 82 },
  { src: `${desk}/Химчистка/05 — Калькулятор.png`, dst: 'himchistka/05-calc.webp', maxWidth: 1200, quality: 82 },

  // SONEX
  { src: `${desk}/Sonex/01-player.png`, dst: 'sonex/01-player.webp', maxWidth: 600, quality: 82 },
  { src: `${desk}/Sonex/02-home.png`, dst: 'sonex/02-home.webp', maxWidth: 600, quality: 82 },
  { src: `${desk}/Sonex/03-albums.png`, dst: 'sonex/03-albums.webp', maxWidth: 600, quality: 82 },
  { src: `${desk}/Sonex/04-equalizer.png`, dst: 'sonex/04-equalizer.webp', maxWidth: 600, quality: 82 },
  { src: `${desk}/Sonex/05-sources.png`, dst: 'sonex/05-sources.webp', maxWidth: 600, quality: 82 },

  // Суздаль — русский праздник (скриншоты в исходной папке названы «Кострома сайт», внутри экраны Суздаля)
  { src: `${desk}/Кострома сайт/01-Первый экран.png`, dst: 'suzdal/01-hero.webp', maxWidth: 1200, quality: 78 },
  { src: `${desk}/Кострома сайт/02-Программы.png`, dst: 'suzdal/02-programs.webp', maxWidth: 1200, quality: 76 },
  { src: `${desk}/Кострома сайт/03-Два дня.png`, dst: 'suzdal/03-twodays.webp', maxWidth: 1200, quality: 78 },
  { src: `${desk}/Кострома сайт/04-Что входит в стоимость.png`, dst: 'suzdal/04-included.webp', maxWidth: 1200, quality: 82 },
  { src: `${desk}/Кострома сайт/05-Форма заявки.png`, dst: 'suzdal/05-form.webp', maxWidth: 1200, quality: 82 },

  // Дед Мороз на дом (Новая версия)
  { src: `${desk}/Дед мороз на дом/Новая версия/01 — Главная.png`, dst: 'dedmoroz/01-hero.webp', maxWidth: 1200, quality: 78 },
  { src: `${desk}/Дед мороз на дом/Новая версия/02 — Цены по датам.png`, dst: 'dedmoroz/02-prices.webp', maxWidth: 1000, quality: 74 },
  { src: `${desk}/Дед мороз на дом/Новая версия/03 — Программы и фотосессия.png`, dst: 'dedmoroz/03-programs.webp', maxWidth: 1000, quality: 74 },
  { src: `${desk}/Дед мороз на дом/Новая версия/04 — Как проходит визит, фото и отзывы.png`, dst: 'dedmoroz/04-visit.webp', maxWidth: 1000, quality: 74 },
  { src: `${desk}/Дед мороз на дом/Новая версия/05 — География, заявка и контакты.png`, dst: 'dedmoroz/05-contacts.webp', maxWidth: 1000, quality: 74 },
];

function runFfmpeg(args, label) {
  const res = spawnSync('ffmpeg', args, { encoding: 'utf8' });
  if (res.status !== 0) {
    console.error(`FFmpeg failed for ${label}:\n${res.stderr}`);
    process.exit(1);
  }
}

let totalBytes = 0;
for (const item of images) {
  if (!existsSync(item.src)) {
    console.error(`Missing source image: ${item.src}`);
    process.exit(1);
  }
  const dstPath = join(outBase, item.dst);
  mkdirSync(dirname(dstPath), { recursive: true });
  runFfmpeg(
    [
      '-y',
      '-v', 'error',
      '-i', item.src,
      '-vf', `scale='min(${item.maxWidth},iw)':-2`,
      '-c:v', 'libwebp',
      '-quality', String(item.quality ?? 80),
      '-compression_level', '6',
      dstPath,
    ],
    item.dst,
  );
  const kb = statSync(dstPath).size / 1024;
  totalBytes += statSync(dstPath).size;
  const flag = kb > 160 ? ' [LARGE]' : '';
  console.log(`  webp  ${item.dst.padEnd(32)} ${kb.toFixed(1).padStart(6)} KB${flag}`);
}

// Химчистка promo_video.mp4 -> compact 720p faststart + poster
const videoSrc = `${desk}/Химчистка/promo_video.mp4`;
const videoDst = join(outBase, 'himchistka', 'promo.mp4');
const posterDst = join(outBase, 'himchistka', 'poster.webp');

if (!existsSync(videoSrc)) {
  console.error(`Missing source video: ${videoSrc}`);
  process.exit(1);
}

console.log('Encoding himchistka/promo.mp4 ...');
runFfmpeg(
  [
    '-y',
    '-v', 'error',
    '-i', videoSrc,
    '-vf', "scale='min(1280,iw)':-2",
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '27',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    '-c:a', 'aac',
    '-b:a', '96k',
    videoDst,
  ],
  'himchistka/promo.mp4',
);

runFfmpeg(
  [
    '-y',
    '-v', 'error',
    '-ss', '00:00:02',
    '-i', videoDst,
    '-frames:v', '1',
    '-c:v', 'libwebp',
    '-quality', '80',
    posterDst,
  ],
  'himchistka/poster.webp',
);

const videoMb = statSync(videoDst).size / (1024 * 1024);
const posterKb = statSync(posterDst).size / 1024;
console.log(`  mp4   himchistka/promo.mp4           ${videoMb.toFixed(2)} MB`);
console.log(`  webp  himchistka/poster.webp         ${posterKb.toFixed(1)} KB`);
console.log(`Total WebP images: ${images.length}, sum: ${(totalBytes / (1024 * 1024)).toFixed(2)} MB`);
