import type { ReactNode } from 'react';
import { RotateCcw, Activity, CheckCircle2 } from 'lucide-react';
import { useDemo, usePage, selectScene, resetDemo } from './react';
import { scenes, scenesForOperations } from './catalog';
import { demoEngine } from './engine';

export default function ScenarioConsole({ deviceField }: { deviceField: ReactNode }) {
  const page = usePage();
  const { active, lastEvent } = useDemo();
  const options = page.operations.length
    ? [
        ...scenesForOperations(page.operations),
        ...scenes.filter((scene) => scene.stage === 'global'),
      ]
    : [];
  return (
    <section className="tool-panel console-panel" aria-label="状态控制">
      <header>
        <Activity size={16} />
        <h2>状态控制</h2>
      </header>
      <div className="tool-body">
        <div className="current-stage">
          <span className="tool-kicker">当前环节</span>
          <h3>{page.title}</h3>
        </div>
        <div className="state-fields">
          {deviceField}
          <label className="tool-field">
            网络状态
            <select
              aria-label="网络状态"
              value={
                options.some((s) => s.id === active?.scene?.id)
                  ? active?.scene?.id
                  : ''
              }
              disabled={!page.operations.length}
              onChange={(e) => selectScene(e.target.value, page.operations)}
            >
              <option value="">正常</option>
              {options.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        {!page.operations.length && (
          <p className="tool-muted">本页没有模拟请求或保存操作。</p>
        )}
        <div className={`tool-status ${active?.scene ? 'has-scene' : ''}`}>
          <strong>{active?.scene?.name ?? '正常模式'}</strong>
          <p>{active?.scene?.message ?? '未注入异常'}</p>
          {active?.scene && <p>{active.scene.recovery}</p>}
        </div>
        {active && (
          <div className="tool-actions">
            {active.status !== 'loading' && (
              <button onClick={demoEngine.retry}>重试</button>
            )}
            {active.status === 'loading' && active.preview && (
              <button
                onClick={() => {
                  const request = active.request;
                  demoEngine.normal();
                  demoEngine.run(request);
                }}
              >
                恢复连接
              </button>
            )}
            {active.request.edit && (
              <button onClick={() => active.request.edit?.()}>返回修改</button>
            )}
            <button onClick={demoEngine.normal}>取消操作</button>
          </div>
        )}
        <div className="tool-divider" />
        <div className="reset-actions">
          <button onClick={demoEngine.normal}>
            <CheckCircle2 size={15} />
            恢复正常
          </button>
          <button onClick={() => resetDemo(page.stage)}>
            <RotateCcw size={15} />
            重置当前环节
          </button>
        </div>
        <p className="tool-event" aria-live="polite">
          {lastEvent}
        </p>
      </div>
    </section>
  );
}
