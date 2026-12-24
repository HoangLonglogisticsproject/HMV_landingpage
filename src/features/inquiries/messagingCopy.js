// The wording of the preferred contact channel (MessagingPreference.jsx), the same in every inquiry form.
import { CHANNELS } from './messaging';

const EN = {
  title: 'How would you prefer us to contact you?',
  optional: 'optional',
  clear: 'Clear selection',
  email: 'We will use the business email you enter in this form.',
  phone: name => `${name} number`,
  id: name => `${name} ID or phone number`,
  telegram: 'Telegram username or phone number',
  phoneHint: 'Include the country code, e.g. +84 912 345 678',
  consent: name => `HMV may contact me on ${name} about this inquiry.`,
  errors: {
    phone: name => `Enter your ${name} number with its country code, e.g. +84 912 345 678.`,
    id: name => `Enter your ${name} ID or phone number, without spaces in the ID or a link.`,
    consent: name => `Confirm that HMV may contact you on ${name}, or clear the selection.`,
  },
};
const VI = {
  title: 'Bạn muốn HMV liên hệ qua kênh nào?',
  optional: 'không bắt buộc',
  clear: 'Bỏ chọn',
  email: 'HMV sẽ dùng email doanh nghiệp bạn nhập trong biểu mẫu này.',
  phone: name => `Số ${name}`,
  id: name => `ID ${name} hoặc số điện thoại`,
  telegram: 'Tên người dùng Telegram hoặc số điện thoại',
  phoneHint: 'Kèm mã quốc gia, VD: +84 912 345 678',
  consent: name => `Tôi đồng ý để HMV liên hệ qua ${name} về yêu cầu này.`,
  errors: {
    phone: name => `Nhập số ${name} kèm mã quốc gia, VD: +84 912 345 678.`,
    id: name => `Nhập ID ${name} hoặc số điện thoại; ID không có khoảng trắng, không nhập đường dẫn.`,
    consent: name => `Xác nhận HMV có thể liên hệ qua ${name}, hoặc bỏ chọn kênh này.`,
  },
};

/** The section's words in `lang`, and those of the chosen channel (none without one). */
export function messagingCopy(lang, preference) {
  const c = lang === 'vi' ? VI : EN;
  const { name, account } = CHANNELS[preference] ?? {};
  const chosen = account && {
    label: preference === 'telegram' ? c.telegram : c[account](name),
    hint: account === 'phone' ? c.phoneHint : undefined,
    consent: c.consent(name),
    errors: { 'contact.messaging': c.errors[account](name), 'consent.messaging': c.errors.consent(name) },
  };
  return { title: c.title, optional: c.optional, clear: c.clear, email: c.email, ...chosen };
}
