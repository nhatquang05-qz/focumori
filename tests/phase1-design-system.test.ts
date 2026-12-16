import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

import {
  enTranslations,
  resolveSupportedLocale,
  translate,
  viTranslations,
} from '../src/locales';

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'object' && value !== null) {
      keys.push(...collectKeys(value as Record<string, unknown>, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys.sort();
}

describe('Focumori Phase 1.1–1.3 — Prototype Assets & Localization', () => {
  it('resolves every static require path in assets/focumori/index.ts to an existing file', () => {
    const manifestPath = path.join(process.cwd(), 'assets', 'focumori', 'index.ts');
    const source = fs.readFileSync(manifestPath, 'utf8');
    const matches = [...source.matchAll(/require\("([^"]+)"\)/g)];

    assert.ok(matches.length > 0);

    const missing: string[] = [];
    for (const match of matches) {
      const rel = match[1];
      const resolved = path.join(process.cwd(), 'assets', 'focumori', rel);
      if (!fs.existsSync(resolved)) {
        missing.push(rel);
      }
    }

    assert.deepEqual(missing, []);
  });

  it('maintains full EN/VI translation key parity and supports interpolation and fallback', () => {
    const enKeys = collectKeys(enTranslations as unknown as Record<string, unknown>);
    const viKeys = collectKeys(viTranslations as unknown as Record<string, unknown>);
    assert.deepEqual(viKeys, enKeys);

    assert.equal(resolveSupportedLocale('vi-VN'), 'vi');
    assert.equal(resolveSupportedLocale('en-US'), 'en');
    assert.equal(resolveSupportedLocale('fr-FR'), 'en');
    assert.equal(resolveSupportedLocale(null), 'en');

    assert.equal(
      translate('en', 'app.versionLabel', { version: '0.1.0' }),
      'Version 0.1.0',
    );
    assert.equal(
      translate('vi', 'app.versionLabel', { version: '0.1.0' }),
      'Phiên bản 0.1.0',
    );
  });
});
