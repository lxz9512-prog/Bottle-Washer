import { useRef, useState, useSyncExternalStore } from 'react';
import { Check, ChevronRight, Droplets, LoaderCircle } from 'lucide-react';
import { DeviceHeader, DeviceSheet, DeviceSurface, useDeviceCopy } from './DeviceUI';
import { cleaningMachineStore } from './cleaning-machine-store';
import { WATER_FILTER_LIFE, waterRemaining, type WaterInstallation } from './water-softener';
import { OperationState, useDemo, useOperation } from '../../demo/react';
import { demoEngine } from '../../demo/engine';
import { usePhoneToast } from './usePhoneToast';

export default function WaterSoftenerScreen({ onBack }: { onBack: () => void }) {
  const water = useSyncExternalStore(cleaningMachineStore.subscribe, cleaningMachineStore.getSnapshot);
  const { copy } = useDeviceCopy();
  const { showToast, ToastElement } = usePhoneToast();
  const [panel, setPanel] = useState<'installation' | 'replacement' | null>(null);
  const [draft, setDraft] = useState<WaterInstallation>(water.waterInstallation);
  const action = useRef<'installation' | 'replacement'>('installation');
  const { active } = useDemo();
  const pending = active?.request.operation === 'consumables.save' && active.status === 'loading';
  const installed = water.waterInstallation === 'installed';
  const remaining = waterRemaining(water);
  const status = installed ? copy('Installed', '已安装') : water.waterInstallation === 'not-installed' ? copy('Not installed', '未安装') : copy('Not confirmed', '待确认');
  const openInstallation = () => { action.current = 'installation'; setDraft(water.waterInstallation); setPanel('installation'); };
  const cancelOperation = () => {
    if (demoEngine.getSnapshot().active?.request.operation === 'consumables.save') demoEngine.normal();
  };
  const close = () => {
    cancelOperation();
    setPanel(null);
  };
  const save = useOperation({
    operation: 'consumables.save', stage: 'settings', label: '保存软水滤芯设置',
    ready: () => panel === 'replacement' ? installed : panel === 'installation' && draft !== 'unconfirmed',
    edit: openInstallation,
    success: () => {
      if (action.current === 'replacement') {
        cleaningMachineStore.set({ waterUsed: 0, ...(water.presentation.startsWith('filter-') ? { presentation: 'normal' as const } : {}) });
        showToast(copy('Filter life reset', '滤芯使用次数已重置'));
      } else {
        cleaningMachineStore.set({ waterInstallation: draft });
        showToast(copy('Installation status saved', '安装状态已保存'));
      }
      setPanel(null);
    },
  });
  return <DeviceSurface>
    {ToastElement}
    <DeviceHeader title={copy('Water Softener Filter', '软水滤芯')} onBack={onBack} />
    <div className="bw-scroll bw-water-detail water" data-connector="content">
      <section className="bw-water-overview">
        <div className="bw-water-illustration"><Droplets size={48} strokeWidth={1.3} aria-hidden="true" /></div>
        {installed ? <>
          <div className="bw-water-metrics"><div><strong>{WATER_FILTER_LIFE - remaining}</strong><span>{copy('Uses recorded', '已使用次数')}</span></div><div><strong>{Math.round(remaining / WATER_FILTER_LIFE * 100)}<small>%</small></strong><span>{copy('Remaining', '剩余寿命')}</span></div><div><strong>{remaining}</strong><span>{copy('Uses left', '剩余次数')}</span></div></div>
          <div className="bw-life-track"><span style={{ width: `${remaining / WATER_FILTER_LIFE * 100}%` }} /></div>
          {remaining === 0 && <p className="bw-water-expired">{copy('Filter life reached. Replace the filter, then confirm below.', '滤芯使用次数已达上限，请更换新滤芯后在下方确认。')}</p>}
          <p>{copy('Softens wash water to help reduce mineral deposits.', '软化清洗用水，减少水垢沉积。')}</p>
        </> : <><h2>{water.waterInstallation === 'unconfirmed' ? copy('Confirm installation status', '请确认滤芯安装状态') : status}</h2><p>{water.waterInstallation === 'not-installed' ? copy('Usage tracking and replacement reminders are paused. Your previous record is kept.', '已暂停使用次数统计和更换提醒，原有使用记录会保留。') : copy('Set the status below based on whether a water softener filter is fitted in your device.', '请根据设备中软水滤芯的实际安装情况，设置下方安装状态。')}</p></>}
      </section>
      <div className="bw-water-rated"><span>{copy('Rated life', '额定寿命')}</span><span>{copy(`${WATER_FILTER_LIFE} uses`, `${WATER_FILTER_LIFE} 次`)}</span></div>
      <button className="bw-water-install-row" data-installation-status onClick={openInstallation}><span>{copy('Installation status', '安装状态')}</span><strong>{status}</strong><ChevronRight size={16} aria-hidden="true" /></button>
      <section className="bw-water-help"><h2>{copy('Managing your filter', '滤芯使用说明')}</h2><p>{copy('Follow the device manual to install or remove the filter, then update its installation status here.', '请按设备说明书安装或取出滤芯，再在此更新安装状态。')}</p><p>{copy('Changing the installation status keeps your usage record. After fitting a new filter, tap “Replaced with a new filter” to reset its life.', '修改安装状态不会重置使用记录。更换新滤芯后，请点击“已更换新滤芯”重置使用次数。')}</p></section>
    </div>
    {installed && <div className="bw-dock bw-water-dock"><button className="bw-primary" data-connector="action" onClick={() => { action.current = 'replacement'; setPanel('replacement'); }}>{copy('Replaced with a new filter', '已更换新滤芯')}</button></div>}
    {panel === 'installation' && <DeviceSheet title={copy('Water softener installation', '软水滤芯安装状态')} onClose={close} onDismiss={cancelOperation} footer={<button className="bw-primary" disabled={draft === 'unconfirmed' || pending} onClick={() => { action.current = 'installation'; save(); }}>{pending && <LoaderCircle size={16} className="animate-spin" />}{pending ? copy('Saving…', '保存中…') : copy('Save', '保存')}</button>}>
      <p className="bw-sheet-context">{copy('Select the actual installation status of your filter.', '请根据设备滤芯的实际安装情况设置。')}</p>
      <div className="bw-install-options" role="radiogroup" aria-label={copy('Installation status', '安装状态')}>{(['installed', 'not-installed'] as const).map(value => <button key={value} role="radio" aria-checked={draft === value} disabled={pending} onClick={() => setDraft(value)}><span>{value === 'installed' ? copy('Installed', '已安装') : copy('Not installed', '未安装')}</span><span className={`bw-install-radio ${draft === value ? 'selected' : ''}`}>{draft === value && <Check size={12} />}</span></button>)}</div>
      <p className="bw-water-sheet-hint">{copy('Changing this setting keeps your usage record. Reset the life separately after fitting a new filter.', '修改安装状态会保留原有使用记录。更换新滤芯后，请单独重置使用次数。')}</p>
      <OperationState operation="consumables.save" />
    </DeviceSheet>}
    {panel === 'replacement' && <DeviceSheet title={copy('New filter installed?', '已更换新滤芯？')} onClose={close} onDismiss={cancelOperation} footer={<><button className="bw-primary" disabled={pending} onClick={() => { action.current = 'replacement'; save(); }}>{pending && <LoaderCircle size={16} className="animate-spin" />}{pending ? copy('Saving…', '保存中…') : copy('Confirm replacement', '确认已更换')}</button><button className="bw-text-button" onClick={close}>{copy('Cancel', '取消')}</button></>}>
      <p className="bw-sheet-context">{copy(`Only confirm after fitting a new water softener filter. This resets the recorded uses to 0 and the remaining life to ${WATER_FILTER_LIFE} uses.`, `请确认已实际更换新的软水滤芯。确认后，已使用次数归零，剩余次数恢复为 ${WATER_FILTER_LIFE} 次。`)}</p>
      <OperationState operation="consumables.save" />
    </DeviceSheet>}
  </DeviceSurface>;
}
