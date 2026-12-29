import { Button } from '@/components/ui/button';
import { LANGUAGE_SWITCH } from '@/lib/useLanguageHandoff';

// What stands in the place of a form whose code is loaded when the visitor gets to it.
const COPY = {
  en: { opening: 'Opening the form…', failed: 'The form could not be opened. Load the page again to continue: your choices are kept.', again: 'Load the page again' },
  vi: { opening: 'Đang mở biểu mẫu…', failed: 'Chưa mở được biểu mẫu. Bạn tải lại trang để tiếp tục, những gì đã chọn vẫn được giữ.', again: 'Tải lại trang' },
};

export const FormOpening = ({ lang }) => <output className="text-[15px] text-ink-muted">{COPY[lang].opening}</output>;

/**
 * The code did not arrive: the connection dropped, or the site was updated since the page was opened and that code no longer exists. React
 * would take the whole page away with what the visitor chose, so the lazy import falls back on this. It loads the page again, not only the
 * form, and hands their choices over to it: for a page that uses lib/useLanguageHandoff.js.
 */
export function FormNotOpened({ lang }) {
  const again = () => {
    window.dispatchEvent(new Event(LANGUAGE_SWITCH));
    window.location.reload();
  };
  return (
    <div role="alert" className="grid justify-items-start gap-3 text-[15px]">
      <p className="font-semibold text-destructive">{COPY[lang].failed}</p>
      <Button type="button" size="chip" onClick={again}>{COPY[lang].again}</Button>
    </div>
  );
}
