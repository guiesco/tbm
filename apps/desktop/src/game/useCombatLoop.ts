import { useEffect, useRef, useState } from 'react';
import { StageRunner, type CombatSessionView, type SaveSnapshot } from '@tbm/game-runtime';

export function useCombatLoop(
  save: SaveSnapshot | null,
  onSaveChange: (s: SaveSnapshot) => void
): CombatSessionView | null {
  const runnerRef = useRef<StageRunner | null>(null);
  const [view, setView] = useState<CombatSessionView | null>(null);
  const stageIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!save) return;
    if (!runnerRef.current) {
      runnerRef.current = new StageRunner(save, onSaveChange);
      runnerRef.current.start(save.activeStageId);
      stageIdRef.current = save.activeStageId;
    } else {
      runnerRef.current.setSave(save);
    }
    setView(runnerRef.current.getView());
  }, [save, onSaveChange]);

  useEffect(() => {
    if (!save || !runnerRef.current) return;
    if (stageIdRef.current !== save.activeStageId) {
      stageIdRef.current = save.activeStageId;
      runnerRef.current.setSave(save);
      runnerRef.current.start(save.activeStageId);
    }
  }, [save?.activeStageId, save]);

  useEffect(() => {
    if (!save) return;
    let last = performance.now();
    let frame = 0;
    const loop = (now: number) => {
      const delta = Math.min(now - last, 100);
      last = now;
      const runner = runnerRef.current;
      if (runner) {
        runner.tick(delta).then(() => {
          setView({ ...runner.getView() });
        });
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [save]);

  return view;
}
