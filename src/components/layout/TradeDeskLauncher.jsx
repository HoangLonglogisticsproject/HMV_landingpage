import { ClipboardList } from 'lucide-react';
import { TradeDeskButton } from '@/features/trade-desk/TradeDeskButton';
import styles from './TradeDeskLauncher.module.css';

// The way to the HMV Trade Desk from every page: a disc in the corner (in the header on a phone, where the corner has text),
// with its name beside it where the window is wide enough to leave the page's own content clear. It opens HMV's own structured inquiry, not a support chat, so it promises
// no reply time.
export function TradeDeskLauncher({ lang }) {
  return (
    <TradeDeskButton
      source="launcher"
      className={styles.launcher}
      title={lang === 'vi' ? 'Gửi yêu cầu giao thương có cấu trúc tới HMV' : 'Send HMV a structured trade inquiry'}
    >
      <ClipboardList className="size-6" aria-hidden="true" />
      <span className={styles.label}>HMV Trade Desk</span>
    </TradeDeskButton>
  );
}
