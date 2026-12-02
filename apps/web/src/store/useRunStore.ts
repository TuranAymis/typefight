import { create } from 'zustand';
import { computeResult, type KeyEvent, type SessionResult } from '@typefight/engine';

/** Puan = wpm × doğruluk (spec 2.2). The accuracy is a percentage here, so it is divided by 100. */
export const scoreFor = (result: SessionResult): number =>
  Math.round(result.wpm * result.accuracy) / 100;

/** The last simulator run that reached the results screen. In memory only: nothing is stored or sent. */
export interface LastRun {
  readonly result: SessionResult;
  readonly score: number;
}

export interface RunStoreState {
  lastRun: LastRun | null;
  /**
   * Scores the presses of one run. `endedAt` is the time of the last correct press (or of the end of the run), so
   * keys pressed after the text was finished do not stretch the duration. An empty run clears the last result.
   */
  recordRun: (targetText: string, events: readonly KeyEvent[], endedAt?: number) => void;
}

export const useRunStore = create<RunStoreState>((set) => ({
  lastRun: null,

  recordRun: (targetText, events, endedAt) => {
    if (events.length === 0) {
      set({ lastRun: null });
      return;
    }
    const first = events[0]?.t ?? 0;
    const end = endedAt ?? events[events.length - 1]?.t ?? first;
    const result = computeResult({
      version: 1,
      targetText,
      locale: 'en',
      events: [...events],
      durationMs: Math.max(0, end - first),
    });
    set({ lastRun: { result, score: scoreFor(result) } });
  },
}));
