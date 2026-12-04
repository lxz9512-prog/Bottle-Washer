import { test } from 'node:test';
import assert from 'node:assert/strict';
import ts from 'typescript';
import { readFileSync } from 'node:fs';

const load = path => ts.transpile(readFileSync(new URL(path, import.meta.url), 'utf8'), { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 });
const asUrl = source => `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;
const constantsUrl = asUrl(load('../client/src/pages/DemoShowcasePage/demo-constants.ts'));
const cycleUrl = asUrl(load('../client/src/pages/DemoShowcasePage/machine-cycle.ts').replace('./demo-constants', constantsUrl));
const waterUrl = asUrl(load('../client/src/pages/DemoShowcasePage/water-softener.ts').replace('./machine-cycle', cycleUrl));
const { DEFAULT_WATER_SOFTENER, normalizeWaterSoftener, updateWaterSoftener, waterRemaining } = await import(waterUrl);
const { cycleSteps } = await import(cycleUrl);
const cycle = patch => ({ ...DEFAULT_WATER_SOFTENER, cycleActive: true, selectedMode: 'auto', customConfig: null, scheduleAt: null, elapsedSeconds: 0, ...patch });

test('installation is explicitly unconfirmed; malformed counters cannot create a false life', () => {
  assert.equal(DEFAULT_WATER_SOFTENER.waterInstallation, 'unconfirmed');
  assert.deepEqual(normalizeWaterSoftener({ waterInstallation: 'detected', waterUsed: -1 }), DEFAULT_WATER_SOFTENER);
  assert.equal(waterRemaining(normalizeWaterSoftener({ waterUsed: 999 })), 0);
});

test('only installed filters count completed watery work, once before storage, including machine clean', () => {
  for (const [selectedMode, minutes] of [['auto', 93], ['sterilize-dry', 64], ['self-clean', 30]]) {
    for (const waterInstallation of ['unconfirmed', 'installed', 'not-installed']) {
      const before = cycle({ selectedMode, waterInstallation, elapsedSeconds: minutes * 60 - 1 });
      assert.equal(updateWaterSoftener(before, before).waterUsed, 24);
      const done = { ...before, elapsedSeconds: minutes * 60 };
      const settled = { ...done, ...updateWaterSoftener(before, done) };
      assert.equal(settled.waterUsed, waterInstallation === 'installed' ? 25 : 24);
      assert.equal(updateWaterSoftener(settled, { ...settled, elapsedSeconds: minutes * 60 + 3600 }).waterUsed, settled.waterUsed);
      assert.equal(updateWaterSoftener(settled, { ...settled, waterInstallation: 'installed' }).waterUsed, settled.waterUsed, 'installation during storage cannot charge past work');
    }
  }
});

test('schedule, incomplete stops, drying and storage do not consume filter life', () => {
  const before = cycle({ waterInstallation: 'installed', elapsedSeconds: 200 });
  assert.equal(updateWaterSoftener(before, { ...before, cycleActive: false }).waterUsed, 24);
  assert.equal(updateWaterSoftener(before, { ...before, scheduleAt: 123, elapsedSeconds: 99999 }).waterUsed, 24);
  for (const id of ['dry', 'keep-warm']) {
    const customConfig = cycleSteps('custom', null).map(step => ({ ...step, enabled: step.id === id }));
    const done = cycle({ waterInstallation: 'installed', selectedMode: 'custom', customConfig, elapsedSeconds: 999999 });
    assert.equal(updateWaterSoftener(before, done).waterUsed, 24);
  }
});

test('a new run resets the once-per-cycle guard, but pause/resume and replacement do not', () => {
  const done = cycle({ waterInstallation: 'installed', waterUsed: 59, waterCycleRecorded: true, elapsedSeconds: 93 * 60 });
  assert.equal(updateWaterSoftener(done, { ...done, isRunning: false }).waterUsed, 59);
  assert.equal(updateWaterSoftener(done, { ...done, waterUsed: 0 }).waterUsed, 0);
  const idle = { ...done, cycleActive: false };
  let next = { ...idle, ...updateWaterSoftener(done, idle), cycleActive: true, elapsedSeconds: 0 };
  next = { ...next, ...updateWaterSoftener(idle, next) };
  assert.equal(next.waterCycleRecorded, false);
  const complete = { ...next, elapsedSeconds: 93 * 60 };
  assert.equal(updateWaterSoftener(next, complete).waterUsed, 60);
  assert.equal(waterRemaining(updateWaterSoftener(next, { ...complete, waterUsed: 60 })), 0);
});
