import { IS_CRAZYGAMES_BUILD } from '../portal';
import styles from './App.module.css';

/**
 * Links to the static privacy pages in public/. They open in a new tab, so a run is never lost. The
 * portal build has no links: the portal page itself links the public address.
 */
export const PrivacyLinks = () =>
  IS_CRAZYGAMES_BUILD ? null : (
    <p id="privacy-links" className={styles.privacyLinks}>
      <a href="/privacy.html" target="_blank" rel="noopener">
        Privacy
      </a>
      <a href="/gizlilik.html" target="_blank" rel="noopener" lang="tr">
        Gizlilik
      </a>
    </p>
  );
