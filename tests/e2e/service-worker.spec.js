import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';

const TYPES = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json'
};

/** The site on a port of its own, so that a test can publish a new version or take it offline. */
async function startSite() {
    const published = new Map();
    const server = createServer(async (request, response) => {
        const path = request.url === '/' ? '/index.html' : new URL(request.url, 'http://site').pathname;
        try {
            const body = published.get(path) ?? (await readFile(join(process.cwd(), path)));
            // As the live site does: without asking again, a browser may keep a file for hours.
            response.writeHead(200, {
                'content-type': TYPES[extname(path)] ?? 'image/png',
                'cache-control': 'max-age=14400'
            });
            response.end(body);
        } catch {
            response.writeHead(404).end();
        }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    return {
        url: `http://127.0.0.1:${server.address().port}/`,
        publish: (path, body) => published.set(path, body),
        async publishVersion(version) {
            const script = await readFile(join(process.cwd(), 'script.js'), 'utf8');
            published.set('/script.js', `globalThis.siteVersion = '${version}';\n${script}`);
        },
        stop() {
            server.closeAllConnections();
            return new Promise(resolve => server.close(resolve));
        }
    };
}

// What sw.js did until 2026-12: a file it had once saved was never asked for again.
const OLD_WORKER = `
    const CACHE = 'silas-anderson-v1.0.0';
    self.addEventListener('install', e => e.waitUntil(caches.open(CACHE)
        .then(c => c.addAll(['/', '/index.html', '/script.js', '/styles.css', '/manifest.json']))
        .then(() => self.skipWaiting())));
    self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
    self.addEventListener('fetch', e => e.respondWith(caches.match(e.request).then(r => r || fetch(e.request))));
`;

const version = page => page.evaluate(() => globalThis.siteVersion);
async function visit(page, url) {
    await page.goto(url);
    await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');
}

test.describe('Service worker', () => {
    let site;
    test.beforeEach(async () => {
        site = await startSite();
        await site.publishVersion('old');
    });
    test.afterEach(() => site.stop());

    test('should give a returning visitor the new version', async ({ page }) => {
        await visit(page, site.url);
        await site.publishVersion('new');
        await page.reload();
        expect(await version(page)).toBe('new');
    });

    test('should free a visitor who is stuck on an old version, and keep their game', async ({ page }) => {
        const current = await readFile(join(process.cwd(), 'sw.js'));
        site.publish('/sw.js', OLD_WORKER);
        await visit(page, site.url);
        await page.evaluate(() => localStorage.setItem('test-save', 'level 7'));

        site.publish('/sw.js', current);
        await site.publishVersion('new');
        await page.reload();
        await page.locator('.update-notification .update-btn').click();

        await expect.poll(() => version(page).catch(() => null)).toBe('new');
        expect(await page.evaluate(() => localStorage.getItem('test-save'))).toBe('level 7');
    });

    test('should open without a connection', async ({ page }) => {
        await visit(page, site.url);
        await site.publishVersion('new');
        await page.reload();
        await site.stop();

        await page.reload();
        await expect(page.locator('#home')).toBeVisible();
        expect(await version(page)).toBe('new');
    });
});
