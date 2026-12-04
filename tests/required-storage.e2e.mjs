import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import ts from 'typescript';

const base = process.env.APP_URL ?? 'http://127.0.0.1:5185/';
const source = ts.transpile(await readFile(new URL('../client/src/pages/DemoShowcasePage/demo-constants.ts', import.meta.url), 'utf8'), { module: ts.ModuleKind.ESNext });
const { DEFAULT_CUSTOM_MODES } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const browser = await chromium.launch({ channel: 'chrome', headless: true });
await mkdir('tests/artifacts/required-storage', { recursive: true });
try {
  for (const experience of ['app', 'demo']) for (const model of ['bw05s', 'bw05p', 'bw05a']) {
    const context = await browser.newContext({ viewport: experience === 'app' ? { width: 390, height: 844 } : { width: 1512, height: 1100 } });
    const prefix = `BW05S_${experience}_v1:` + (model === 'bw05s' ? '' : `models:${model}:`);
    await context.addInitScript(({ prefix, defaults }) => {
      const key = prefix + 'mode-preferences';
      if (localStorage.getItem(key)) return;
      const modes = ['smart', 'auto', 'rapid', 'intensive', 'sterilize-dry', 'self-clean', 'baby', 'bottles', 'food-bowl', 'delicate-wash', 'custom', 'custom-2', 'custom-3'];
      const steps = Object.fromEntries(modes.map(mode => [mode, defaults.map(step => ({ ...step, enabled: step.id !== 'keep-warm' && !mode.startsWith('custom') && (mode !== 'sterilize-dry' || step.id !== 'wash'), duration: step.id === 'keep-warm' ? 24 : step.id === 'wash' && mode === 'rapid' ? 19 : step.duration, ...(step.id === 'keep-warm' ? { min: 10 } : {}) }))]));
      localStorage.setItem(key, JSON.stringify({ names: {}, customIds: ['custom', 'custom-2', 'custom-3'], steps }));
    }, { prefix, defaults: DEFAULT_CUSTOM_MODES });
    const page = await context.newPage(), errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.clock.install({ time: new Date('2026-11-26T04:00:00Z') });
    await page.goto(`${base}#/${experience}/cleaning-machine/models/${model}/home`);
    const screen = page.locator('[data-device-screen]'), dialog = screen.getByRole('dialog');
    await screen.locator('[data-mode=auto]').waitFor();
    const open = async mode => {
      await screen.locator(`[data-mode="${mode}"] .bw-mode-open`).click();
      await dialog.waitFor(); await page.clock.runFor(350);
    };
    const close = async () => {
      await dialog.getByRole('button', { name: '收起浮窗', exact: true }).click();
      await page.clock.runFor(300); await dialog.waitFor({ state: 'hidden' });
    };
    const checkStorage = async () => {
      const checkbox = dialog.getByRole('checkbox', { name: '保管', exact: true });
      assert.equal(await checkbox.isDisabled(), true);
      assert.equal(await checkbox.getAttribute('aria-checked'), 'true');
      await checkbox.evaluate(node => node.click());
      assert.equal(await checkbox.getAttribute('aria-checked'), 'true');
      return dialog.getByRole('textbox', { name: '保管 时长', exact: true });
    };
    const modes = await screen.locator('[data-mode]').evaluateAll(nodes => nodes.map(node => node.dataset.mode));
    for (const mode of modes) {
      await open(mode);
      if (mode === 'self-clean') {
        assert.equal(await dialog.locator('.bw-storage-section').count(), 0);
        assert.deepEqual(await dialog.locator('.bw-preset-step strong').allTextContents(), ['20 分钟', '10 分钟']);
      } else {
        const duration = await checkStorage();
        assert.equal(await duration.inputValue(), '24', 'old unchecked storage is enabled while preserving its saved duration');
        const workDuration = await dialog.locator('.bw-cycle-duration').innerText();
        await dialog.getByRole('button', { name: '保管 减少', exact: true }).click();
        assert.equal(await duration.inputValue(), '23');
        await dialog.getByRole('button', { name: '保管 增加', exact: true }).click();
        assert.equal(await duration.inputValue(), '24');
        if (mode === 'auto' || mode === 'custom') {
          await duration.fill('1'); await duration.blur();
          assert.equal(await duration.inputValue(), '1', 'one hour is accepted even with a cached ten-hour minimum');
          assert.equal(await dialog.getByRole('button', { name: '保管 减少', exact: true }).isDisabled(), true);
          await dialog.getByRole('button', { name: '保管 增加', exact: true }).click();
          assert.equal(await duration.inputValue(), '2');
          await dialog.getByRole('button', { name: '保管 减少', exact: true }).click();
          assert.equal(await duration.inputValue(), '1');
          await duration.fill('0'); await duration.blur();
          assert.equal(await duration.inputValue(), '1');
          await duration.fill('73'); await duration.blur();
          assert.equal(await duration.inputValue(), '72');
        }
        await duration.fill('12'); await duration.blur();
        assert.equal(await duration.inputValue(), '12');
        assert.equal(await dialog.locator('.bw-cycle-duration').innerText(), workDuration, 'storage changes never add to cleaning cycle time');
        if (mode.startsWith('custom')) assert.equal(await dialog.getByRole('button', { name: '开始清洗', exact: true }).isDisabled(), true, 'required storage alone does not make an empty custom mode startable');
      }
      await close();
    }
    await page.reload(); await screen.locator('[data-mode=auto]').waitFor();
    await open('auto');
    let duration = await checkStorage();
    assert.equal(await duration.inputValue(), '12', 'duration persists across reload');
    await page.screenshot({ path: `tests/artifacts/required-storage/${experience}-${model}.png`, animations: 'disabled' });
    await dialog.getByRole('button', { name: '开始清洗', exact: true }).click();
    await page.clock.runFor(1800); await screen.locator('.bw-progress').waitFor();
    await screen.getByRole('button', { name: '暂停或继续清洗', exact: true }).click(); await page.clock.runFor(1200);
    await screen.getByRole('button', { name: '编辑', exact: true }).click();
    duration = await checkStorage();
    await duration.fill('20'); await duration.blur();
    await dialog.getByRole('button', { name: '完成', exact: true }).click();
    await screen.getByRole('button', { name: '编辑', exact: true }).click();
    duration = await checkStorage(); assert.equal(await duration.inputValue(), '20', 'paused edit persists the adjustable storage time');
    await close();
    await screen.getByRole('button', { name: '停止', exact: true }).click();
    await dialog.getByRole('button', { name: '停止', exact: true }).click();
    await open('custom');
    await dialog.locator('.bw-cycle-section').getByRole('checkbox').first().click();
    await dialog.getByRole('button', { name: '开始清洗', exact: true }).click();
    await page.clock.runFor(1800); await screen.locator('.bw-progress').waitFor();
    await screen.getByRole('button', { name: '暂停或继续清洗', exact: true }).click(); await page.clock.runFor(1200);
    await screen.getByRole('button', { name: '编辑', exact: true }).click();
    duration = await checkStorage(); assert.equal(await duration.inputValue(), '12');
    await duration.fill('18'); await duration.blur();
    await dialog.getByRole('button', { name: '完成', exact: true }).click();
    await screen.getByRole('button', { name: '编辑', exact: true }).click();
    duration = await checkStorage(); assert.equal(await duration.inputValue(), '18');
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`PASS: ${experience}/${model} all ${modes.length} modes, required storage, 1–72h bounds, +/- and typed time, cached preferences, reload, preset/custom paused edits and machine-clean exclusion.`);
  }
} finally { await browser.close(); }
