// Privacy notice for inquiries (/privacy, /vi/privacy). Describes what the site actually collects and where it goes
// (src/features/trade-desk, src/next/inquiry). It claims no legal certification or regime-specific compliance and
// names no privacy mailbox until HMV confirms one: requests go through the Contact page. Business/legal review
// before launch. The company's identity is the corporate fact register's (data/company/companyFacts.js).
import { companyFacts } from './companyFacts';

const { legalName, taxId, operatingOffice, registeredAddress } = companyFacts;

export const PRIVACY_UPDATED = '2027-01-01';

export const privacyCopy = {
  en: {
    title: 'Privacy notice',
    intro: 'What HMV Global does with the details you send through the HMV Trade Desk and the inquiry forms on this site.',
    updated: 'Last updated',
    sections: [
      ['Who we are', [`${legalName.en} (HMV Global), tax ID ${taxId}. Operating office: ${operatingOffice.address.en}. Registered address: ${registeredAddress.address.en}.`]],
      ['What we collect', [
        'When you send an inquiry: your company name and work email; your name and phone number if you give them; your preferred contact channel if you choose one and, for a messaging app, your number or ID on it; the trade requirement you describe (product or goods, origin, destination, volume, specifications and notes); and your agreements: the text of each box you ticked, with its version and that of this notice, and the time our server received your inquiry (the moment you ticked a box is not recorded).',
        'When you ask as an individual about a gift parcel, no company is asked for: your name, an email address or a phone number, whether you are the sender or the family abroad, whether you want advice or a quotation, the province or city the parcel leaves from, the country, postal code and type of address it goes to, the kinds of gift, its items, weight, size and dates, and the way you want to be contacted. A short request needs only some of these. We do not ask for the recipient’s name, phone number or street address on that form; please leave them out.',
        'When you ask where a parcel is: the tracking number or receipt code, or your description of the parcel, your name, and a phone number or an email address. We use these to find the parcel and to answer you, never as a sales inquiry.',
        'When you ask about imports from the United States: your company and work email, your side of the trade (buyer or supplier), the product and its use, the GMO status you require or declare, and the volume, place and delivery window if you give them.',
        'With it, to understand where the inquiry came from: the page you sent it from, on some forms a code for the form or button, the first page you opened in that visit, the website that referred you (its domain only, never the full address) and campaign tags (utm_source, utm_medium, utm_campaign, utm_content) if the link you followed had them.',
        'An email draft prepared from a form on this site is sent by you, from your own email application; the site does not receive it.',
      ]],
      ['Why we use it', [
        'To process your inquiry, reply to you and prepare advice, a quotation or a commercial proposal: you agree to this with the checkbox before sending.',
        'To contact you on a messaging app, only if you chose that app and ticked its own, separate checkbox. Agreeing to the first is not agreeing to this.',
        'We do not sell your details and do not use them for unrelated marketing.',
      ]],
      ['Where it goes', [
        'Inquiries are stored in HMV’s sales records: a Google Sheets spreadsheet with restricted access, open only to HMV’s commercial team and the service account that writes to it. The spreadsheet holds everything listed above, with the inquiry’s reference, language and classification (the HMV brand, the service and the type of request).',
        'When an inquiry is stored, HMV’s commercial team is notified in a private Telegram channel. The notification holds the details you gave, so that the team can contact you: your company name, name, work email, phone number, preferred contact channel with your number or ID on it, whether you gave each agreement, your requirement and your notes (a very long text may be shortened). It also holds the inquiry’s reference, time, language and classification, the page you sent it from, the website that referred you and any campaign tags.',
        'Google (the spreadsheet), Telegram (the notification) and the website’s hosting provider process this data on HMV’s behalf, and may do so on servers outside Vietnam.',
        'Site usage events (for example, that the Trade Desk was opened or an inquiry was sent) never include your contact details or the content of your inquiry. They stay in your browser. HMV may later use Google Analytics or Meta Pixel to count visits and requests: neither starts before you agree on this site, you can change your answer on this page, and neither receives your contact details, a parcel’s code or what you wrote.',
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
        'Khi bạn gửi yêu cầu: tên công ty và email công việc; họ tên và số điện thoại nếu bạn cung cấp; kênh liên hệ ưu tiên nếu bạn chọn và, với ứng dụng nhắn tin, số hoặc ID của bạn trên ứng dụng đó; yêu cầu giao thương bạn mô tả (sản phẩm hoặc hàng hóa, xuất xứ, điểm đến, khối lượng, quy cách và ghi chú); và các sự đồng ý của bạn: nội dung từng ô bạn đã đánh dấu, kèm phiên bản của nội dung đó và của thông báo này, và thời điểm máy chủ của chúng tôi nhận yêu cầu (thời điểm bạn đánh dấu ô không được ghi nhận).',
        'Khi bạn hỏi về gửi quà với tư cách cá nhân, chúng tôi không hỏi tên công ty mà chỉ hỏi: họ tên, email hoặc số điện thoại, bạn là người gửi hay người thân ở nước ngoài, bạn cần tư vấn hay báo giá, tỉnh hoặc thành phố nơi gửi, nước nhận, mã bưu chính và loại địa chỉ nơi nhận, nhóm quà, các món quà, cân nặng, kích thước, ngày gửi, ngày nhận và cách bạn muốn được liên hệ. Yêu cầu ngắn chỉ cần một phần trong số này. Biểu mẫu này không hỏi tên, số điện thoại hay địa chỉ nhà của người nhận; vui lòng không ghi các thông tin đó.',
        'Khi bạn hỏi tình trạng kiện hàng: mã vận đơn hoặc mã biên nhận, hoặc phần mô tả kiện của bạn, họ tên, số điện thoại hoặc email. Chúng tôi dùng các thông tin này để tìm kiện và trả lời bạn, không xem đây là yêu cầu mua dịch vụ.',
        'Khi bạn hỏi về nhập khẩu từ Hoa Kỳ: tên công ty và email công việc, vai trò của bạn (bên mua hoặc nhà cung cấp), mặt hàng và mục đích sử dụng, tình trạng biến đổi gen bạn yêu cầu hoặc khai báo, cùng khối lượng, địa điểm và kỳ giao hàng nếu bạn cung cấp.',
        'Kèm theo đó, để biết yêu cầu đến từ đâu: trang bạn gửi yêu cầu, ở một số biểu mẫu có mã của biểu mẫu hoặc nút đã dùng, trang đầu tiên bạn mở trong lần truy cập đó, trang web đã dẫn bạn đến (chỉ tên miền, không bao giờ là địa chỉ đầy đủ) và thẻ chiến dịch (utm_source, utm_medium, utm_campaign, utm_content) nếu đường dẫn bạn mở có các thẻ này.',
        'Bản nháp email được chuẩn bị từ biểu mẫu trên trang do chính bạn gửi từ ứng dụng email của bạn; trang web không nhận được email đó.',
      ]],
      ['Mục đích sử dụng', [
        'Để xử lý yêu cầu, phản hồi bạn và chuẩn bị nội dung tư vấn, báo giá hoặc đề xuất thương mại: bạn đồng ý bằng ô xác nhận trước khi gửi.',
        'Để liên hệ với bạn qua ứng dụng nhắn tin, chỉ khi bạn đã chọn ứng dụng đó và đánh dấu ô đồng ý riêng. Đồng ý với mục đích thứ nhất không phải là đồng ý với mục đích này.',
        'Chúng tôi không bán thông tin của bạn và không dùng cho tiếp thị không liên quan.',
      ]],
      ['Thông tin được lưu ở đâu', [
        'Yêu cầu được lưu trong hồ sơ bán hàng của HMV: một bảng tính Google Sheets có giới hạn quyền truy cập, chỉ bộ phận kinh doanh của HMV và tài khoản dịch vụ ghi dữ liệu mới mở được. Bảng tính chứa toàn bộ thông tin nêu trên, cùng mã yêu cầu, ngôn ngữ và phân loại của yêu cầu (thương hiệu HMV, dịch vụ và loại yêu cầu).',
        'Khi một yêu cầu được lưu, bộ phận kinh doanh của HMV nhận thông báo trong một kênh Telegram riêng tư. Thông báo gồm thông tin bạn cung cấp để bộ phận kinh doanh liên hệ với bạn: tên công ty, họ tên, email công việc, số điện thoại, kênh liên hệ ưu tiên cùng số hoặc ID của bạn trên kênh đó, việc bạn có đồng ý từng nội dung hay không, yêu cầu và ghi chú của bạn (nội dung quá dài có thể được rút gọn). Thông báo cũng gồm mã yêu cầu, thời điểm, ngôn ngữ, phân loại, trang bạn gửi yêu cầu, trang web đã dẫn bạn đến và thẻ chiến dịch nếu có.',
        'Google (bảng tính), Telegram (thông báo) và nhà cung cấp lưu trữ trang web xử lý dữ liệu này thay mặt HMV, và có thể xử lý trên máy chủ ngoài Việt Nam.',
        'Dữ liệu sử dụng trang (ví dụ: Trade Desk được mở hoặc một yêu cầu đã được gửi) không bao giờ bao gồm thông tin liên hệ hay nội dung yêu cầu của bạn. Dữ liệu này nằm trong trình duyệt của bạn. Sau này HMV có thể dùng Google Analytics hoặc Meta Pixel để đếm lượt truy cập và số yêu cầu: các công cụ này chỉ chạy sau khi bạn đồng ý trên trang web, bạn có thể đổi lựa chọn ngay tại trang này, và chúng không nhận thông tin liên hệ, mã kiện hàng hay nội dung bạn viết.',
        'Nếu bạn chọn trao đổi tiếp qua WhatsApp, Zalo hoặc email sau khi gửi, cuộc trao đổi đó tuân theo điều khoản của dịch vụ tương ứng.',
      ]],
      ['Thời gian lưu trữ', ['Trong thời gian cần thiết để xử lý yêu cầu và mối quan hệ kinh doanh sau đó, trừ khi pháp luật có yêu cầu khác.']],
      ['Lựa chọn của bạn', ['Bạn có thể đề nghị HMV cung cấp, chỉnh sửa hoặc xóa thông tin trong yêu cầu của bạn, hoặc ngừng liên hệ, qua thông tin liên hệ tại trang Kết nối hợp tác. Vui lòng nêu mã yêu cầu của bạn.']],
    ],
  },
};
