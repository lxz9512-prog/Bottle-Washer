import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = process.env.APP_URL ?? 'http://127.0.0.1:5185/';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 420, height: 844 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(6000);
  await page.clock.install();
  const btn = name => page.getByRole('button', { name, exact: true });
  const click = name => btn(name).click();
  const dialog = page.getByRole('dialog');
  const tick = ms => page.clock.runFor(ms);
  const status = page.locator('[data-model=bw05a] .device-status');
  await page.goto(base + '#/app/cleaning-machine/models/bw05a/home');
  await click('机器清洁');
  await tick(350);
  await click('开始清洗');
  for (const name of ['上一个模式', '下一个模式', '定时启动', '开始清洗']) {
    assert.ok(await btn(name).isDisabled());
    await btn(name).evaluate(button => button.click());
  }
  await tick(1700);
  assert.equal(await page.locator('.bw-run-title').innerText(), '机器清洁');
  await click('停止');
  await dialog.getByRole('button', { name: '停止' }).click();
  await click('返回');
  assert.equal((await status.innerText()).trim(), '尚未使用');
  await click('打开 BW05A');
  await click('标准洗');
  await tick(350);
  await click('定时启动');
  await click('1h');
  await click('确认预约');
  await tick(500);
  await click('取消预约');
  assert.equal(await page.locator('.bw-recent').count(), 0);
  await click('快速洗');
  await tick(350);
  await click('开始清洗');
  await click('收起浮窗');
  await tick(1800);
  assert.equal(await page.locator('.bw-progress').count(), 0);
  await click('标准洗');
  await tick(350);
  await click('开始清洗');
  await tick(1500);
  await page.locator('.bw-progress').waitFor();
  await tick(1300);
  await page.clock.fastForward(94 * 60000);
  await tick(1200);
  await click('返回');
  assert.match(await status.innerText(), /保管中/);
  await page.evaluate(() => localStorage.setItem('BW05S_app_v1:preferences', JSON.stringify({locale: 'en'})));
  await page.reload();
  assert.match(await status.innerText(), /Storing.*72 h left/s);
  await click('Open BW05A');
  assert.equal(await page.locator('.bw-run-title').innerText(), 'Normal');
  await click('Stop');
  await dialog.getByRole('button', { name: 'Stop' }).click();
  await click('Back');
  assert.match(await status.innerText(), /Last used · /);
  await page.goto(base + '#/app/cleaning-machine/models/bw05p/water-softener');
  await page.locator('[data-installation-status]').waitFor();
  for (const screen of ['consumables', 'settings', 'home']) {
    await click('Back');
    await page.waitForURL('**/bw05p/' + screen);
  }
  await page.setViewportSize({ width: 1500, height: 1000 });
  await page.goto(base + '#/demo/cleaning-machine/models/bw05s/water-softener');
  const select = page.getByLabel('设备设计状态');
  assert.ok(await select.locator('[value=filter-expired]').isDisabled());
  await page.locator('[data-installation-status]').click();
  await page.getByRole('radio', { name: '已安装', exact: true }).click();
  await click('保存');
  await tick(1500);
  const metrics = page.locator('.bw-water-metrics strong');
  for (const [value, expected] of [['filter-expired', ['60','0%','0']], ['filter-soon',['59','2%','1']], ['normal',['24','60%','36']]]) {
    await select.selectOption(value);
    assert.deepEqual(await metrics.allTextContents(), expected);
  }
  assert.deepEqual(errors, []);
  console.log('PASS: locked launch, cancellation, work history, locale, filter deep link and simulated counts.');
} finally {
  await browser.close();
}
