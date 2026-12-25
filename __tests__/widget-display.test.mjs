// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const directory = join(process.cwd(), 'output', 'widget');

function runHarness(filename, extraEnv = {}) {
  return execFileSync(process.execPath, [join(directory, filename)], {
    cwd: directory,
    env: { WIDGET_PREVIEW_BASELINE: '', ...extraEnv },
    encoding: 'utf8',
    timeout: 10000,
  });
}

describe('Scriptable portfolio widget', () => {
  it('renders portfolio metrics in all families and currencies', () => {
    expect(runHarness('widget-v7-test.cjs')).toContain('PASS');
  });

  it('isolates credentials, widget links and saved snapshots', () => {
    expect(runHarness('widget-auth-test.cjs')).toContain('PASS');
  });

  it('builds offline previews from the script without leaking the mock token or account links', () => {
    const dir = mkdtempSync(join(tmpdir(), 'livestocks-widget-'));
    try {
      const output = join(dir, 'preview.html');
      runHarness('widget-v7-preview.cjs', { WIDGET_PREVIEW_OUTPUT: output });
      const page = readFileSync(output, 'utf8');
      expect(page).not.toMatch(/lst_widget_|scriptable:\/\/|\/api\/widget\/summary|Bearer /);
      const { cases } = JSON.parse(page.match(/const catalogue = (.+);\n/)[1]);
      for (const size of ['small', 'medium', 'large', 'extraLarge']) {
        for (const theme of ['light', 'dark']) {
          const prefix = `after-${size}-${theme}-`;
          expect(cases[prefix + 'below']).toContain('מתחת ליעד');
          expect(cases[prefix + 'above']).toContain('מעל היעד');
          expect(cases[prefix + 'missing']).toContain('היסטוריה חלקית');
          expect(cases[prefix + 'stale']).toContain('שמור');
          expect(cases[prefix + 'reconnect']).toContain('נדרש חיבור אישי');
          expect(cases[prefix + 'offline']).toContain('לא ניתן לטעון את התיק');
          expect(cases[prefix + 'usd']).toContain('$');
          expect(cases[prefix + 'loss']).toContain('−₪');
          expect(cases[prefix + 'below']).not.toEqual(cases[prefix + 'reconnect']);
        }
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
