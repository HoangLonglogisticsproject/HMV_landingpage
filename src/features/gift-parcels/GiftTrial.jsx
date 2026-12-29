import { useState } from 'react';
import { ConsentField, FormField } from '@/components/common/FormField';
import { CARD, H3 } from '@/components/common/pageClasses';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { QueryProvider } from '@/components/common/QueryProvider';
import { IntakeAnswer, PrivacyLink } from '@/features/inquiries/IntakeAnswer';
import { CONSENT_VERSION } from '@/features/inquiries/consentText';
import { useIntake } from '@/features/inquiries/useIntake';
import { track } from '@/lib/analytics';
import { visitContext } from '@/features/trade-desk/visit';
import { cn } from '@/lib/utils';
import { GIFT_LEAD, GIFT_SERVICE, giftRecord, validateGift } from './contract';

// The request form of a gift parcel. `intake`: HMV takes requests, and it is sent to POST /api/gift-parcel. Otherwise a review copy only:
// what HMV would record, worked out on this device by the same contract, with no network call and made-up details.
const COPY = {
  en: {
    intake: { title: 'Send your request to HMV', text: 'HMV reviews your items and replies with what can go and the next step. Sending is not acceptance of the parcel, a price or an arrival date. Leave out the recipient’s details.', send: 'Send the request', refused: { laneNotOpen: 'HMV is not taking requests for this destination at the moment.', laneChanged: 'The schedule for this destination changed. Please check your parcel again.', outOfScope: 'One of the items is outside this service. Please check your parcel again.' } },
    title: 'Trial intake (simulation)', text: 'For HMV’s review only, with made-up details. Nothing leaves this device.',
    name: 'Contact name *', email: 'Email', phone: 'Phone (with country code)', app: 'Also contact me on', none: 'No messaging app',
    consent: 'HMV may process this inquiry and reply to me. *', messaging: app => `HMV may contact me on ${app} about this inquiry.`,
    sample: 'Use made-up details', send: 'Simulate sending', done: 'Simulated. Not sent to HMV.',
    errors: { 'contact.name': 'Enter a name.', 'contact.reach': 'Enter an email address or a phone number.', 'contact.email': 'Check the email address.', 'contact.phone': 'Check the phone number.', 'contact.messaging': 'The messaging app needs a phone number.', 'consent.contact': 'This consent is required.', 'consent.messaging': 'Agree to be contacted on this app, or choose no app.' },
    refused: { laneNotOpen: 'Refused by the server rules: operations have not confirmed this lane. To try an open one, add ?open=US,AU,CA to the address.', laneChanged: 'Refused by the server rules: the lane changed since the check. Check again.', outOfScope: 'Refused by the server rules: outside the service.' },
  },
  vi: {
    intake: { title: 'Gửi yêu cầu cho HMV', text: 'HMV xem món quà và phản hồi món nào gửi được, bước tiếp theo là gì. Gửi yêu cầu chưa phải là HMV nhận kiện, báo cước hay hẹn ngày đến. Chưa cần ghi thông tin người nhận.', send: 'Gửi yêu cầu', refused: { laneNotOpen: 'HMV hiện chưa nhận yêu cầu cho điểm đến này.', laneChanged: 'Lịch của tuyến này vừa thay đổi. Vui lòng kiểm tra lại kiện quà.', outOfScope: 'Có món nằm ngoài phạm vi dịch vụ. Vui lòng kiểm tra lại kiện quà.' } },
    title: 'Tiếp nhận thử (mô phỏng)', text: 'Chỉ dành cho HMV duyệt, dùng thông tin giả. Không có dữ liệu nào rời khỏi thiết bị này.',
    name: 'Tên người liên hệ *', email: 'Email', phone: 'Điện thoại (kèm mã quốc gia)', app: 'Liên hệ thêm qua', none: 'Không dùng ứng dụng nhắn tin',
    consent: 'Tôi đồng ý để HMV xử lý và phản hồi yêu cầu. *', messaging: app => `Tôi đồng ý để HMV liên hệ qua ${app} về yêu cầu này.`,
    sample: 'Điền thông tin giả', send: 'Gửi thử (mô phỏng)', done: 'Đã mô phỏng. Chưa gửi tới HMV.',
    errors: { 'contact.name': 'Nhập tên.', 'contact.reach': 'Nhập email hoặc số điện thoại.', 'contact.email': 'Kiểm tra lại email.', 'contact.phone': 'Kiểm tra lại số điện thoại.', 'contact.messaging': 'Ứng dụng nhắn tin cần số điện thoại.', 'consent.contact': 'Cần có sự đồng ý này.', 'consent.messaging': 'Đồng ý để HMV liên hệ qua ứng dụng này, hoặc chọn không dùng ứng dụng.' },
    refused: { laneNotOpen: 'Quy tắc máy chủ từ chối: vận hành chưa xác nhận tuyến này. Để thử tuyến đang mở, thêm ?open=US,AU,CA vào địa chỉ.', laneChanged: 'Quy tắc máy chủ từ chối: tuyến đã đổi trạng thái sau lần kiểm tra. Hãy kiểm tra lại.', outOfScope: 'Quy tắc máy chủ từ chối: ngoài phạm vi dịch vụ.' },
  },
};
const APPS = { zalo: 'Zalo', whatsapp: 'WhatsApp' };
const EMPTY = { name: '', email: '', phone: '', app: '', consent: false, messaging: false };

/** `lane`: its state in the answer the visitor was given, which the contract compares with the one it finds. */
export const GiftTrial = props => <QueryProvider><GiftRequest {...props} /></QueryProvider>;

function GiftRequest({ lang, form, lane, now, lanes, intake }) {
  const c = { ...COPY[lang], ...(intake && COPY[lang].intake) };
  const real = useIntake('/api/gift-parcel');
  const [person, setPerson] = useState(EMPTY);
  const [errors, setErrors] = useState([]);
  const [rows, setRows] = useState(null);
  const change = patch => {
    setRows(null);
    setErrors([]);
    real.clear();
    setPerson(held => ({ ...held, ...patch }));
  };
  const send = async event => {
    event.preventDefault();
    if (real.sending) return;
    const { app, consent, messaging, ...contact } = person;
    const at = now();
    const draft = {
      ...form, lane, service: GIFT_SERVICE.id, locale: lang,
      contact: { ...contact, ...(app && { preference: app, messaging: contact.phone }) },
      consent: { contact: consent, version: CONSENT_VERSION, ...(app && { messaging }) },
      context: visitContext(),
    };
    const answer = validateGift({ ...draft, idempotencyKey: 'checked-on-the-device' }, at, { lanes });
    if (!answer.ok) {
      setRows(null);
      setErrors(answer.errors);
      return;
    }
    if (intake) {
      setErrors([]);
      const accepted = await real.send(draft);
      if (accepted && !accepted.test) track('generate_lead', { product: GIFT_SERVICE.id, locale: lang, route: 'gift_parcel' });
      return;
    }
    const record = giftRecord(answer.value, { reference: 'TEST-0001', createdAt: new Date(at).toISOString(), recordType: 'TEST' });
    setErrors([]);
    setRows([
      ['Lead Group', GIFT_LEAD.leadGroup], ['Brand', GIFT_LEAD.brand], ['Service Category', GIFT_LEAD.serviceCategory], ['Inquiry Type', GIFT_LEAD.inquiryType],
      ['Destination', record.destination], ['Origin', record.origin], ['Notes', record.notes], ['Record Type', record.recordType],
      ['Landing Page', record.source.landingPage], ['UTM', Object.values(record.source.utm).filter(Boolean).join(' / ') || '-'], ['Messaging Contact Consent', record.consent.messagingContact],
    ]);
  };
  // The server's word on a field counts like the form's own.
  const wrong = [...errors, ...(real.result?.fields ?? [])];
  const error = field => (wrong.includes(field) ? c.errors[field] : undefined);
  const input = (field, props, also) => (
    <FormField id={`trial-${field}`} label={c[field]} error={error(`contact.${field}`) ?? (also && error(also))}>
      {aria => <Input id={`trial-${field}`} value={person[field]} onChange={e => change({ [field]: e.target.value })} {...props} {...aria} />}
    </FormField>
  );
  return (
    <form noValidate autoComplete="off" onSubmit={send} data-trial={intake ? undefined : true} data-intake-form={intake || undefined} className={cn(CARD, 'grid gap-4 p-5', !intake && 'border-dashed border-amber-400')}>
      <h3 className={H3}>{c.title}</h3>
      <p className="text-sm text-ink-muted">{c.text}</p>
      {input('name', { maxLength: 100 })}
      {input('email', { type: 'email', maxLength: 254 }, 'contact.reach')}
      {input('phone', { type: 'tel', maxLength: 40 }, 'contact.messaging')}
      <FormField id="trial-app" label={c.app}>
        {() => (
          <NativeSelect id="trial-app" value={person.app} onChange={e => change({ app: e.target.value, messaging: false })}>
            <option value="">{c.none}</option>
            {Object.entries(APPS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </NativeSelect>
        )}
      </FormField>
      <ConsentField id="trial-consent" checked={person.consent} onChange={consent => change({ consent })} error={error('consent.contact')}>{c.consent}{intake && <>{' '}<PrivacyLink lang={lang} /></>}</ConsentField>
      {person.app && <ConsentField id="trial-messaging" checked={person.messaging} onChange={messaging => change({ messaging })} error={error('consent.messaging')}>{c.messaging(APPS[person.app])}</ConsentField>}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <Button type="submit" size="pill" disabled={real.sending || Boolean(real.result?.reference)}>{c.send}</Button>
        {!intake && <Button type="button" variant="link" size="text" className="min-h-11" onClick={() => change({ name: 'Nguyen Van Test', email: 'test@example.com' })}>{c.sample}</Button>}
      </div>
      <p role="alert" className="text-sm font-semibold text-destructive">{wrong.map(code => c.refused[code]).find(Boolean)}</p>
      <IntakeAnswer lang={lang} result={real.result} maybeStored={real.maybeStored} />
      <output className="grid gap-2 text-sm">
        {rows && <strong className="text-navy">{c.done}</strong>}
        {rows && <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1">{rows.map(([label, value]) => [<dt key={label} className="text-ink-muted">{label}</dt>, <dd key={`${label}-value`} className="break-words text-ink">{value}</dd>])}</dl>}
      </output>
    </form>
  );
}
