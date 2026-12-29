import { useEffect, useRef } from 'react';
import { Link } from '@/lib/navigation';

// The answer to a request sent with useIntake: the reference, or what went wrong and what is safe to do. A TEST submission says so.
const COPY = {
  en: {
    sent: 'HMV has received your request. Reference:', test: 'Test record, not a customer request.',
    unconfirmed: 'We couldn’t confirm your submission. Please retry on this form without changing your details.',
    unavailable: 'HMV cannot take this request here at the moment. Nothing was recorded.', failed: 'The request was not received. Please try again.',
    maybe: 'The result of an earlier attempt is not known, and HMV may already have it. What you send now can be recorded as a separate request; HMV compares the two.',
  },
  vi: {
    sent: 'HMV đã nhận yêu cầu của bạn. Mã yêu cầu:', test: 'Bản ghi thử, không phải yêu cầu của khách.',
    unconfirmed: 'HMV chưa xác nhận được kết quả. Bạn có thể thử gửi lại ngay trên biểu mẫu này, giữ nguyên thông tin.',
    unavailable: 'Hiện HMV chưa nhận được yêu cầu tại đây. Chưa có gì được ghi nhận.', failed: 'Yêu cầu chưa được tiếp nhận. Vui lòng gửi lại.',
    maybe: 'Lần gửi trước chưa rõ kết quả và có thể đã tới HMV. Yêu cầu gửi bây giờ có thể được ghi thành hồ sơ riêng, HMV sẽ đối chiếu.',
  },
};

/** Beside the consent checkbox of a form that sends, as on every other form of the site. */
export const PrivacyLink = ({ lang }) => <Link to="/privacy" className="text-brand underline underline-offset-2">{lang === 'vi' ? 'Thông báo quyền riêng tư' : 'Privacy notice'}</Link>;

export function IntakeAnswer({ lang, result, maybeStored }) {
  const c = COPY[lang];
  const failure = result?.failure;
  const box = useRef(/** @type {HTMLOutputElement | null} */ (null));
  // The answer appears below the button, which may be the last thing on the screen.
  useEffect(() => {
    if (result) box.current?.scrollIntoView({ block: 'center' });
  }, [result]);
  return (
    <output ref={box} className="grid gap-2 text-[15px]">
      {result?.reference && <p data-intake="sent" className="font-semibold text-navy">{c.sent} <span className="whitespace-nowrap">{result.reference}</span></p>}
      {result?.test && <p>{c.test}</p>}
      {failure && failure !== 'invalid' && <p data-intake={failure} className="font-semibold text-destructive">{c[failure]}</p>}
      {failure !== 'unconfirmed' && maybeStored && <p data-intake="maybe">{c.maybe}</p>}
    </output>
  );
}
