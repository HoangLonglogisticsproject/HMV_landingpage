import { useEffect, useEffectEvent, useState } from 'react';
import { ConsentField, FormField } from '@/components/common/FormField';
import { H3 } from '@/components/common/pageClasses';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { QueryProvider } from '@/components/common/QueryProvider';
import { IntakeAnswer, PrivacyLink } from '@/features/inquiries/IntakeAnswer';
import { CONSENT_VERSION } from '@/features/inquiries/consentText';
import { useIntake } from '@/features/inquiries/useIntake';
import { trackLead } from '@/lib/analytics';
import { visitContext } from '@/features/trade-desk/visit';
import { cn } from '@/lib/utils';
import { GIFT_SERVICE, giftLead, giftRecord, validateGift } from './contract';
import { APPS } from './form';
import { ASKS } from './rules';

// Who HMV answers, and the button that sends a gift parcel request. `intake`: HMV takes requests, and it goes to POST /api/gift-parcel.
// Otherwise a review copy only: what HMV would record, worked out on this device by the same contract, with no network call and made-up details.
const COPY = {
  en: {
    intake: { text: 'HMV reviews your items and replies with what can go and the next step. Sending is not acceptance of the parcel, a price or an arrival date. Leave out the recipient’s details.', send: 'Send request', refused: { laneNotOpen: 'HMV is not taking requests for this destination at the moment. Nothing was sent.', laneChanged: 'The schedule for this destination has just changed. Nothing was sent: please check your parcel again.', outOfScope: 'One of the items is outside this service. Nothing was sent: please check your parcel again.' } },
    title: 'Trial intake (simulation)', text: 'For HMV’s review only, with made-up details. Nothing leaves this device.',
    ask: 'What do you need from HMV?', asks: { advice: 'Advice on sending this gift', quote: 'A quotation' },
    name: 'Contact name *', reach: 'Leave an email address or a phone number: one of the two is enough.', email: 'Email', phone: 'Phone (with country code)', app: 'Also contact me on', none: 'No messaging app',
    consent: 'HMV may process this inquiry and reply to me. *', messaging: app => `HMV may contact me on ${app} about this inquiry.`,
    sample: 'Use made-up details', send: 'Simulate sending', done: 'Simulated. Not sent to HMV.',
    errors: { 'contact.name': 'Enter a name.', 'contact.reach': 'Enter an email address or a phone number.', 'contact.email': 'Check the email address.', 'contact.phone': 'Check the phone number.', 'contact.messaging': 'The messaging app needs a phone number.', 'consent.contact': 'This consent is required.', 'consent.messaging': 'Agree to be contacted on this app, or choose no app.' },
    refused: { laneNotOpen: 'Refused by the server rules: this lane takes no requests.', laneChanged: 'Refused by the server rules: the lane changed since the check. Check again.', outOfScope: 'Refused by the server rules: outside the service.' },
  },
  vi: {
    intake: { text: 'HMV xem món quà và phản hồi món nào gửi được, bước tiếp theo là gì. Gửi yêu cầu chưa phải là HMV nhận kiện, báo cước hay hẹn ngày đến. Chưa cần ghi thông tin người nhận.', send: 'Gửi yêu cầu', refused: { laneNotOpen: 'HMV hiện chưa nhận yêu cầu cho điểm đến này. Yêu cầu chưa được gửi.', laneChanged: 'Lịch của tuyến này vừa thay đổi. Yêu cầu chưa được gửi, vui lòng kiểm tra lại kiện quà.', outOfScope: 'Có món nằm ngoài phạm vi dịch vụ. Yêu cầu chưa được gửi, vui lòng kiểm tra lại kiện quà.' } },
    title: 'Tiếp nhận thử (mô phỏng)', text: 'Chỉ dành cho HMV duyệt, dùng thông tin giả. Không có dữ liệu nào rời khỏi thiết bị này.',
    ask: 'Bạn cần HMV hỗ trợ gì?', asks: { advice: 'Tư vấn cách gửi', quote: 'Báo giá cước gửi' },
    name: 'Tên người liên hệ *', reach: 'Để lại email hoặc số điện thoại, một trong hai là đủ.', email: 'Email', phone: 'Điện thoại (kèm mã quốc gia)', app: 'Liên hệ thêm qua', none: 'Không dùng ứng dụng',
    consent: 'Tôi đồng ý để HMV xử lý và phản hồi yêu cầu. *', messaging: app => `Tôi đồng ý để HMV liên hệ qua ${app} về yêu cầu này.`,
    sample: 'Điền thông tin giả', send: 'Gửi thử (mô phỏng)', done: 'Đã mô phỏng. Chưa gửi tới HMV.',
    errors: { 'contact.name': 'Nhập tên.', 'contact.reach': 'Nhập email hoặc số điện thoại.', 'contact.email': 'Kiểm tra lại email.', 'contact.phone': 'Kiểm tra lại số điện thoại.', 'contact.messaging': 'Ứng dụng nhắn tin cần số điện thoại.', 'consent.contact': 'Cần có sự đồng ý này.', 'consent.messaging': 'Đồng ý để HMV liên hệ qua ứng dụng này, hoặc chọn không dùng ứng dụng.' },
    refused: { laneNotOpen: 'Quy tắc máy chủ từ chối: tuyến này không nhận yêu cầu.', laneChanged: 'Quy tắc máy chủ từ chối: tuyến đã đổi trạng thái sau lần kiểm tra. Hãy kiểm tra lại.', outOfScope: 'Quy tắc máy chủ từ chối: ngoài phạm vi dịch vụ.' },
  },
};
/** The control to correct for each code of the contract. */
const CONTROL = { 'contact.name': 'name', 'contact.reach': 'email', 'contact.email': 'email', 'contact.phone': 'phone', 'contact.messaging': 'phone', 'consent.contact': 'consent', 'consent.messaging': 'messaging' };
const domId = control => `request-${control}`;

/**
 * `person`, `onPerson`: who to answer, held by the page, so that correcting the parcel does not empty them. `ready()`: checks the parcel once
 * more, shows what is missing there and answers whether it can be sent. `lane` and `offer`: what the visitor was told of the lane and what
 * the request is for, which the contract compares with what it finds. `from`: the word of the link they came by. `onSent`: with the accepted
 * answer; `onStale`: the server refused what the page still offers.
 */
export const GiftRequest = props => <QueryProvider><RequestForm {...props} /></QueryProvider>;

function RequestForm({ lang, form, lane, offer, from, ready, now, lanes, intake, person, onPerson, onSent, onStale }) {
  const c = { ...COPY[lang], ...(intake && COPY[lang].intake) };
  const real = useIntake('/api/gift-parcel');
  const [errors, setErrors] = useState([]);
  const [rows, setRows] = useState(null);
  const change = patch => {
    setRows(null);
    setErrors([]);
    real.clear();
    onPerson({ ...person, ...patch });
  };
  const submit = async draft => {
    const accepted = await real.send(draft);
    trackLead(accepted, { product: GIFT_SERVICE.id, locale: lang, route: 'gift_parcel', destination: form.route.toLowerCase(), role: form.role });
    if (accepted) onSent(accepted);
  };
  const { failure, fields = [] } = real.result ?? {};
  const stale = useEffectEvent(onStale);
  useEffect(() => {
    if (failure === 'invalid' || failure === 'unavailable') stale();
  }, [failure]);
  const send = async event => {
    event.preventDefault();
    if (real.sending) return;
    const { ask, app, consent, messaging, ...contact } = person;
    const at = now();
    const draft = {
      ...form, ask, lane, offer, from, service: GIFT_SERVICE.id, locale: lang,
      contact: { ...contact, ...(app && { preference: app, messaging: contact.phone }) },
      consent: { contact: consent, version: CONSENT_VERSION, ...(app && { messaging }) },
      context: visitContext(),
    };
    const answer = validateGift({ ...draft, idempotencyKey: 'checked-on-the-device' }, at, { lanes });
    setRows(null);
    setErrors(answer.ok ? [] : answer.errors);
    if (!ready()) return;
    if (!answer.ok) {
      document.getElementById(domId(CONTROL[answer.errors.find(code => CONTROL[code])]))?.focus();
      return;
    }
    if (intake) {
      await submit(draft);
      return;
    }
    const record = giftRecord(answer.value, { reference: 'TEST-0001', createdAt: new Date(at).toISOString(), recordType: 'TEST' });
    const lead = giftLead(record);
    setRows([
      ['Lead Group', lead.leadGroup], ['Brand', lead.brand], ['Service Category', lead.serviceCategory], ['Inquiry Type', lead.inquiryType],
      ['Service', record.service.name], ['Destination', record.destination], ['Origin', record.origin], ['Notes', record.notes], ['Record Type', record.recordType],
      ['CTA Source', record.source.cta], ['Landing Page', record.source.landingPage], ['UTM', Object.values(record.source.utm).filter(Boolean).join(' / ') || '-'], ['Messaging Contact Consent', record.consent.messagingContact],
    ]);
  };
  // The server's word on a field counts like the form's own.
  const wrong = [...errors, ...fields];
  const error = field => (wrong.includes(field) ? c.errors[field] : undefined);
  const input = (field, props, also) => (
    <FormField id={domId(field)} label={c[field]} error={error(`contact.${field}`) ?? (also && error(also))}>
      {aria => <Input id={domId(field)} value={person[field]} onChange={e => change({ [field]: e.target.value })} {...props} {...aria} />}
    </FormField>
  );
  return (
    <form noValidate onSubmit={send} data-trial={intake ? undefined : true} data-intake-form={intake || undefined} className={cn('grid gap-4', !intake && 'rounded-xl border border-dashed border-amber-400 p-4')}>
      {!intake && <h4 className={H3}>{c.title}</h4>}
      <p className="text-sm text-ink-muted">{c.text}</p>
      <FormField id={domId('ask')} label={c.ask}>
        {() => (
          <NativeSelect id={domId('ask')} value={person.ask} onChange={e => change({ ask: e.target.value })}>
            {ASKS.map(id => <option key={id} value={id}>{c.asks[id]}</option>)}
          </NativeSelect>
        )}
      </FormField>
      {input('name', { maxLength: 100, autoComplete: 'name' })}
      <p className="text-sm font-semibold text-ink">{c.reach}</p>
      {input('email', { type: 'email', maxLength: 254, autoComplete: 'email' }, 'contact.reach')}
      {input('phone', { type: 'tel', maxLength: 40, autoComplete: 'tel' }, 'contact.messaging')}
      <FormField id={domId('app')} label={c.app}>
        {() => (
          <NativeSelect id={domId('app')} value={person.app} onChange={e => change({ app: e.target.value, messaging: false })}>
            <option value="">{c.none}</option>
            {Object.entries(APPS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </NativeSelect>
        )}
      </FormField>
      <ConsentField id={domId('consent')} checked={person.consent} onChange={consent => change({ consent })} error={error('consent.contact')}>{c.consent}{intake && <>{' '}<PrivacyLink lang={lang} /></>}</ConsentField>
      {person.app && <ConsentField id={domId('messaging')} checked={person.messaging} onChange={messaging => change({ messaging })} error={error('consent.messaging')}>{c.messaging(APPS[person.app])}</ConsentField>}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <Button type="submit" size="pill" disabled={real.sending}>{c.send}</Button>
        {!intake && <Button type="button" variant="link" size="text" className="min-h-11" onClick={() => change({ name: 'Nguyen Van Test', email: 'test@example.com' })}>{c.sample}</Button>}
      </div>
      {/* One block, so that three empty answers leave no hole under the button. */}
      <div>
        <p role="alert" className="text-sm font-semibold text-destructive">{wrong.map(code => c.refused[code]).find(Boolean)}</p>
        <IntakeAnswer lang={lang} result={real.result} maybeStored={real.maybeStored} />
        <output className="grid gap-2 text-sm">
          {rows && <strong className="text-navy">{c.done}</strong>}
          {rows && <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1">{rows.map(([label, value]) => [<dt key={label} className="text-ink-muted">{label}</dt>, <dd key={`${label}-value`} className="break-words text-ink">{value}</dd>])}</dl>}
        </output>
      </div>
    </form>
  );
}
