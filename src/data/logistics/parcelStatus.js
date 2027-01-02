// The page where a customer asks where a parcel is (/parcel-status, /vi/tinh-trang-kien-hang). HMV has no source of tracking data the site
// may read, so the logistics team looks and answers: no status, journey or date is ever shown here. A tracking number is what the carrier or
// HMV's receipt gives a parcel; an inquiry reference (HMV-2027-XXXXXX) is the site's, and names a request, not a parcel.
import { resolve } from '@/data/localized.js';

const t = (en, vi) => lang => (lang === 'vi' ? vi : en);

const content = {
  seo: {
    title: t('Ask HMV Where Your Parcel Is', 'Hỏi tình trạng kiện hàng đã giao cho HMV'),
    description: t('Send the tracking number or receipt code of a parcel you handed to HMV Global Logistics. The logistics team checks where it is and contacts you.',
      'Gửi mã vận đơn hoặc mã biên nhận của kiện đã giao cho HMV Global Logistics. Đội Logistics kiểm tra kiện đang ở đâu và liên hệ lại với bạn.'),
  },
  crumb: t('Parcel status', 'Tình trạng kiện'),
  h1: t('Where is my parcel?', 'Kiện của tôi đang ở đâu?'),
  lead: t('Send the code on your receipt. HMV’s logistics team checks with the carrier and answers by phone or email, as you leave it below.', 'Gửi mã trên biên nhận. Đội Logistics của HMV kiểm tra với hãng vận chuyển rồi trả lời qua số điện thoại hoặc email bạn để lại.'),
  honest: t('This page does not show automatic tracking yet. A person looks up each parcel.', 'Trang này chưa có tra cứu tự động. Nhân viên HMV kiểm tra từng kiện.'),
  form: {
    title: t('Ask about a parcel', 'Hỏi tình trạng kiện'),
    code: t('Tracking number or receipt code', 'Mã vận đơn hoặc mã biên nhận'),
    codeHint: t('You find it on the receipt or in HMV’s message.', 'Mã có trên biên nhận hoặc trong tin nhắn của HMV.'),
    reference: t('This is an inquiry reference, not a tracking number: it names your request, not a parcel. You can still send it, and HMV looks for your file.', 'Đây là mã tư vấn, không phải mã vận đơn: mã này chỉ yêu cầu của bạn, không chỉ một kiện hàng. Bạn vẫn gửi được, HMV sẽ tìm hồ sơ theo mã này.'),
    registration: t('This is the registration code of a parcel, not a tracking number: you have it before you hand the parcel over. You can still send it, and HMV looks for your order.', 'Đây là mã đăng ký gửi kiện, chưa phải mã vận đơn: mã này có trước khi bạn giao kiện. Bạn vẫn gửi được, HMV sẽ tìm đơn theo mã này.'),
    detail: t('No code? Tell us when and where you handed it over, and the destination', 'Không có mã? Cho biết ngày, nơi giao kiện và nước nhận'),
    name: t('Your name', 'Tên của bạn'),
    phone: t('Phone number', 'Số điện thoại'),
    email: t('Email', 'Email'),
    reach: t('Leave a phone number or an email address: one is enough.', 'Để lại số điện thoại hoặc email, một trong hai là đủ.'),
    consent: t('HMV may process this inquiry and reply to me.', 'Tôi đồng ý để HMV xử lý và phản hồi yêu cầu.'),
    privacy: t('Please leave out the recipient’s name, phone number and home address. HMV may ask you to confirm the parcel is yours before it answers.', 'Vui lòng không ghi tên, số điện thoại hoặc địa chỉ nhà của người nhận. HMV có thể hỏi thêm để xác nhận kiện là của bạn trước khi trả lời.'),
    send: t('Ask HMV to check', 'Nhờ HMV kiểm tra'),
    sending: t('Sending…', 'Đang gửi…'),
    simulate: t('Try sending (review copy)', 'Gửi thử (bản xem trước)'),
    simulated: t('Simulated. Nothing was sent to HMV.', 'Đã mô phỏng. Chưa có gì gửi tới HMV.'),
    off: t('This form is not taking requests at the moment.', 'Biểu mẫu này hiện chưa nhận yêu cầu.'),
    offLink: t('Write to HMV on the contact page', 'Gửi cho HMV tại trang liên hệ'),
    errors: {
      code: t('Enter the code, or describe the parcel below.', 'Nhập mã, hoặc mô tả kiện ở ô bên dưới.'),
      'contact.name': t('Enter your name.', 'Nhập tên của bạn.'),
      'contact.reach': t('Leave a phone number or an email address.', 'Để lại số điện thoại hoặc email.'),
      'contact.phone': t('Check the phone number.', 'Kiểm tra lại số điện thoại.'),
      'contact.email': t('Check the email address.', 'Kiểm tra lại email.'),
      'consent.contact': t('This consent is required.', 'Cần có sự đồng ý này.'),
    },
    sent: t('HMV has your question', 'HMV đã nhận câu hỏi của bạn'),
    sentNote: t('Keep this reference for this question. It is not a tracking number.', 'Bạn giữ mã này cho lần hỏi này. Đây không phải mã vận đơn.'),
    another: t('Ask about another parcel', 'Hỏi về kiện khác'),
  },
  codes: {
    title: t('Which code do you have?', 'Bạn đang có mã nào?'),
    items: [
      { term: t('Tracking number', 'Mã vận đơn'), text: t('Given once a parcel has been handed over, by the carrier or on HMV’s receipt. It names one parcel.', 'Có sau khi bạn giao kiện, do hãng vận chuyển cấp hoặc ghi trên biên nhận của HMV. Mỗi mã ứng với một kiện.') },
      { term: t('Inquiry reference', 'Mã tư vấn'), text: t('Shown when you send a form on this site: HMV, the year and six characters. It names your request. No parcel is moving yet because of it.', 'Hiện ra khi bạn gửi biểu mẫu trên trang này: HMV, năm và sáu ký tự. Mã này chỉ yêu cầu của bạn, chưa có nghĩa là kiện đã được gửi đi.') },
      /** Shown while parcels can be registered on the site (src/next/pageOpen.ts). */
      { id: 'registration', term: t('Registration code', 'Mã đăng ký gửi kiện'), text: t('Shown when you register a parcel on this site: HMV, the letter P, the year and six characters. Write it on the box. It becomes a shipment once HMV has the parcel and gives it a tracking number.', 'Hiện ra khi bạn tự đăng ký gửi kiện trên trang này: HMV, chữ P, năm và sáu ký tự. Bạn ghi mã lên thùng. Khi HMV nhận kiện, kiện mới có mã vận đơn.') },
    ],
  },
  slow: {
    title: t('If a parcel takes longer than you expected', 'Nếu kiện đến chậm hơn bạn mong'),
    items: [
      t('Customs may hold a parcel to look at it, and may ask the recipient for papers.', 'Hải quan có thể giữ kiện để kiểm tra và yêu cầu người nhận bổ sung giấy tờ.'),
      t('Ask the recipient whether the carrier has left a message or a note at the door.', 'Hỏi người nhận xem hãng giao hàng có nhắn tin hoặc để lại giấy báo không.'),
      t('Keep the receipt and photographs of the packed box: HMV needs them to look into a parcel.', 'Giữ biên nhận và ảnh thùng hàng đã đóng: HMV cần đến khi tìm kiếm kiện.'),
    ],
  },
  gifts: t('Want to send a gift? Ask HMV here', 'Muốn gửi quà? Hỏi HMV tại đây'),
  /** In its place once the page of parcels both ways is open: whoever asks here may have sent one to Vietnam. */
  parcels: t('Want to send another parcel? Describe it here', 'Muốn gửi thêm kiện? Khai kiện tại đây'),
};
export const statusCopy = lang => resolve(content, lang);
