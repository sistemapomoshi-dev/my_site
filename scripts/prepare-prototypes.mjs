import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const outBase = join(root, 'web', 'public', 'prototypes');

const DEMO_GUARD_JS = `/* Demo guard injected inside my_site copy only. Source projects are untouched. */
(function () {
  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('__demo_guard_toast');
    if (!el) {
      el = document.createElement('div');
      el.id = '__demo_guard_toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.style.cssText = [
        'position:fixed',
        'left:50%',
        'bottom:18px',
        'transform:translateX(-50%)',
        'z-index:2147483647',
        'max-width:min(92vw,420px)',
        'padding:11px 16px',
        'border-radius:10px',
        'background:#17191C',
        'color:#F6F4EF',
        'font:500 13px/1.4 system-ui,-apple-system,sans-serif',
        'box-shadow:0 10px 28px rgba(0,0,0,.28)',
        'text-align:center',
        'pointer-events:none',
        'opacity:0',
        'transition:opacity .18s ease',
      ].join(';');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.style.opacity = '0';
    }, 3200);
  }

  document.addEventListener(
    'submit',
    function (event) {
      event.preventDefault();
      event.stopPropagation();
      showToast('Демо-прототип: отправка заявок отключена.');
    },
    true,
  );

  document.addEventListener(
    'click',
    function (event) {
      var target = event.target;
      var anchor = target && target.closest ? target.closest('a[href]') : null;
      if (!anchor) return;
      var href = (anchor.getAttribute('href') || '').trim();
      var lower = href.toLowerCase();
      if (
        lower.startsWith('tel:') ||
        lower.startsWith('mailto:') ||
        lower.startsWith('https://wa.me') ||
        lower.startsWith('https://t.me') ||
        lower.startsWith('http://wa.me') ||
        lower.startsWith('http://t.me') ||
        lower.startsWith('https://vk.me') ||
        lower.startsWith('https://max.ru')
      ) {
        event.preventDefault();
        event.stopPropagation();
        showToast('Демо-прототип: переход во внешний контакт отключён.');
      }
    },
    true,
  );
})();
`;

function walkFilesByExt(dir, exts, acc = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      walkFilesByExt(full, exts, acc);
    } else if (exts.has(extname(full).toLowerCase())) {
      acc.push(full);
    }
  }
  return acc;
}

function rewriteRootPaths(html, relPrefix) {
  const prefix = relPrefix ? `${relPrefix}/` : './';
  // Rewrite href="/...", src="/..." (skip protocol-relative "//")
  html = html.replace(
    /\b(href|src)=("|')\/(?!\/)([^"']*)\2/gi,
    (_, attr, quote, rest) => `${attr}=${quote}${prefix}${rest}${quote}`,
  );
  // Rewrite CSS url(/_astro/...) or url("/img/...") inside inline <style> blocks
  html = html.replace(
    /url\(\s*(['"]?)\/(?!\/)([^)'"]+)\1\s*\)/gi,
    (_, quote, rest) => `url(${quote}${prefix}${rest}${quote})`,
  );
  // Rewrite srcset items starting with "/"
  html = html.replace(/\bsrcset=("|')([^"']+)\1/gi, (_, quote, value) => {
    const updated = value
      .split(',')
      .map((part) => part.trim().replace(/^\/(?!\/)/, prefix))
      .join(', ');
    return `srcset=${quote}${updated}${quote}`;
  });
  return html;
}

function injectDemoGuard(protoRoot, { rewriteRoots = false } = {}) {
  writeFileSync(join(protoRoot, 'demo-guard.js'), DEMO_GUARD_JS, 'utf8');

  if (rewriteRoots) {
    const cssFiles = walkFilesByExt(protoRoot, new Set(['.css']));
    for (const cssFile of cssFiles) {
      let css = readFileSync(cssFile, 'utf8');
      const rel = relative(dirname(cssFile), protoRoot).replace(/\\/g, '/');
      const prefix = rel ? `${rel}/` : './';
      const updated = css.replace(
        /url\(\s*(['"]?)\/(?!\/)([^)'"]+)\1\s*\)/gi,
        (_, quote, rest) => `url(${quote}${prefix}${rest}${quote})`,
      );
      if (updated !== css) {
        writeFileSync(cssFile, updated, 'utf8');
      }
    }
  }

  const htmlFiles = walkFilesByExt(protoRoot, new Set(['.html']));
  for (const file of htmlFiles) {
    let html = readFileSync(file, 'utf8');
    const rel = relative(dirname(file), protoRoot).replace(/\\/g, '/');
    const scriptSrc = rel ? `${rel}/demo-guard.js` : './demo-guard.js';

    if (rewriteRoots) {
      html = rewriteRootPaths(html, rel);
    }

    if (!html.includes('demo-guard.js')) {
      const tag = `<script src="${scriptSrc}" defer></script>`;
      if (/<\/body>/i.test(html)) {
        html = html.replace(/<\/body>/i, `${tag}\n</body>`);
      } else {
        html += `\n${tag}\n`;
      }
    }

    // Neutralize direct PHP form actions (double or single quotes) as belt-and-suspenders safety
    html = html.replace(/\baction=(["'])[^"']*\.php\1/gi, 'action="#demo-disabled"');
    writeFileSync(file, html, 'utf8');
  }

  return htmlFiles.length;
}

function preparePrototype({ name, src, excludeExt = [], excludeNames = [], rewriteRoots = false }) {
  if (!existsSync(src)) {
    console.error(`Missing prototype source: ${src}`);
    process.exit(1);
  }
  const dst = join(outBase, name);
  rmSync(dst, { recursive: true, force: true });
  mkdirSync(dst, { recursive: true });

  const extSet = new Set(excludeExt.map((e) => e.toLowerCase()));
  const nameSet = new Set(excludeNames.map((n) => n.toLowerCase()));

  cpSync(src, dst, {
    recursive: true,
    filter: (source) => {
      const base = source.split(/[\\/]/).pop()?.toLowerCase() || '';
      if (nameSet.has(base)) return false;
      const ext = extname(base);
      if (ext && extSet.has(ext)) return false;
      return true;
    },
  });

  const htmlCount = injectDemoGuard(dst, { rewriteRoots });
  console.log(`  proto ${name.padEnd(14)} -> ${htmlCount} HTML files guarded`);
}

mkdirSync(outBase, { recursive: true });

preparePrototype({
  name: 'apoz',
  src: 'C:/Projects/ClodeCode/apoz-site/site',
  excludeExt: ['.php'],
  excludeNames: ['.htaccess', 'robots.txt', 'sitemap.xml'],
});

preparePrototype({
  name: 'himchistka',
  src: 'C:/Projects/ClodeCode/him_meb/dist',
  excludeExt: ['.php', '.zip'],
  excludeNames: ['.htaccess', 'robots.txt', 'sitemap-index.xml', 'sitemap-0.xml'],
  rewriteRoots: true,
});

console.log('Prototypes prepared safely in web/public/prototypes/.');
