import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const read = name => fs.readFileSync(name, 'utf8');
const html = read('_site/index.html');
const worker = read('worker/index.js');
const trap = html.match(/<div class="hp-field"[^>]*>[\s\S]*?<\/div>/)?.[0];
assert.ok(trap, 'Built contact form must contain the trap');
assert.match(trap, /name="cc_x7q2m9"/);
assert.match(trap, /\shidden\s/); assert.match(trap, /\sinert\s/);
assert.match(worker, /form\.getAll\("cc_x7q2m9"\)/);
assert.doesNotMatch(html, /name="(?:company_website|website_check)"/);
const siteKey = JSON.parse(read('src/_data/intake.json')).turnstileSiteKey;
assert.ok(siteKey && html.includes(`data-sitekey="${siteKey}"`));
assert.match(html, /data-action="contact"/);
assert.ok(html.indexOf('/js/turnstile-lifecycle.js') >= 0);
// The page carries no static api.js tag: turnstile-lifecycle.js registers the callbacks first and
// then injects api.js itself when a visitor heads for the form, so there is nothing to race.
const lifecycleSource = read('js/turnstile-lifecycle.js');
assert.ok(!html.includes('https://challenges.cloudflare.com/turnstile/v0/api.js'));
assert.ok(lifecycleSource.indexOf('window.ccChallengeSuccess') >= 0
  && lifecycleSource.indexOf('window.ccChallengeSuccess') < lifecycleSource.indexOf('https://challenges.cloudflare.com/turnstile/v0/api.js'));
for (const callback of ['ccChallengeSuccess','ccChallengeExpired','ccChallengeTimeout','ccChallengeError']) assert.ok(html.includes(`="${callback}"`));
assert.match(worker, /data\.action === "contact"/);
assert.match(html, /id="cc-message"[^>]*maxlength="5000"/);
assert.match(worker, /MAX_MESSAGE_CHARS = 5000/);
assert.ok(html.indexOf('/js/intake-context.js') < html.indexOf('/js/main.js'));
assert.doesNotMatch(html, /<script[^>]*src="https:\/\/www\.googletagmanager\.com/);
const files = fs.readdirSync('_site', { recursive: true }).filter(f => fs.statSync(path.join('_site', f)).isFile());
for (const forbidden of ['assets/img/wesleigh-behn.jpg']) assert.ok(!files.map(f => f.split(path.sep).join('/')).includes(forbidden), `${forbidden} must never be published`);
for (const file of files) {
  assert.ok(!/(^|[/\\])(?:docs|tests|scripts|migrations|\.git|\.agents|\.claude|node_modules)([/\\]|$)/.test(file), `Private path in build: ${file}`);
  assert.ok(!/\.(?:sql|map|md|toml|jsonc)$/.test(file), `Non-public artifact in build: ${file}`);
  if (!file.endsWith('.html')) continue;
  for (const match of read(path.join('_site', file)).replace(/<!--[\s\S]*?-->/g, '').matchAll(/(?:href|src)="(\/[^"?#]*)(?:[?#][^"]*)?"/g)) {
    if (match[1].startsWith('//')) continue;
    const target = path.join('_site', decodeURIComponent(match[1]));
    assert.ok(fs.existsSync(target) || fs.existsSync(target + '.html'), `Broken local asset/page: ${match[1]}`);
  }
}
// --- SEO / AI-discoverability invariants -----------------------------------
// Added during the 2026-10-12 SEO/AI-discoverability sprint (see
// docs/research/16-gsc-seo-baseline.md). These catch the class of defect
// Google Search Console surfaces days later: a broken sitemap, a canonical
// that silently diverges from the page's own URL, or JSON-LD that stops
// parsing. Cheap to check at build time; expensive to notice only in GSC.

const sitemapXml = read('_site/sitemap.xml');
const sitemapLocs = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
assert.ok(sitemapLocs.length > 0, 'sitemap.xml must list at least one URL');
for (const loc of sitemapLocs) {
  assert.match(loc, /^https:\/\/collaborativeconstructionllc\.com\//, `sitemap URL not on the production domain: ${loc}`);
  assert.ok(loc.endsWith('/'), `sitemap URL should be the canonical trailing-slash form: ${loc}`);
}
// Every <url> entry must carry a real (non-empty) <lastmod>, not a dangling tag.
for (const block of sitemapXml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
  const lastmod = block[1].match(/<lastmod>([^<]*)<\/lastmod>/)?.[1];
  assert.ok(lastmod && /^\d{4}-\d{2}-\d{2}/.test(lastmod), `sitemap entry missing/invalid <lastmod>: ${block[0]}`);
}

const htmlFiles = files.filter(f => f.endsWith('.html'));
assert.ok(htmlFiles.length > 0, 'build produced no HTML pages');

const seenTitles = new Map();
const seenDescriptions = new Map();
const indexableCanonicals = new Set();
const seenLdIds = new Map(); // @id -> first file that defined it, to spot accidental divergence
for (const file of htmlFiles) {
  const pageHtml = read(path.join('_site', file));
  assert.doesNotMatch(pageHtml, /data-sitekey="[123]x0{10,}/, `Testing widget key in production build: ${file}`);

  // 1. Only the GBP-specific consultation landing page may opt out of organic
  //    indexing. Keep every other page indexable to guard against accidental
  //    noindex flags elsewhere in the production build.
  const noindex = /<meta[^>]+name="robots"[^>]+content="[^"]*noindex/i;
  if (file === 'schedule-consultation/index.html') {
    assert.match(pageHtml, noindex, 'GBP consultation landing page must remain noindex');
    assert.ok(!sitemapLocs.includes('https://collaborativeconstructionllc.com/schedule-consultation/'),
      'GBP consultation landing page must not appear in public sitemap');
  } else {
    assert.doesNotMatch(pageHtml, noindex, `unexpected noindex on ${file}`);
  }

  // 2. canonical tag must exist, be absolute, and point at the production
  //    domain with no query string/fragment.
  const canonicalHref = pageHtml.match(/<link rel="canonical" href="([^"]+)">/)?.[1];
  assert.ok(canonicalHref, `missing <link rel="canonical"> on ${file}`);
  assert.match(canonicalHref, /^https:\/\/collaborativeconstructionllc\.com\//, `canonical not absolute/production on ${file}`);
  assert.ok(!canonicalHref.includes('?') && !canonicalHref.includes('#'), `canonical has query/fragment on ${file}: ${canonicalHref}`);

  // 3. title/description must be present and non-empty (distinct-per-page is
  //    verified by the duplicate-title check below).
  assert.match(pageHtml, /<title>[^<]{5,}<\/title>/, `missing/short <title> on ${file}`);
  assert.match(pageHtml, /<meta name="description" content="[^"]{20,}"/, `missing/short meta description on ${file}`);

  const titleText = pageHtml.match(/<title>([^<]+)<\/title>/)?.[1].trim();
  const descriptionText = pageHtml.match(/<meta name="description" content="([^"]+)"/)?.[1].trim();
  for (const [label, value, seen] of [["title", titleText, seenTitles], ["description", descriptionText, seenDescriptions]]) {
    assert.ok(!seen.has(value), `duplicate ${label} on ${file} and ${seen.get(value)}`);
    seen.set(value, file);
  }
  const expectedPath = file === 'index.html' ? '/' : '/' + file.replace(/index\.html$/, '');
  assert.equal(new URL(canonicalHref).pathname, expectedPath, `canonical points at another page: ${file}`);
  if (!noindex.test(pageHtml)) indexableCanonicals.add(canonicalHref);

  // 3b. One meaningful H1 in the server HTML (not added by JavaScript), text
  //     extracted with spaces kept, and the Open Graph tags crawlers and social
  //     previews read. og:url must equal the canonical.
  const h1s = [...pageHtml.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map(m => m[1].replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
  assert.equal(h1s.length, 1, `expected exactly one <h1> in server HTML on ${file}, found ${h1s.length}`);
  assert.ok(h1s[0].length >= 3, `empty or too short <h1> on ${file}`);
  // Simple crawlers strip tags without adding spaces, so "building.<br>Clear" reads as "building.Clear".
  const h1Stripped = (pageHtml.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] || '').replace(/<[^>]+>/g, '');
  assert.doesNotMatch(h1Stripped, /[a-z][.!?,:][A-Za-z]/, `<h1> words run together when markup is stripped on ${file}: "${h1Stripped}"`);
  for (const prop of ['og:title', 'og:description', 'og:image', 'og:url']) {
    const values = [...pageHtml.matchAll(new RegExp(`<meta property="${prop}" content="([^"]*)"`, 'g'))].map(m => m[1].trim());
    assert.equal(values.length, 1, `expected exactly one ${prop} on ${file}, found ${values.length}`);
    assert.ok(values[0].length > 0, `empty ${prop} on ${file}`);
  }
  assert.equal((pageHtml.match(/<link rel="canonical"/g) || []).length, 1, `expected exactly one canonical on ${file}`);
  assert.equal(pageHtml.match(/<meta property="og:url" content="([^"]+)"/)?.[1], canonicalHref, `og:url differs from canonical on ${file}`);

  // 4. JSON-LD must parse and must not collide @id with a node of a
  //    DIFFERENT type already seen on another page (shared nodes like
  //    #business/#website repeating verbatim across pages is correct and
  //    expected; the same @id meaning two different things is the real bug).
  for (const block of pageHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let doc;
    try {
      doc = JSON.parse(block[1]);
    } catch (e) {
      assert.fail(`invalid JSON-LD on ${file}: ${e.message}`);
    }
    const graph = doc['@graph'] || [doc];
    const idsThisPage = new Set();
    for (const node of graph) {
      if (!node['@id']) continue;
      assert.ok(!idsThisPage.has(node['@id']), `duplicate @id within ${file}: ${node['@id']}`);
      idsThisPage.add(node['@id']);
      const prevType = seenLdIds.get(node['@id']);
      const thisType = JSON.stringify(node['@type']);
      if (prevType && prevType.type !== thisType) {
        assert.fail(`@id ${node['@id']} means ${prevType.type} on ${prevType.file} but ${thisType} on ${file}`);
      }
      seenLdIds.set(node['@id'], { type: thisType, file });
    }
  }
}

assert.deepEqual(new Set(sitemapLocs), indexableCanonicals, 'sitemap must contain every indexable page and no retired/noindex pages');

// 5. No fabricated review/rating markup anywhere in the build (explicit
//    constraint: this business has zero verified reviews as of this sprint).
for (const file of htmlFiles) {
  const pageHtml = read(path.join('_site', file));
  assert.doesNotMatch(pageHtml, /"aggregateRating"|"review"\s*:/, `fabricated review markup shipped on ${file}`);
}

// 6. Every page in the sitemap must actually exist in the build and be
//    reachable from the homepage via a server-rendered <a href>, so a
//    crawler that never executes JS can still find it (this is the exact
//    distinction GSC's URL Inspection does not test).
const homeHtml = read('_site/index.html');
const homeHrefs = new Set([...homeHtml.matchAll(/href="(\/[^"?#]*)"/g)].map(m => m[1].replace(/\/?$/, '/')));
// These three canonical pages are already present in the production sitemap but were deliberately
// removed from homepage navigation. Preserve that established crawl surface without allowing any
// future sitemap page to become silently orphaned.
const legacySitemapOnly = new Set(['/about/', '/construction-advisory/', '/adu-builder-cape-cod/']);
for (const loc of sitemapLocs) {
  const sitePath = loc.replace('https://collaborativeconstructionllc.com', '').replace(/\/?$/, '/');
  if (sitePath === '/' || legacySitemapOnly.has(sitePath)) continue;
  assert.ok(homeHrefs.has(sitePath), `sitemap URL not server-rendered-linked from the homepage: ${sitePath}`);
}

// 7. robots.txt is the repo's own file. Cloudflare's managed block is added at the
//    edge; if it ever lands in the build it would be prepended again on every
//    deploy (seen live on Oct 21, 2026: the block repeated about 9 times).
const robotsTxt = read('_site/robots.txt');
assert.doesNotMatch(robotsTxt, /BEGIN Cloudflare Managed/, 'Cloudflare managed robots block must not be in the built robots.txt');
assert.equal((robotsTxt.match(/^Sitemap:/gm) || []).length, 1, 'robots.txt must have exactly one Sitemap line');
assert.match(robotsTxt, /^Disallow: \/api\/$/m, 'robots.txt must keep Disallow: /api/');

console.log(`Release build verified: ${files.length} public files, matching trap/challenge contracts, bounded message, private files excluded, local links resolved, sitemap/canonical/robots/JSON-LD invariants held across ${htmlFiles.length} pages.`);
