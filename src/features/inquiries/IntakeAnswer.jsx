import { useEffect, useRef } from 'react';
import { Link } from '@/lib/navigation';

// The answer to a request sent with useIntake: the reference, or what went wrong and what is safe to do. A TEST submission says so.
const COPY = {
  en: {
    sent: 'HMV has received your request. Reference:', test: 'Test record, not a customer request.',
    unconfirmed: 'No confirmation came back. Your request may already have reached HMV: trying again with the same details is safe and does not create a second one.',
    unavailable: 'HMV cannot take this request here at the moment. Nothing was recorded.', failed: 'The request was not received. Please try again.',
    maybe: 'An earlier attempt may already be with HMV. If you change the details, the new request is a separate one.',
  },
  vi: {
    sent: 'HMV đã nhận yêu cầu của bạn. Mã yêu cầu:', test: 'Bản ghi thử, không phải yêu cầu của khách.',
    unconfirmed: 'Chưa có xác nhận từ máy chủ. Yêu cầu có thể đã tới HMV: gửi lại với nội dung như cũ là an toàn, không tạo thêm yêu cầu thứ hai.',
    unavailable: 'Hiện HMV chưa nhận được yêu cầu tại đây. Chưa có gì được ghi nhận.', failed: 'Yêu cầu chưa được tiếp nhận. Vui lòng gửi lại.',
    maybe: 'Lần gửi trước có thể đã tới HMV. Nếu bạn đổi nội dung, yêu cầu mới sẽ là một yêu cầu riêng.',
  },
};

/** Beside the consent checkbox of a form that sends, as on every other form of the site. */
export const PrivacyLink = ({ lang }) => <Link to="/privacy" className="text-brand underline underline-offset-2">{lang === 'vi' ? 'Thông báo quyền riêng tư' : 'Privacy notice'}</Link>;

export function IntakeAnswer({ lang, result, maybeStored }) {
  const c = COPY[lang];
  const failure = result?.failure;
  const box = useRef(/** @type {HTMLDivElement | null} */ (null));
  // The answer appears below the button, which may be the last thing on the screen.
  useEffect(() => {
    if (result) box.current?.scrollIntoView({ block: 'center' });
  }, [result]);
  return (
    <div ref={box} role="status" className="grid gap-2 text-[15px]">
      {result?.reference && <p data-intake="sent" className="font-semibold text-navy">{c.sent} {result.reference}</p>}
      {result?.test && <p>{c.test}</p>}
      {failure && failure !== 'invalid' && <p data-intake={failure} className="font-semibold text-destructive">{c[failure]}</p>}
      {failure !== 'unconfirmed' && maybeStored && <p data-intake="maybe">{c.maybe}</p>}
    </div>
  );
}
