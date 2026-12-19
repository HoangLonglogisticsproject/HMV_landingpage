// Privacy notice for inquiries (/privacy, /vi/privacy). Describes what the site actually collects and where it goes
// (src/features/trade-desk, src/next/inquiry). It claims no legal certification or regime-specific compliance and
// names no privacy mailbox until HMV confirms one: requests go through the Contact page. Business/legal review
// before launch. The company's identity is the corporate fact register's (data/company/companyFacts.js).
import { companyFacts } from './companyFacts';

const { legalName, taxId, operatingOffice, registeredAddress } = companyFacts;

export const PRIVACY_UPDATED = '2026-12-01';

export const privacyCopy = {
  en: {
    title: 'Privacy notice',
    intro: 'What HMV Global does with the details you send through the HMV Trade Desk and the inquiry forms on this site.',
    updated: 'Last updated',
    sections: [
      ['Who we are', [`${legalName.en} (HMV Global), tax ID ${taxId}. Operating office: ${operatingOffice.address.en}. Registered address: ${registeredAddress.address.en}.`]],
      ['What we collect', [
        'When you send an inquiry: your company name and work email; your name and phone number if you give them; the trade requirement you describe (product or goods, origin, destination, volume, specifications and notes); and the time you agreed to be contacted.',
        'With it, to understand where the inquiry came from: the page you sent it from, the website that referred you (its domain only, never the full address) and campaign tags (utm_source, utm_medium, utm_campaign) if the link you followed had them.',
        'An email draft prepared from a form on this site is sent by you, from your own email application; the site does not receive it.',
      ]],
      ['Why we use it', [
        'To answer your inquiry, prepare a commercial proposal and contact you about it: you agree to this with the checkbox before sending.',
        'We do not sell your details and do not use them for unrelated marketing.',
      ]],
      ['Where it goes', [
        'Inquiries are stored in HMV’s sales records: a Google Sheets spreadsheet with restricted access, open only to HMV’s commercial team and the service account that writes to it.',
        'When an inquiry is stored, HMV’s commercial team is notified in a private Telegram channel. The notification holds the inquiry reference, the product or service, your company name, the destination, the volume, the language and the page the inquiry came from (with campaign tags if there were any). Your email address, phone number, name and notes are not sent to Telegram.',
        'Google (the spreadsheet), Telegram (the notification) and the website’s hosting provider process this data on HMV’s behalf, and may do so on servers outside Vietnam.',
        'Site usage events (for example, that the Trade Desk was opened or an inquiry was sent) never include your contact details or the content of your inquiry.',
        'If you choose to continue on WhatsApp, Zalo or email after sending, that conversation is subject to that service’s own terms.',
      ]],
      ['How long we keep it', ['As long as needed to handle your inquiry and any business relationship that follows, unless a legal obligation requires otherwise.']],
      ['Your choices', ['You can ask HMV to show, correct or delete the details of your inquiry, or to stop contacting you, using the contact details on the Contact page. Please quote your inquiry reference.']],
    ],
  },
  vi: {
    title: 'Thông báo quyền riêng tư',
    intro: 'HMV Global sử dụng thông tin bạn gửi qua HMV Trade Desk và các biểu mẫu yêu cầu trên trang web này như thế nào.',
    updated: 'Cập nhật lần cuối',
    sections: [
      ['Chúng tôi là ai', [`${legalName.vi} (HMV Global), mã số thuế ${taxId}. Văn phòng giao dịch: ${operatingOffice.address.vi}. Địa chỉ đăng ký: ${registeredAddress.address.vi}.`]],
      ['Thông tin chúng tôi thu thập', [
        'Khi bạn gửi yêu cầu: tên công ty và email công việc; họ tên và số điện thoại nếu bạn cung cấp; yêu cầu giao thương bạn mô tả (sản phẩm hoặc hàng hóa, xuất xứ, điểm đến, khối lượng, quy cách và ghi chú); và thời điểm bạn đồng ý để được liên hệ.',
        'Kèm theo đó, để biết yêu cầu đến từ đâu: trang bạn gửi yêu cầu, trang web đã dẫn bạn đến (chỉ tên miền, không bao giờ là địa chỉ đầy đủ) và thẻ chiến dịch (utm_source, utm_medium, utm_campaign) nếu đường dẫn bạn mở có các thẻ này.',
        'Bản nháp email được chuẩn bị từ biểu mẫu trên trang do chính bạn gửi từ ứng dụng email của bạn; trang web không nhận được email đó.',
      ]],
      ['Mục đích sử dụng', [
        'Để phản hồi yêu cầu, chuẩn bị đề xuất thương mại và liên hệ với bạn về yêu cầu đó: bạn đồng ý bằng ô xác nhận trước khi gửi.',
        'Chúng tôi không bán thông tin của bạn và không dùng cho tiếp thị không liên quan.',
      ]],
      ['Thông tin được lưu ở đâu', [
        'Yêu cầu được lưu trong hồ sơ bán hàng của HMV: một bảng tính Google Sheets có giới hạn quyền truy cập, chỉ bộ phận kinh doanh của HMV và tài khoản dịch vụ ghi dữ liệu mới mở được.',
        'Khi một yêu cầu được lưu, bộ phận kinh doanh của HMV nhận thông báo trong một kênh Telegram riêng tư. Thông báo gồm mã yêu cầu, sản phẩm hoặc dịch vụ, tên công ty của bạn, điểm đến, khối lượng, ngôn ngữ và trang bạn gửi yêu cầu (kèm thẻ chiến dịch nếu có). Địa chỉ email, số điện thoại, họ tên và ghi chú của bạn không được gửi lên Telegram.',
        'Google (bảng tính), Telegram (thông báo) và nhà cung cấp lưu trữ trang web xử lý dữ liệu này thay mặt HMV, và có thể xử lý trên máy chủ ngoài Việt Nam.',
        'Dữ liệu sử dụng trang (ví dụ: Trade Desk được mở hoặc một yêu cầu đã được gửi) không bao giờ bao gồm thông tin liên hệ hay nội dung yêu cầu của bạn.',
        'Nếu bạn chọn trao đổi tiếp qua WhatsApp, Zalo hoặc email sau khi gửi, cuộc trao đổi đó tuân theo điều khoản của dịch vụ tương ứng.',
      ]],
      ['Thời gian lưu trữ', ['Trong thời gian cần thiết để xử lý yêu cầu và mối quan hệ kinh doanh sau đó, trừ khi pháp luật có yêu cầu khác.']],
      ['Lựa chọn của bạn', ['Bạn có thể đề nghị HMV cung cấp, chỉnh sửa hoặc xóa thông tin trong yêu cầu của bạn, hoặc ngừng liên hệ, qua thông tin liên hệ tại trang Kết nối hợp tác. Vui lòng nêu mã yêu cầu của bạn.']],
    ],
  },
};
