import { test, expect } from '@playwright/test';

/**
 * Stands in for the browser's service worker. The new worker controls the page before the page
 * hears that it is installed, as can happen on a busy page: sw.js takes control straight away.
 */
async function installWorker(page, { hadWorker }) {
    await page.addInitScript(had => {
        let controller = had ? {} : null;
        const worker = Object.assign(new EventTarget(), { state: 'installing' });
        const registration = Object.assign(new EventTarget(), { scope: '/', installing: worker });
        const register = async () => {
            setTimeout(() => {
                registration.dispatchEvent(new Event('updatefound'));
                controller = {};
                worker.state = 'installed';
                worker.dispatchEvent(new Event('statechange'));
                globalThis.workerInstalled = true;
            });
            return registration;
        };
        Object.defineProperty(navigator, 'serviceWorker', {
            value: {
                register,
                get controller() {
                    return controller;
                }
            }
        });
    }, hadWorker);
    await page.goto('/');
    await page.waitForFunction(() => globalThis.workerInstalled);
}

test.describe('Update notification', () => {
    test('should not announce a new version on a first visit', async ({ page }) => {
        await installWorker(page, { hadWorker: false });
        await expect(page.locator('.update-notification')).toHaveCount(0);
    });

    test('should announce a new version to a returning visitor', async ({ page }) => {
        await installWorker(page, { hadWorker: true });
        await expect(page.locator('.update-notification')).toBeVisible();
    });
});
