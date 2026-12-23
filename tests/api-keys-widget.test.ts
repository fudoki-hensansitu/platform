import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WORDING } from '../components/api-keys-messages';

const shippedCode = (name: string) => {
  const root = dirname(fileURLToPath(import.meta.resolve(name)));
  return readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.js'))
    .map((file) => readFileSync(join(root, file), 'utf8'))
    .join('\n');
};

const widgets = shippedCode('@workos-inc/widgets');
const themes = shippedCode('@radix-ui/themes');
const css = readFileSync(new URL('../pages/api-keys.css', import.meta.url), 'utf8');
const radixClasses = [...new Set(css.match(/rt-[A-Z][A-Za-z]+/g))];

describe('API Keys widget の上書き', () => {
  it.each(Object.keys(WORDING))('文言の id %s が widget に在る', (id) => {
    expect(widgets.includes(`"${id}"`)).toBe(true);
  });

  it.each(radixClasses)('CSS が当てる %s が Radix Themes に在る', (name) => {
    expect(themes.includes(`"${name}"`)).toBe(true);
  });
});
