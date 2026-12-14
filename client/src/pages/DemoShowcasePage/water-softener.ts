import { cycleMinutes, cycleSteps } from './machine-cycle';
import type { SubModeConfig } from './demo-constants';

export type WaterInstallation = 'unconfirmed' | 'installed' | 'not-installed';
export interface WaterSoftener {
  waterInstallation: WaterInstallation;
  waterUsed: number;
  waterCycleRecorded: boolean;
}
export const WATER_FILTER_LIFE = 60;
export const DEFAULT_WATER_SOFTENER: WaterSoftener = {
  waterInstallation: 'unconfirmed',
  // Preserve the Demo's existing 36-uses-left example; installation is never inferred.
  waterUsed: 24,
  waterCycleRecorded: false,
};
export function normalizeWaterSoftener(value: Partial<WaterSoftener>): WaterSoftener {
  return {
    waterInstallation: value.waterInstallation === 'installed' || value.waterInstallation === 'not-installed' ? value.waterInstallation : 'unconfirmed',
    waterUsed: Number.isSafeInteger(value.waterUsed) && value.waterUsed! >= 0 ? Math.min(WATER_FILTER_LIFE, value.waterUsed!) : DEFAULT_WATER_SOFTENER.waterUsed,
    waterCycleRecorded: value.waterCycleRecorded === true,
  };
}
// PC previews only override the display. Lifetime bookkeeping always uses waterUsed.
export function waterRemaining(value: WaterSoftener & { presentation?: string }) {
  if (value.waterInstallation === 'installed') {
    if (value.presentation === 'filter-expired') return 0;
    if (value.presentation === 'filter-soon') return 1;
  }
  return WATER_FILTER_LIFE - value.waterUsed;
}

interface WaterCycle extends WaterSoftener {
  cycleActive: boolean;
  scheduleAt: number | null;
  selectedMode: string | null;
  customConfig: SubModeConfig[] | null;
  elapsedSeconds: number;
}
export function updateWaterSoftener(previous: WaterCycle, next: WaterCycle): WaterSoftener {
  const water = normalizeWaterSoftener(next);
  const starting = next.cycleActive && next.scheduleAt === null && (!previous.cycleActive || previous.scheduleAt !== null);
  if (!next.cycleActive || starting) water.waterCycleRecorded = false;
  if (!next.cycleActive || next.scheduleAt !== null || !next.selectedMode || water.waterCycleRecorded) return water;
  const steps = cycleSteps(next.selectedMode, next.customConfig);
  const seconds = cycleMinutes(steps) * 60;
  if (seconds <= 0 || next.elapsedSeconds < seconds) return water;
  const usesWater = steps.some(step => step.enabled && (step.id === 'wash' || step.id === 'sterilize'));
  // Mark completion even without a filter, so later installing one during storage
  // cannot charge this finished cycle. Drying/storage alone do not use the filter.
  return { ...water, waterCycleRecorded: true, waterUsed: Math.min(WATER_FILTER_LIFE, water.waterUsed + (usesWater && water.waterInstallation === 'installed' ? 1 : 0)) };
}
