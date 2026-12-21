import tailwindcss from '@tailwindcss/vite';
import { voidReact } from '@void/react/plugin';
import { fileURLToPath } from 'node:url';
import { voidPlugin } from 'void';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [voidPlugin(), voidReact(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)) } },
});
