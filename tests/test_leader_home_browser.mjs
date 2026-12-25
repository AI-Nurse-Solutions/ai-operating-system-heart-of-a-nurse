import assert from 'node:assert/strict';
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

// A webfont CDN being unreachable is not a defect in the page under test: the
// stylesheet is loaded with display=swap and every one of these pages renders
// its fallback face when it never arrives. A CI runner that cannot reach
// fonts.googleapis.com was failing this assertion with ten identical resource
// errors that say nothing about the code. test_switchboard_browser.mjs already
// treated these as optional for one of its pages; this is the same rule.
const isOptionalExternal = (url) => /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url || '');

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const mime = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

const server = createServer((request, response) => {
  try {
    const url = new URL(request.url || '/', 'http://127.0.0.1');
    let relative = decodeURIComponent(url.pathname).replace(/^\/+/, '');
    if (!relative || relative.endsWith('/')) relative += 'index.html';
    const path = resolve(root, relative);
    if (path !== root && !path.startsWith(`${root}${sep}`)) throw new Error('outside root');
    if (!statSync(path).isFile()) throw new Error('not a file');
    response.writeHead(200, { 'content-type': mime[extname(path)] || 'application/octet-stream' });
    createReadStream(path).pipe(response);
  } catch {
    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('Not found');
  }
});

await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen));
const { port } = server.address();
const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
});

try {
  for (const width of [320, 390, 768, 1024, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 844 } });
    const errors = [];
    page.on('console', (message) => {
      if (message.type() === 'error' && !isOptionalExternal(message.location()?.url)) errors.push(`${message.location()?.url} ${message.text()}`);
    });
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('response', (response) => {
      if (response.status() >= 400 && !isOptionalExternal(response.url())) errors.push(`${response.status()} ${response.url()}`);
    });

    const response = await page.goto(`http://127.0.0.1:${port}/`);
    assert.equal(response?.status(), 200, `homepage must return HTTP 200 at ${width}px`);
    await page.locator('.leader-walkthrough-grid').waitFor();

    const geometry = await page.evaluate(() => {
      const visibleRects = (selector) => [...document.querySelectorAll(selector)]
        .filter((element) => {
          const style = getComputedStyle(element);
          return style.display !== 'none' && style.visibility !== 'hidden';
        })
        .map((element) => element.getBoundingClientRect());
      const cardButtons = visibleRects('.leader-walkthrough-card .btn');
      const navLinks = visibleRects('.leader-educator-home .nav-links a');
      return {
        cardButtonHeights: cardButtons.map((rect) => rect.height),
        navLinkHeights: navLinks.map((rect) => rect.height),
        navLinkWidths: navLinks.map((rect) => rect.width),
        pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
        targetsWithinViewport: [...cardButtons, ...navLinks].every(
          (rect) => rect.left >= -0.5 && rect.right <= window.innerWidth + 0.5
        )
      };
    });

    assert.equal(geometry.pageOverflow, false, `homepage must not overflow at ${width}px`);
    assert.equal(geometry.targetsWithinViewport, true, `targets must remain in bounds at ${width}px`);
    assert.ok(geometry.cardButtonHeights.length >= 3, 'all walkthrough actions must be measurable');
    assert.ok(geometry.navLinkHeights.length >= 3, 'visible mobile navigation links must be measurable');
    assert.equal(
      geometry.navLinkWidths.length,
      geometry.navLinkHeights.length,
      'every visible navigation link must have two-dimensional measurements'
    );
    assert.ok(
      geometry.cardButtonHeights.every((height) => height >= 44),
      `walkthrough actions must be at least 44px high at ${width}px: ${geometry.cardButtonHeights}`
    );
    assert.ok(
      geometry.navLinkHeights.every((height) => height >= 44),
      `homepage navigation links must be at least 44px high at ${width}px: ${geometry.navLinkHeights}`
    );
    assert.ok(
      geometry.navLinkWidths.every((targetWidth) => targetWidth >= 44),
      `homepage navigation links must be at least 44px wide at ${width}px: ${geometry.navLinkWidths}`
    );
    await assert.doesNotReject(() => page.getByText('When you paste elsewhere:').waitFor());
    // Check class tokens even when a button also has a size modifier.
    const primary = await page.locator('main a.btn-primary').evaluateAll(
      (links) => links.map((link) => link.getAttribute('href'))
    );
    assert.ok(primary.length >= 2 && primary.every((href) => href === 'soul-quiz.html'));
    assert.ok(await page.locator('#evidencecompass a.btn-quiet[href="evidencecompass.html"]').isVisible());
    assert.ok(await page.locator('footer a[href="my-path/"]').isVisible());

    await page.locator('a[href="way-in.html"]').click();
    await page.waitForURL('**/way-in.html');
    await page.locator('.new-here-bar a').waitFor();
    assert.equal(await page.locator('.nav-links .nav-cta[href="soul-quiz.html"]').count(), 1);
    assert.equal(await page.locator('.new-here-bar a').getAttribute('href'), `http://127.0.0.1:${port}/index.html#workbench`);
    assert.ok(await page.locator('#door-physician').isVisible());
    assert.ok(await page.locator('a[href="physician.html"]').isVisible());
    assert.ok(await page.locator('.help a[href="offers.html"]').isVisible());
    const wayIn = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > innerWidth,
      links: [...document.querySelectorAll('.nav-bar a')].map((link) => {
        const { left, right, height, width } = link.getBoundingClientRect();
        return { text: link.textContent.trim(), left, right, height, width };
      })
    }));
    assert.equal(wayIn.overflow, false, `Way In must fit at ${width}px`);
    assert.ok(wayIn.links.length >= 5);
    for (const link of wayIn.links) {
      assert.ok(link.left >= 0 && link.right <= width && link.height >= 44 && link.width >= 44,
        `Way In target "${link.text}" must fit and be at least 44px at ${width}px`);
    }
    assert.equal(errors.length, 0, `browser console/network errors at ${width}px: ${errors.join(' | ')}`);
    await page.close();
  }

  console.log('LEADER_HOME_BROWSER_OK viewports=320,390,768,1024,1280 touch_targets>=44 overflow=0');
} finally {
  await browser.close();
  await new Promise((resolveClose) => server.close(resolveClose));
}
