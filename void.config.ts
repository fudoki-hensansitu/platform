import { defineConfig } from 'void/config';

export default defineConfig({
  head: {
    title: '風土記',
    titleTemplate: '%s | 風土記',
    htmlAttrs: { lang: 'ja' },
    meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }],
  },
  worker: {
    compatibility_date: '2026-11-09',
  },
  cloudflare: {
    name: 'platform',
    routes: [{ pattern: 'platform.fudoki.dev', custom_domain: true }],
    workers_dev: false,
    preview_urls: true,
    d1_databases: [
      process.env.CLOUDFLARE_PREVIEW_BUILD === 'true'
        ? { binding: 'DB', database_name: 'platform-preview', database_id: '26643c2b-5011-4d50-af7e-cf88be876ede', migrations_dir: 'db/migrations' }
        : { binding: 'DB', database_name: 'platform', database_id: '4c301a50-7ed9-427e-a32d-29a99d2bd203', migrations_dir: 'db/migrations' },
    ],
  },
});
