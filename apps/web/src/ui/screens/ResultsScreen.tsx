import { useAppStore } from '../../store';
import { useRunStore } from '../../store/useRunStore';
import styles from './Screens.module.css';

export const ResultsScreen = () => {
  const setScreen = useAppStore((state) => state.setScreen);
  const lastRun = useRunStore((state) => state.lastRun);

  return (
    <div className={styles.screenContainer} id="screen-results">
      <span className={`${styles.badge} ${styles.badgeResults}`}>Run Analysis</span>
      <h1 className={styles.title}>Combat Results</h1>
      <p className={styles.description}>
        Session debrief, performance telemetry, and integrity breakdown.
      </p>

      {lastRun ? (
        <div className={styles.statsRow} id="run-results">
          <div className={styles.statsPill}>
            <span>WPM:</span>
            <span id="result-wpm" className={styles.statsValue}>
              {lastRun.result.wpm}
            </span>
          </div>
          <div className={styles.statsPill}>
            <span>Raw WPM:</span>
            <span id="result-raw-wpm" className={styles.statsValue}>
              {lastRun.result.rawWpm}
            </span>
          </div>
          <div className={styles.statsPill}>
            <span>Accuracy:</span>
            <span
              id="result-accuracy"
              className={styles.statsValue}
            >{`${lastRun.result.accuracy}%`}</span>
          </div>
          <div className={styles.statsPill}>
            <span>Score:</span>
            <span id="result-score" className={styles.statsValue}>
              {lastRun.score}
            </span>
          </div>
          <div className={styles.statsPill}>
            <span>Errors:</span>
            <span id="result-errors" className={styles.statsValue}>
              {`${lastRun.result.correctedErrors} corrected · ${lastRun.result.uncorrectedErrors} open`}
            </span>
          </div>
          <div className={styles.statsPill}>
            <span>Time:</span>
            <span id="result-duration" className={styles.statsValue}>
              {`${(lastRun.result.durationMs / 1000).toFixed(1)} s`}
            </span>
          </div>
        </div>
      ) : (
        <div className={styles.placeholderBox} id="run-results">
          <p className={styles.cardDesc}>
            No run yet. Type in the Simulator and finish it to see your results.
          </p>
        </div>
      )}

      <div className={styles.actionRow}>
        <button
          id="nav-results-to-menu"
          className={`${styles.button} ${styles.primaryButton}`}
          onClick={() => setScreen('menu')}
        >
          Return to Menu
        </button>
        <button
          id="nav-results-to-sim"
          className={`${styles.button} ${styles.secondaryButton}`}
          onClick={() => setScreen('simulator')}
        >
          Try Simulator
        </button>
        <button
          id="nav-results-to-gauntlet"
          className={`${styles.button} ${styles.secondaryButton}`}
          onClick={() => setScreen('gauntlet')}
        >
          Try Gauntlet
        </button>
      </div>
    </div>
  );
};
