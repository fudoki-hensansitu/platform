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
    services: [{ binding: 'FUDOKI_USAGE', service: 'fudoki-api', entrypoint: 'Usage' }],
  },
});
