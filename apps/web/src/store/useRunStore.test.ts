import { describe, expect, it } from 'vitest';
import { scoreFor, useRunStore } from './useRunStore';

const ev = (key: string, t: number) => ({ key, t });

describe('useRunStore', () => {
  it('keeps nothing for an empty run', () => {
    useRunStore.getState().recordRun('the', []);
    expect(useRunStore.getState().lastRun).toBeNull();
  });

  it('scores a blocked start like a clean run and sets the score to wpm × accuracy', () => {
    // A wrong first key blocks; the correct letters still count. Duration runs to the last correct press.
    useRunStore
      .getState()
      .recordRun('the', [ev('x', 100), ev('t', 200), ev('h', 300), ev('e', 400)], 400);
    const run = useRunStore.getState().lastRun;
    expect(run?.result).toMatchObject({
      correctChars: 3,
      errorChars: 1,
      accuracy: 50,
      durationMs: 300,
    });
    expect(run?.score).toBe(scoreFor(run!.result));
  });

  it('does not stretch the duration with presses after the end', () => {
    useRunStore.getState().recordRun('ab', [ev('a', 100), ev('b', 200), ev('z', 60000)], 200);
    expect(useRunStore.getState().lastRun?.result.durationMs).toBe(100);
  });
});
