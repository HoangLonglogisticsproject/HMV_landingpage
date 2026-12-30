import { useState } from 'react';
import { ConsentField, FormField } from '@/components/common/FormField';
import { H3, TEXT } from '@/components/common/pageClasses';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { QueryProvider } from '@/components/common/QueryProvider';
import { IntakeAnswer, PrivacyLink } from '@/features/inquiries/IntakeAnswer';
import { brandName } from '@/data/ecosystem/architecture';
import { CONSENT_VERSION } from '@/features/inquiries/consentText';
import { useIntake } from '@/features/inquiries/useIntake';
import { track } from '@/lib/analytics';
import { visitContext } from '@/features/trade-desk/visit';
import { EVIDENCE, IMPORT_KIND, LIMITS, importLead, importRecord, validateImport } from './contract';

// The form of a buyer or a supplier, then HMV's answer (`sent`). `intake`: HMV takes these inquiries, and it is sent to POST /api/agri-import.
// Otherwise a review copy only: what HMV would record, worked out on this device by the same contract, with no network call and made-up details.
const BRAND = brandName('agri-trade');
const COPY = {
  en: {
    intake: { text: `${BRAND} reviews this and replies by email. It is not an order, a quotation or a confirmation of GM status.`, send: `Send to ${BRAND}` },
    text: 'Simulation for HMV’s review, with made-up details. Nothing leaves this device.',
    company: 'Company *', name: 'Contact name', email: 'Business email *', phone: 'Phone (with country code)',
    buyer: { place: 'Delivery location in Vietnam', amount: 'Initial volume (MT)', evidence: 'Non-GMO documents requested', company: 'Example Buyer (Test)' },
    supplier: { amount: 'Minimum lot size (MT)', evidence: 'Non-GMO documents available', window: 'Shipment window', company: 'Example Grain US (Test)' },
    evidence: { test: 'Lot test results', ip: 'Identity preservation (IP) records', both: 'Test results and IP records', later: 'To be provided later' },
    choose: 'Select', window: 'Delivery window', notes: 'Specification or other details', consent: 'HMV may process this inquiry and reply to me. *',
    send: 'Simulate sending', sample: 'Use made-up details', done: 'Simulated. Not sent to HMV.',
    errors: { 'contact.company': 'Enter the company.', 'contact.name': 'Shorten the name.', 'contact.email': 'Check the email address.', 'contact.phone': 'Check the phone number.', amount: 'Enter a volume above 0, e.g. 25.', 'consent.contact': 'This consent is required.' },
  },
  vi: {
    intake: { text: `${BRAND} xem thông tin và phản hồi qua email. Đây chưa phải là đơn hàng, báo giá hay xác nhận tình trạng biến đổi gen.`, send: `Gửi tới ${BRAND}` },
    text: 'Mô phỏng để HMV duyệt, dùng thông tin giả. Không có dữ liệu nào rời khỏi thiết bị này.',
    company: 'Doanh nghiệp *', name: 'Người liên hệ', email: 'Email công việc *', phone: 'Điện thoại (kèm mã quốc gia)',
    buyer: { place: 'Địa điểm nhận hàng tại Việt Nam', amount: 'Khối lượng lô đầu (tấn)', evidence: 'Hồ sơ Non-GMO yêu cầu', company: 'Nhà máy Ví Dụ (Test)' },
    supplier: { amount: 'Khối lượng tối thiểu mỗi lô (tấn)', evidence: 'Hồ sơ Non-GMO hiện có', company: 'Example Grain US (Test)' },
    evidence: { test: 'Kết quả kiểm nghiệm theo lô', ip: 'Hồ sơ bảo toàn nhận dạng (IP)', both: 'Kết quả kiểm nghiệm và hồ sơ IP', later: 'Bổ sung sau' },
    choose: 'Chọn', window: 'Kỳ giao hàng', notes: 'Quy cách hoặc thông tin khác', consent: 'Tôi đồng ý để HMV xử lý và phản hồi yêu cầu. *',
    send: 'Gửi thử (mô phỏng)', sample: 'Điền thông tin giả', done: 'Đã mô phỏng. Chưa gửi tới HMV.',
    errors: { 'contact.company': 'Nhập tên doanh nghiệp.', 'contact.name': 'Rút ngắn tên người liên hệ.', 'contact.email': 'Kiểm tra lại email.', 'contact.phone': 'Kiểm tra lại số điện thoại.', amount: 'Nhập khối lượng lớn hơn 0, VD: 25.', 'consent.contact': 'Cần có sự đồng ý này.' },
  },
};

/** The control to correct for each code of the contract that a visitor can cause. */
const CONTROL = { 'contact.company': 'company', 'contact.email': 'email', 'contact.name': 'name', 'contact.phone': 'phone', amount: 'amount', 'consent.contact': 'consent' };

/** HMV has the request: its reference, and what happens now. */
const Sent = ({ lang, c, role, sent, onClose }) => (
  <div data-sent className="grid justify-items-start gap-4">
    <IntakeAnswer lang={lang} result={sent} maybeStored={false} />
    <h3 className={H3}>{c.market.partners.next}</h3>
    <p className={TEXT}>{c.market.partners.sides.find(({ id }) => id === role).next}</p>
    <Button type="button" size="pill" onClick={onClose}>{c.close}</Button>
  </div>
);

export const ImportRequest = ({ sent, onClose, ...props }) => (sent
  ? <Sent lang={props.lang} c={props.c} role={props.state.role} sent={sent} onClose={onClose} />
  : <QueryProvider><RequestForm {...props} /></QueryProvider>);

function RequestForm({ lang, c, item, state, intake, onDraft, onSent }) {
  const { market, use, role, status, draft } = state;
  const words = { ...COPY[lang], ...(intake && COPY[lang].intake) };
  const real = useIntake('/api/agri-import');
  const side = words[role];
  const [errors, setErrors] = useState([]);
  const [rows, setRows] = useState(null);
  const change = patch => {
    setRows(null);
    setErrors([]);
    real.clear();
    onDraft(patch);
  };
  const send = async event => {
    event.preventDefault();
    if (real.sending) return;
    const { company = '', name = '', email = '', phone = '', consent = false, ...answers } = draft;
    const request = {
      ...answers, kind: IMPORT_KIND, market, use, role, status, locale: lang,
      contact: { company, name, email, phone }, consent: { contact: consent, version: CONSENT_VERSION }, context: visitContext(),
    };
    const answer = validateImport({ ...request, idempotencyKey: 'checked-on-the-device' });
    if (!answer.ok) {
      setErrors(answer.errors);
      setRows(null);
      document.getElementById(`import-${CONTROL[answer.errors.find(code => CONTROL[code])]}`)?.focus();
      return;
    }
    if (intake) {
      setErrors([]);
      const accepted = await real.send(request);
      if (accepted && !accepted.test) track('generate_lead', { product: use.toLowerCase(), locale: lang, route: role === 'supplier' ? 'supplier_intro' : 'buyer_interest' });
      if (accepted) onSent(accepted);
      return;
    }
    const record = importRecord(answer.value, { reference: 'TEST-0002', createdAt: new Date().toISOString(), recordType: 'TEST' });
    const lead = importLead(record);
    setRows([
      ['Lead Group', lead.leadGroup], ['Brand', lead.brand], ['Service Category', lead.serviceCategory], ['Inquiry Type', lead.inquiryType],
      ['Product', record.product.name], ['Application', record.application], ['Origin', record.origin], ['Destination', record.destination], ['Volume', record.volume || '-'],
      ['Requirements', record.requirements.map(({ label, value }) => `${label}: ${value}`).join('; ')], ['Notes', record.notes], ['Record Type', record.recordType],
      ['Landing Page', record.source.landingPage], ['UTM', Object.values(record.source.utm).filter(Boolean).join(' / ') || '-'],
    ]);
  };
  // The server's word on a field counts like the form's own.
  const wrong = new Set([...errors, ...(real.result?.fields ?? [])]);
  const input = (field, { label = words[field], error = `contact.${field}`, ...props } = {}) => (
    <FormField id={`import-${field}`} label={label} error={wrong.has(error) ? words.errors[error] : undefined}>
      {aria => <Input id={`import-${field}`} value={draft[field] ?? ''} onChange={e => change({ [field]: e.target.value })} {...props} {...aria} />}
    </FormField>
  );
  return (
    <form noValidate data-trial={intake ? undefined : true} data-intake-form={intake || undefined} onSubmit={send} className="grid gap-4">
      <p className="text-[15px] text-ink">{item.name} · {item.uses.find(({ id }) => id === use)?.app} · {c.desk.status[role][status]}</p>
      <p className="text-sm text-ink-muted">{words.text}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {input('company', { maxLength: 150, autoComplete: 'organization' })}
        {input('email', { type: 'email', maxLength: 254, autoComplete: 'email' })}
        {input('name', { maxLength: 100, autoComplete: 'name' })}
        {input('phone', { type: 'tel', maxLength: 40, autoComplete: 'tel' })}
        {input('place', { label: side.place ?? c.market.place, error: 'place', maxLength: LIMITS.place })}
        {input('amount', { label: side.amount, error: 'amount', inputMode: 'decimal', maxLength: LIMITS.amount })}
        {input('window', { label: side.window ?? words.window, error: 'window', maxLength: LIMITS.window })}
        {status === 'NON' && (
          <FormField id="import-evidence" label={side.evidence}>
            {() => (
              <NativeSelect id="import-evidence" value={draft.evidence ?? ''} onChange={e => change({ evidence: e.target.value })}>
                <option value="">{words.choose}</option>
                {Object.keys(EVIDENCE).map(id => <option key={id} value={id}>{words.evidence[id]}</option>)}
              </NativeSelect>
            )}
          </FormField>
        )}
      </div>
      <FormField id="import-notes" label={words.notes}>
        {() => <Textarea id="import-notes" value={draft.notes ?? ''} maxLength={LIMITS.notes} onChange={e => change({ notes: e.target.value })} />}
      </FormField>
      <ConsentField id="import-consent" checked={draft.consent ?? false} onChange={consent => change({ consent })} error={wrong.has('consent.contact') ? words.errors['consent.contact'] : undefined}>{words.consent}{intake && <>{' '}<PrivacyLink lang={lang} /></>}</ConsentField>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <Button type="submit" size="pill" disabled={real.sending}>{words.send}</Button>
        {!intake && <Button type="button" variant="link" size="text" className="min-h-11" onClick={() => change({ company: side.company, email: 'test@example.com', amount: '25', place: role === 'supplier' ? 'Davenport, Iowa' : 'Đồng Nai' })}>{words.sample}</Button>}
      </div>
      <IntakeAnswer lang={lang} result={real.result} maybeStored={real.maybeStored} />
      <output className="grid gap-2 text-sm">
        {rows && <strong className="text-navy">{words.done}</strong>}
        {rows && <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1">{rows.map(([label, value]) => [<dt key={label} className="text-ink-muted">{label}</dt>, <dd key={`${label}-value`} className="break-words whitespace-pre-line text-ink">{value}</dd>])}</dl>}
      </output>
    </form>
  );
}
