// How Cloudflare hosts the site. Read by cf, Cloudflare's command line tool.
import { defineConfig } from 'cf/config';

export default defineConfig({
    worker: {
        name: 'silas-site',
        compatibilityDate: '2026-12-31',
        // Every deploy points this address at the Worker, taking it over from whatever held it before.
        domains: ['silasanderson.us'],
        // The files come from the folder in the deploy command, `cf deploy .`, less what .assetsignore leaves out.
        // No server code runs, and Cloudflare serves files like these for free.
        assets: {
            // An address that doesn't exist shows the home page, as before.
            notFoundHandling: 'single-page-application'
        }
    }
});
