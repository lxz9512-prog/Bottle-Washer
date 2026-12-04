import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const base = process.env.APP_URL ?? 'http://127.0.0.1:5185/';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
await mkdir('tests/artifacts/softener', { recursive: true });
try {
  for (const experience of ['app', 'demo']) {
    const context = await browser.newContext({ viewport: experience === 'app' ? { width: 390, height: 844 } : { width: 1512, height: 1100 } });
    const page = await context.newPage(), errors = [];
    let engineUrl;
    page.on('request', request => {
      if (new URL(request.url()).pathname === '/src/demo/engine.ts') engineUrl = request.url();
    });
    page.on('pageerror', error => errors.push(error.message));
    await page.clock.install();
    const screen = page.locator('[data-device-screen]');
    const go = async (model, route) => {
      await page.goto(`${base}#/${experience}/cleaning-machine/models/${model}/${route}`);
      await screen.locator('.bw-header').waitFor();
    };
    const dialog = screen.getByRole('dialog');
    const back = () => screen.getByRole('button', { name: '返回', exact: true }).click();
    const collapse = async () => { await dialog.getByRole('button', { name: '收起浮窗' }).click(); await page.clock.runFor(350); await dialog.waitFor({ state: 'hidden' }); };
    const openInstallation = async () => { await screen.locator('[data-installation-status]').click(); await page.clock.runFor(350); };
    const choose = name => dialog.getByRole('radio', { name, exact: true }).click();
    const save = async () => { await dialog.getByRole('button', { name: '保存', exact: true }).click(); await page.clock.runFor(1400); await dialog.waitFor({ state: 'hidden' }); };
    const state = () => page.evaluate(async () => (await import('/src/pages/DemoShowcasePage/cleaning-machine-store.ts')).cleaningMachineStore.get());
    const patch = value => page.evaluate(async value => (await import('/src/pages/DemoShowcasePage/cleaning-machine-store.ts')).cleaningMachineStore.set(value), value);

    await go('bw05s', 'settings');
    assert.match(await screen.locator('.bw-summary-item.water').innerText(), /待确认安装状态/);
    assert.equal(await screen.locator('.bw-summary-item.water .bw-summary-ring').count(), 0);
    assert.equal(await screen.locator('.bw-consumables-summary button').count(), 0, 'one summary target opens the common list');
    await screen.locator('.bw-consumables-summary').click();
    await screen.locator('.bw-consumable-card.water').waitFor();
    assert.equal(await screen.locator('.bw-consumable-card.water .bw-life-track').count(), 0);
    assert.equal(await screen.locator('.bw-consumable-card.hepa .bw-life-track').count(), 1);
    await screen.locator('.bw-consumable-card.water').click();
    await screen.locator('[data-installation-status]').waitFor();
    assert.equal(await screen.locator('.bw-water-metrics').count(), 0);
    await openInstallation();
    assert.equal(await dialog.getByRole('radio', { checked: true }).count(), 0);
    assert.ok(await dialog.getByRole('button', { name: '保存', exact: true }).isDisabled());
    await choose('已安装'); await collapse();
    assert.equal((await state()).waterInstallation, 'unconfirmed', 'closing discards selection');
    await openInstallation(); await choose('已安装');
    await dialog.getByRole('button', { name: '保存', exact: true }).click();
    await page.clock.runFor(200);
    await collapse(); await page.clock.runFor(1500);
    assert.equal((await state()).waterInstallation, 'unconfirmed', 'dismissal cancels an in-flight save');
    await openInstallation(); await choose('未安装'); await save();
    assert.equal((await state()).waterInstallation, 'not-installed');
    await page.reload(); await screen.locator('[data-installation-status]').waitFor();
    assert.match(await screen.locator('[data-installation-status]').innerText(), /未安装/);
    assert.equal(await screen.locator('.bw-water-dock').count(), 0);
    await openInstallation(); await choose('已安装'); await save();
    assert.deepEqual(await screen.locator('.bw-water-metrics strong').allTextContents(), ['24', '60%', '36']);
    await back(); await screen.locator('.bw-consumable-card.water').waitFor();
    assert.equal(await screen.locator('.bw-consumable-card.water strong').innerText(), '36');
    await back(); await screen.locator('.bw-consumables-summary').waitFor();
    assert.match(await screen.locator('.bw-summary-item.water').innerText(), /已安装 · 剩余 36 次/);
    assert.equal(await screen.locator('.bw-summary-item.water .bw-summary-ring').count(), 1);
    await go('bw05s', 'home');
    assert.equal(await screen.locator('.bw-supply-bars').count(), 0, 'control-page consumables are hidden');
    await go('bw05s', 'water-softener');
    await screen.getByRole('button', { name: '已更换新滤芯', exact: true }).click();
    await dialog.getByRole('button', { name: '取消', exact: true }).click();
    assert.equal((await state()).waterUsed, 24, 'replacement needs confirmation');

    if (experience === 'demo') {
      await page.evaluate(async url => {
        // Use the UI's module URL, including Vite's HMR timestamp, to avoid
        // creating a second scenario engine after a local source update.
        if (!url) throw new Error('UI scenario engine was not loaded');
        (await import(url)).demoEngine.arm('settings.consumables');
      }, engineUrl);
    }
    await screen.getByRole('button', { name: '已更换新滤芯', exact: true }).click();
    await dialog.getByRole('button', { name: '确认已更换', exact: true }).click();
    assert.ok(await dialog.getByRole('button', { name: '保存中…', exact: true }).isDisabled());
    await page.clock.runFor(1400);
    if (experience === 'demo') {
      assert.equal((await state()).waterUsed, 24, 'failed request cannot reset history');
      await dialog.getByRole('button', { name: '重试', exact: true }).click();
      await page.clock.runFor(1400);
    }
    await dialog.waitFor({ state: 'hidden' });
    assert.equal((await state()).waterUsed, 0);
    assert.deepEqual(await screen.locator('.bw-water-metrics strong').allTextContents(), ['0', '100%', '60']);

    // Real clock settlement still works while viewing a settings/detail page.
    await patch({ cycleActive: true, selectedMode: 'auto', customConfig: null, scheduleAt: null, isRunning: true, elapsedSeconds: 93 * 60 - 2, runStartedAt: await page.evaluate(() => Date.now()) });
    await page.clock.runFor(3500);
    assert.equal((await state()).waterUsed, 1);
    await page.clock.runFor(2500);
    assert.equal((await state()).waterUsed, 1, 'storage ticks cannot double count');
    await patch({ cycleActive: false, elapsedSeconds: 0, runStartedAt: null, isRunning: false });
    await openInstallation(); await choose('未安装'); await save();
    await patch({ cycleActive: true, selectedMode: 'auto', elapsedSeconds: 93 * 60 - 2, isRunning: true, runStartedAt: await page.evaluate(() => Date.now()) });
    await page.clock.runFor(3500);
    assert.equal((await state()).waterUsed, 1, 'not installed pauses counting');
    await openInstallation(); await choose('已安装'); await save();
    assert.equal((await state()).waterUsed, 1, 'toggle preserves history without retroactive charging');
    await patch({ cycleActive: false, elapsedSeconds: 0, isRunning: false, runStartedAt: null, waterUsed: 60 });
    await screen.locator('.bw-feedback-banner').waitFor();
    await screen.getByRole('button', { name: '关闭提醒', exact: true }).click();
    await openInstallation(); await choose('未安装'); await save();
    assert.equal(await screen.locator('.bw-feedback-banner').count(), 0, 'not installed suppresses due reminders');
    await openInstallation(); await choose('已安装'); await save();
    assert.equal((await state()).waterUsed, 60, 'toggle never resets life');
    await screen.getByRole('button', { name: '关闭提醒', exact: true }).click();

    for (const locale of ['zh', 'en']) {
      await page.evaluate(async locale => (await import('/src/pages/DemoShowcasePage/locale-store.ts')).localeStore.set({ locale }), locale);
      for (const width of experience === 'app' ? [320, 390, 430] : [1512]) {
        await page.setViewportSize({ width, height: experience === 'app' ? 844 : 1100 });
        await screen.locator('[data-installation-status]').click();
        await page.clock.runFor(350);
        assert.ok(await dialog.evaluate(node => node.scrollWidth <= node.clientWidth));
        assert.ok(await dialog.locator('.bw-primary').evaluate(node => node.getBoundingClientRect().width >= node.closest('.bw-sheet').clientWidth - 40), 'save spans the sheet');
        assert.ok(await screen.evaluate(node => node.scrollWidth <= node.clientWidth));
        await page.screenshot({ path: `tests/artifacts/softener/${experience}-${locale}-${width}.png`, animations: 'disabled' });
        await dialog.getByRole('button', { name: locale === 'en' ? 'Collapse panel' : '收起浮窗', exact: true }).click();
        await page.clock.runFor(350);
      }
    }
    await page.evaluate(async () => (await import('/src/pages/DemoShowcasePage/locale-store.ts')).localeStore.set({ locale: 'zh' }));
    await go('bw05p', 'water-softener');
    assert.equal((await state()).waterInstallation, 'unconfirmed', 'model records are independent');
    await go('bw05a', 'water-softener');
    await screen.locator('.bw-consumable-card.hepa').waitFor();
    assert.equal(await screen.locator('.bw-consumable-card.water, [data-installation-status]').count(), 0);
    await screen.locator('.bw-consumable-card.hepa').click();
    assert.equal(await dialog.getByRole('radio').count(), 0, 'HEPA keeps its existing detail');
    if (experience === 'app') {
      await page.goto(`${base}#/demo/cleaning-machine/models/bw05s/water-softener`);
      await screen.locator('[data-installation-status]').waitFor();
      assert.equal((await state()).waterInstallation, 'unconfirmed', 'desktop and mobile records are independent');
    }
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log('PASS: scheme-one navigation, explicit installation/cancel/save/reload, shared summaries, replacement confirmation/failure/retry, clock counting, due reminders, model isolation, HEPA unchanged, bilingual PC/mobile layouts.');
} finally { await browser.close(); }
