import { test } from 'node:test';
import assert from 'node:assert/strict';
import ts from 'typescript';
import { readFileSync } from 'node:fs';

const load = path => ts.transpile(readFileSync(new URL(path, import.meta.url), 'utf8'), { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 });
const asUrl = source => `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;
const constantsUrl = asUrl(load('../client/src/pages/DemoShowcasePage/demo-constants.ts'));
const cycleUrl = asUrl(load('../client/src/pages/DemoShowcasePage/machine-cycle.ts').replace('./demo-constants', constantsUrl));
const maintenanceUrl = asUrl(load('../client/src/pages/DemoShowcasePage/machine-maintenance.ts').replace('./machine-cycle', cycleUrl));
const waterUrl = asUrl(load('../client/src/pages/DemoShowcasePage/water-softener.ts').replace('./machine-cycle', cycleUrl));
const { DEFAULT_MAINTENANCE, updateMaintenance, needsCleaningReminder, cleaningReminderMilestone } = await import(maintenanceUrl);
const { cycleSteps } = await import(cycleUrl);
const cycle = patch => ({ ...DEFAULT_MAINTENANCE, cycleActive: false, scheduleAt: null, selectedMode: 'auto', customConfig: null, elapsedSeconds: 0, ...patch });

test('all ten-use milestones reappear after dismissal, including 50, 60 and later uses', () => {
  for (let threshold = 10; threshold <= 200; threshold += 10) {
    const state = cycle({ completedWorkCount: threshold - 1, dismissedCleaningReminderAt: threshold - 10 });
    assert.equal(needsCleaningReminder(state), false);
    const done = { ...state, cycleActive: true, elapsedSeconds: 93 * 60 };
    const maintenance = updateMaintenance(state, done);
    assert.equal(maintenance.completedWorkCount, threshold);
    assert.equal(needsCleaningReminder(maintenance), true);
    const dismissed = { ...maintenance, dismissedCleaningReminderAt: cleaningReminderMilestone(maintenance.completedWorkCount) };
    for (let count = threshold; count < threshold + 10; count++) assert.equal(needsCleaningReminder({ ...dismissed, completedWorkCount: count }), false);
  }
});

test('completed work counts once before storage and survives repeated ticks, pause and stop', () => {
  const before = cycle({ completedWorkCount: 9, cycleActive: true, elapsedSeconds: 93 * 60 - 1 });
  assert.equal(updateMaintenance(before, before).completedWorkCount, 9);
  let current = { ...before, elapsedSeconds: 93 * 60 };
  current = { ...current, ...updateMaintenance(before, current) };
  assert.equal(current.completedWorkCount, 10);
  for (const elapsedSeconds of [93 * 60, 94 * 60, 72 * 3600 + 93 * 60]) {
    const next = { ...current, elapsedSeconds };
    current = { ...next, ...updateMaintenance(current, next) };
    assert.equal(current.completedWorkCount, 10);
  }
  const stopped = { ...current, cycleActive: false, elapsedSeconds: 0 };
  assert.equal(updateMaintenance(current, stopped).completedWorkCount, 10);
  assert.equal(updateMaintenance(current, stopped).cycleUsageRecorded, false);
});

test('unfinished and scheduled work do not count; non-wash and storage-only work count when finished', () => {
  const running = cycle({ completedWorkCount: 9, cycleActive: true, elapsedSeconds: 30 });
  assert.equal(updateMaintenance(running, { ...running, cycleActive: false }).completedWorkCount, 9);
  assert.equal(updateMaintenance(running, { ...running, scheduleAt: 1000, elapsedSeconds: 999999 }).completedWorkCount, 9);
  const sterilize = cycle({ cycleActive: true, selectedMode: 'sterilize-dry', elapsedSeconds: 64 * 60 });
  assert.equal(updateMaintenance(sterilize, sterilize).completedWorkCount, 1);
  const storage = cycle({ cycleActive: true, selectedMode: 'custom', customConfig: cycleSteps('custom', null).map(step => ({ ...step, enabled: step.id === 'keep-warm', duration: 10 })), elapsedSeconds: 0 });
  assert.equal(updateMaintenance(storage, storage).completedWorkCount, 0);
  assert.equal(updateMaintenance(storage, { ...storage, elapsedSeconds: 10 * 3600 }).completedWorkCount, 1);
  const empty = { ...storage, customConfig: cycleSteps('custom', null), elapsedSeconds: 100000 };
  assert.equal(updateMaintenance(empty, empty).completedWorkCount, 0);
});

test('machine clean resets on actual start, even if cancelled; selecting or scheduling does not reset', () => {
  const state = cycle({ completedWorkCount: 60, dismissedCleaningReminderAt: 50 });
  const selected = { ...state, selectedMode: 'self-clean' };
  assert.equal(updateMaintenance(state, selected).completedWorkCount, 60);
  const scheduled = { ...selected, scheduleAt: 12345 };
  assert.equal(updateMaintenance(selected, scheduled).completedWorkCount, 60);
  const running = { ...scheduled, cycleActive: true, scheduleAt: null };
  const reset = { ...running, ...updateMaintenance(scheduled, running) };
  assert.deepEqual(updateMaintenance(scheduled, running), DEFAULT_MAINTENANCE);
  assert.deepEqual(updateMaintenance(reset, { ...reset, cycleActive: false }), DEFAULT_MAINTENANCE);
  assert.deepEqual(updateMaintenance(reset, { ...reset, elapsedSeconds: 30 * 60 }), DEFAULT_MAINTENANCE);
});

function loadStore(isApp, disk = new Map()) {
  const modelUrl = asUrl(`
    let active='bw05s';
    export const MACHINE_MODELS=['bw05s','bw05p','bw05a'].map(id=>({id}));
    export const getMachineModel=()=>({id:active});
    export const activateMachineModel=id=>active=id;
    export const supportsMode=mode=>mode!=='unsupported';
    export const machineLocal={get:(key,fallback,id=active)=>globalThis.__maintenanceDisk.get(id+':'+key)??fallback,set:(key,value,id=active)=>globalThis.__maintenanceDisk.set(id+':'+key,structuredClone(value)),remove:(key,id=active)=>globalThis.__maintenanceDisk.delete(id+':'+key)};
    // ${Math.random()}
  `);
  globalThis.__maintenanceDisk = disk;
  const source = load('../client/src/pages/DemoShowcasePage/cleaning-machine-store.ts')
    .replace('./machine-cycle', cycleUrl)
    .replace('./machine-models', modelUrl)
    .replace('../../runtime', asUrl(`export const isApp=${isApp};`))
    .replace('./machine-maintenance', maintenanceUrl)
    .replace('./water-softener', waterUrl);
  return import(asUrl(source)).then(module => module.cleaningMachineStore);
}

test('device store persists dismissal across reloads and isolates models and resets', async () => {
  for (const isApp of [false, true]) {
    const disk = new Map();
    let store = await loadStore(isApp, disk);
    store.set({ completedWorkCount: 9 });
    store.set({ cycleActive: true, selectedMode: 'auto', isRunning: true });
    store.set({ elapsedSeconds: 93 * 60 });
    assert.equal(store.get().completedWorkCount, 10);
    store.dismissCleaningReminder();
    store.set({ elapsedSeconds: 94 * 60 });
    assert.equal(store.get().completedWorkCount, 10);
    assert.equal(store.get('bw05p').completedWorkCount, 0);
    store = await loadStore(isApp, disk);
    assert.equal(store.get().completedWorkCount, 10);
    assert.equal(needsCleaningReminder(store.get()), false);
    store.reset();
    assert.equal(store.get().completedWorkCount, 10, 'resetting page scenarios preserves maintenance history');
    store.set({ selectedMode: 'self-clean', cycleActive: true, elapsedSeconds: 0, scheduleAt: null });
    assert.equal(store.get().completedWorkCount, 0);
    assert.equal(store.get().dismissedCleaningReminderAt, 0);
    store.reset(true);
    assert.equal(store.get().completedWorkCount, 0);
    assert.equal(disk.has('bw05s:machine-maintenance'), false);
  }
});

test('water status and history persist independently per model; toggles and scenario resets keep life', async () => {
  for (const isApp of [false, true]) {
    const disk = new Map();
    let store = await loadStore(isApp, disk);
    assert.equal(store.get().waterInstallation, 'unconfirmed');
    store.set({ waterInstallation: 'installed' });
    store.set({ cycleActive: true, selectedMode: 'auto', elapsedSeconds: 0 });
    store.set({ elapsedSeconds: 93 * 60 });
    assert.equal(store.get().waterUsed, 25);
    store.set({ waterInstallation: 'not-installed' });
    store = await loadStore(isApp, disk);
    assert.equal(store.get().waterInstallation, 'not-installed');
    assert.equal(store.get().waterUsed, 25);
    assert.equal(store.get('bw05p').waterInstallation, 'unconfirmed');
    store.set({ waterInstallation: 'installed' });
    assert.equal(store.get().waterUsed, 25, 'toggle during completed storage does not add another use');
    store.reset();
    assert.equal(store.get().waterUsed, 25);
    store.set({ waterUsed: 0 });
    assert.equal(store.get().waterInstallation, 'installed');
    assert.equal(store.get().waterUsed, 0);
    store.set({ waterInstallation: 'installed', waterUsed: 60 }, 'bw05a');
    assert.equal(store.get('bw05a').waterInstallation, 'unconfirmed', 'unsupported models cannot acquire water filter state');
    store.reset(true);
    assert.equal(store.get().waterInstallation, 'unconfirmed');
    assert.equal(disk.has('bw05s:water-softener'), false);
  }
});

test('reload settles a completed filter use once and persists the settlement', async () => {
  const disk = new Map([
    ['bw05s:machine', { selectedMode: 'auto', cycleActive: true, scheduleAt: null, elapsedSeconds: 93 * 60, waterInstallation: 'installed', waterUsed: 24 }],
    ['bw05s:water-softener', { waterInstallation: 'installed', waterUsed: 24 }],
  ]);
  let store = await loadStore(true, disk);
  assert.equal(store.get().waterUsed, 25);
  store = await loadStore(true, disk);
  assert.equal(store.get().waterUsed, 25);
  assert.equal(disk.get('bw05s:water-softener').waterUsed, 25);
});

test('completion history ignores a reservation and a stopped run, records the exact work boundary once per model', async () => {
  const disk = new Map();
  let store = await loadStore(true, disk);
  const start = 1800000000000;
  store.set({ selectedMode: 'auto', scheduleAt: start });
  assert.equal(store.get().lastUsedMode, null);
  store.set({ scheduleAt: null, cycleActive: true, elapsedSeconds: 20, runStartedAt: start + 20000 });
  store.set({ cycleActive: false, elapsedSeconds: 0 });
  assert.equal(store.get().lastUsedAt, null);
  store.set({ cycleActive: true, runStartedAt: start });
  store.set({ elapsedSeconds: 94 * 60, runStartedAt: start + 94 * 60000 });
  const end = start + 93 * 60000;
  assert.equal(store.get().lastUsedAt, end);
  assert.equal(store.get().lastUsedMode, 'auto');
  assert.equal(store.get('bw05a').lastUsedAt, null);
  store = await loadStore(true, disk);
  store.set({ elapsedSeconds: 96 * 60, runStartedAt: start + 96 * 60000 });
  store.set({ cycleActive: false, elapsedSeconds: 0, selectedMode: 'rapid', scheduleAt: end + 300000 });
  store.set({ scheduleAt: null, selectedMode: null });
  assert.equal(store.get().lastUsedAt, end);
  assert.equal(store.get().lastUsedMode, 'auto');
  store.set({ cycleActive: true, selectedMode: 'self-clean', elapsedSeconds: 0 });
  store.set({ elapsedSeconds: 1800, runStartedAt: end + 3600000 });
  assert.equal(store.get().lastUsedMode, 'self-clean');
  assert.equal(store.get().lastUsedAt, end + 3600000);
});

test('an old launch record is not a completed wash, and usage counters are preserved', async () => {
  const disk = new Map([['bw05s:machine', { lastUsedAt: 123, lastUsedMode: 'rapid', completedWorkCount: 12 }]]);
  const store = await loadStore(true, disk);
  assert.equal(store.get().lastUsedAt, null);
  assert.equal(store.get().lastUsedMode, null);
  assert.equal(store.get().completedWorkCount, 12);
});

test('filter previews require installation and clear on removal without altering usage', async () => {
  const store = await loadStore(false);
  store.set({ presentation: 'filter-expired' });
  assert.equal(store.get().presentation, 'normal');
  const { waterRemaining } = await import(waterUrl);
  store.set({ waterInstallation: 'installed', presentation: 'filter-soon' });
  assert.equal(waterRemaining(store.get()), 1);
  store.set({ presentation: 'filter-expired' });
  assert.equal(waterRemaining(store.get()), 0);
  assert.equal(store.get().waterUsed, 24);
  store.set({ waterInstallation: 'not-installed' });
  assert.equal(store.get().presentation, 'normal');
  store.set({ waterInstallation: 'installed' });
  assert.equal(waterRemaining(store.get()), 36);
});
