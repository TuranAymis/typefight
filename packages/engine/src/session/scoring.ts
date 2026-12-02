import { isTypableChar, normalizeTypedText } from '../text/locale';
import type { SessionRecord, SessionResult } from './types';

const round = (value: number): number =>
  Number.isFinite(value) ? Math.round(value * 100) / 100 : 0;

const computeConsistency = (times: readonly number[]): number => {
  // Fewer than three character presses have insufficient timing samples.
  if (times.length < 3) return 0;
  const intervals: number[] = [];
  for (let index = 1; index < times.length; index += 1) {
    const interval = (times[index] ?? 0) - (times[index - 1] ?? 0);
    if (!Number.isFinite(interval) || interval < 0) return 0;
    intervals.push(interval);
  }
  const mean = intervals.reduce((sum, value) => sum + value, 0) / intervals.length;
  if (mean <= 0 || !Number.isFinite(mean)) return 0;
  const variance =
    intervals.reduce((sum, value) => sum + (value - mean) ** 2, 0) / intervals.length;
  const deviation = Math.sqrt(variance);
  return round(100 * (1 - Math.min(1, deviation / mean)));
};

/**
 * Scores one run in the blocking model the simulator and duel use (spec 2.1): the cursor waits for the expected
 * character, a wrong press is counted and blocks, Backspace does not exist, and presses after completion are ignored.
 * Accuracy is first-attempt hits divided by all counted presses (spec 2.2).
 */
export const computeResult = (record: SessionRecord): SessionResult => {
  const target = normalizeTypedText(record.targetText, record.locale);
  const times: number[] = [];
  let cursor = 0; // correct characters so far; blocking input waits on this index
  let erroredAtCursor = false;
  let typedChars = 0; // every counted press, right or wrong
  let errorChars = 0; // wrong presses
  let firstAttemptHits = 0; // correct presses at an index with no earlier wrong press
  let pendingWrong = 0; // wrong presses at the current index, not yet corrected
  let correctedErrors = 0;

  for (const event of record.events) {
    if (cursor >= target.length) break; // completed: later presses are ignored, like the reducer does
    const char = normalizeTypedText(event.key, record.locale);
    if (!isTypableChar(char, record.locale)) continue; // Shift, Backspace, Enter and other keys are not presses
    typedChars += 1;
    times.push(event.t);
    if (char === target[cursor]) {
      if (!erroredAtCursor) firstAttemptHits += 1;
      correctedErrors += pendingWrong;
      pendingWrong = 0;
      cursor += 1;
      erroredAtCursor = false;
    } else {
      errorChars += 1;
      pendingWrong += 1;
      erroredAtCursor = true;
    }
  }

  const minutes = record.durationMs / 60000;
  return {
    wpm: round(minutes > 0 ? cursor / 5 / minutes : 0),
    rawWpm: round(minutes > 0 ? typedChars / 5 / minutes : 0),
    // Empty sessions have 0% accuracy because no keypress was measured.
    accuracy: round(typedChars > 0 ? (100 * firstAttemptHits) / typedChars : 0),
    consistency: computeConsistency(times),
    typedChars: round(typedChars),
    correctChars: round(cursor),
    errorChars: round(errorChars),
    uncorrectedErrors: round(pendingWrong),
    correctedErrors: round(correctedErrors),
    backspaces: 0, // blocking input has no Backspace (spec 2.1)
    durationMs: round(record.durationMs),
  };
};
