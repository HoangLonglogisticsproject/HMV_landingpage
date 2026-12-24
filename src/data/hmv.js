import factory from '@/assets/factory-visit.webp';
import material from '@/assets/material-visit.webp';
import discussion from '@/assets/material-discussion.webp';
import outdoor from '@/assets/outdoor-team.webp';
import forest from '@/assets/forest-team.webp';
import gathering from '@/assets/team-gathering.webp';
import farm from '@/assets/fruitFarm.webp';
import grower from '@/assets/grower-visit.webp';
import farmTeam from '@/assets/farm-team.webp';
import fruitWeighing from '@/assets/fruitWeighing.webp';
import opening from '@/assets/opening-visit.webp';
import openingGroup from '@/assets/opening-gathering.webp';
import openingFlowers from '@/assets/opening-flowers.webp';
import windEnergy from '@/assets/hmv-wind-energy.webp';
import { assetSrc } from '@/lib/utils';
export const photos = Object.fromEntries(Object.entries({ factory: factory, material: material, discussion: discussion, outdoor: outdoor, forest: forest, gathering: gathering, farm: farm, grower: grower, farmTeam: farmTeam, fruitWeighing: fruitWeighing, opening: opening, openingGroup: openingGroup, openingFlowers: openingFlowers, wind: windEnergy }).map(([k, v]) => [k, assetSrc(v)]));
export const photoCopy = {
 en:{farm:'Passion fruit growing on the vine',grower:'A visit to a passion fruit growing area',farmTeam:'Conversations at the growing area',weighing:'A closer look at the fruit',opening:'Meeting in person',openingGroup:'People & shared occasions',flowers:'A congratulatory floral display',organic:'Organic requirements and certification are reviewed for the specific grower, product and lot before quotation.',wind:'Wind energy infrastructure & renewable supply chain in Vietnam'},
 vi:{farm:'Chanh dây trên giàn trồng',grower:'Chuyến thăm vùng trồng chanh dây',farmTeam:'Trao đổi tại vùng nguyên liệu',weighing:'Quan sát và cân mẫu trái',opening:'Gặp gỡ trực tiếp',openingGroup:'Con người & những dịp gặp gỡ',flowers:'Hoa chúc mừng tại buổi gặp mặt',organic:'Yêu cầu organic và chứng nhận được đối chiếu với vùng trồng, sản phẩm và lô hàng cụ thể trước khi báo giá.',wind:'Hạ tầng điện gió & chuỗi cung ứng năng lượng tái tạo tại Việt Nam'}
};
export const baseUrl = 'https://www.hmv-global.com';
export const products = [
 {id:'passion-fruit', en:'Passion fruit', vi:'Chanh dây', subEn:'Fresh whole fruit, to buyer specifications', subVi:'Trái tươi nguyên quả, quy cách theo nhu cầu', specs:['Product form / Dạng hàng','Brix & acidity / Brix & độ axit','Packaging / Quy cách đóng gói','Temperature / Nhiệt độ bảo quản']},
 {id:'dried-cassava-chips', en:'Dried cassava chips', vi:'Sắn lát khô', subEn:'Feed, starch processing & bioethanol', subVi:'Thức ăn chăn nuôi, chế biến tinh bột & bioethanol', specs:['Starch content / Hàm lượng tinh bột','Moisture / Độ ẩm','Sand & silica / Cát sạn','Loading & packaging / Đóng hàng & quy cách']},
 {id:'bananas', en:'Cavendish bananas', vi:'Chuối Cavendish', subEn:'Fresh fruit, to export requirements', subVi:'Trái cây tươi, theo yêu cầu xuất khẩu', specs:['Fruit size / Kích cỡ quả','Maturity / Độ chín','Carton weight / Trọng lượng thùng','Cold chain / Chuỗi lạnh']},
 {id:'dragon-fruit', en:'Dragon fruit', vi:'Thanh long', subEn:'Fresh fruit, white or red flesh', subVi:'Trái cây tươi, ruột trắng hoặc đỏ', specs:['Flesh colour / Màu ruột','Fruit grade / Phân hạng','Packaging / Đóng gói','Destination requirements / Yêu cầu thị trường']},
 {id:'spices', en:'Spices', vi:'Gia vị', subEn:'Pepper, cinnamon and star anise', subVi:'Tiêu, quế và hồi', specs:['Variety / Loại gia vị','Moisture / Độ ẩm','Microbiology / Vi sinh','Processing / Dạng chế biến']},
 {id:'nuts', en:'Cashew nuts', vi:'Hạt điều', subEn:'Grade & format aligned with your brief', subVi:'Phân hạng & dạng hàng theo nhu cầu', specs:['Kernel grade / Phân hạng nhân','Moisture / Độ ẩm','Defect tolerance / Tỷ lệ lỗi','Packaging / Đóng gói']},
 {id:'tapioca-starch', en:'Tapioca starch', vi:'Tinh bột sắn', subEn:'Specifications for food & industrial buyers', subVi:'Thông số cho khách hàng thực phẩm & công nghiệp', specs:['Application / Ứng dụng','Moisture / Độ ẩm','Viscosity / Độ nhớt','Packaging / Đóng gói'],seeAlso:{id:'dried-cassava-chips',en:'Buying dried cassava chips for feed, starch processing or bioethanol? They are a separate product.',vi:'Bạn mua sắn lát khô cho thức ăn chăn nuôi, chế biến tinh bột hoặc bioethanol? Đó là một sản phẩm riêng.'}},
];
export const stages = [
 {id:'demand',en:'Understand the demand',vi:'Hiểu nhu cầu thị trường',enText:'Product form, intended use, destination, volume and buyer requirements define the proposed supply chain. Importer, distributor and retail specifications need to be agreed before sourcing.',viText:'Dạng hàng, mục đích sử dụng, điểm đến, sản lượng và yêu cầu người mua định hình chuỗi cung ứng đề xuất. Yêu cầu của nhà nhập khẩu, nhà phân phối và kênh bán lẻ cần thống nhất trước khi tìm nguồn.'},
 {id:'origin',en:'Connect with the origin',vi:'Kết nối vùng nguyên liệu',enText:'Raw-material planning considers seasonality, product suitability, origin information and the documentation required by the buyer. Growers and sourcing partners are part of the coordination process; farm ownership is not implied.',viText:'Hoạch định nguyên liệu xem xét mùa vụ, sự phù hợp của sản phẩm, thông tin xuất xứ và hồ sơ người mua yêu cầu. Vùng trồng và đối tác nguồn hàng tham gia quá trình điều phối; không mặc định HMV sở hữu nông trại.'},
 {id:'quality',en:'Define quality together',vi:'Thống nhất yêu cầu chất lượng',enText:'Agree grades, inspection methods, testing requirements and lot documentation. Certificates and laboratory results must relate to the actual product, grower or processing facility, and be verified for each proposal.',viText:'Thống nhất phân hạng, phương pháp kiểm định, yêu cầu kiểm nghiệm và hồ sơ lô hàng. Chứng nhận và kết quả kiểm nghiệm phải gắn với sản phẩm, vùng trồng hoặc cơ sở chế biến thực tế, được xác minh cho từng đề xuất.'},
 {id:'processing',en:'Coordinate product readiness',vi:'Điều phối chế biến & hoàn thiện',enText:'Depending on the product brief, the proposed route may include sorting, preliminary preparation, partner processing and packaging. Facility suitability and the division of responsibilities are confirmed before commitment.',viText:'Theo yêu cầu sản phẩm, hành trình đề xuất có thể gồm phân loại, sơ chế, chế biến cùng đối tác và đóng gói. Sự phù hợp của cơ sở và phân chia trách nhiệm được xác nhận trước khi cam kết.'},
 {id:'trade',en:'Bring the trade together',vi:'Kết nối thương mại quốc tế',enText:'Align specifications, quotation terms, Incoterms, payment arrangements and export documentation with the buyer. Price, availability and delivery timing are established in the commercial proposal, not assumed on this website.',viText:'Thống nhất thông số, báo giá, Incoterms, thanh toán và chứng từ xuất khẩu với người mua. Giá, nguồn cung và thời gian giao hàng được xác nhận trong đề xuất thương mại, không mặc định trên website.'},
 {id:'market',en:'Plan the path to market',vi:'Hoạch định đường đến thị trường',enText:'Delivery planning supports the agreed trade, including temperature requirements and handovers where applicable. Importer and retail-channel requirements form the target—not a claim of existing supermarket supply relationships.',viText:'Kế hoạch giao hàng hỗ trợ giao dịch đã thống nhất, gồm điều kiện nhiệt độ và bàn giao khi cần thiết. Yêu cầu nhà nhập khẩu và kênh bán lẻ là mục tiêu phục vụ, không phải tuyên bố về quan hệ cung ứng siêu thị hiện có.'},
];
export const copy = {
 en:{
  about:'About HMV',
  activities:'Activities',
  contact:'Contact',
  rights:'All rights reserved.',
  visit:'On-site visits',
  materialVisit:'Material-site conversations',
  outdoor:'Time outdoors',
  gathering:'Shared moments',
  photoNote:'Photos supplied by HMV. Facility names, ownership and partner identities are not asserted.',
  processNote:'The stages describe our coordination approach. Scope, partners, facilities, certificates and delivery commitments are confirmed for each commercial proposal.',
  fieldText:'A closer look at the people and moments behind HMV. Site visits, shared conversations and time outdoors.',
  notfound:'This page could not be found.',
  specNote:'These are quotation inputs, not verified HMV test results or fixed technical specifications.',
  confirmed:'Specifications, origin, certifications, availability and commercial terms are confirmed by quotation.',
 },
 vi:{
  about:'Về HMV',
  activities:'Hoạt động',
  contact:'Liên hệ',
  rights:'Bảo lưu mọi quyền.',
  visit:'Chuyến thăm cơ sở',
  materialVisit:'Trao đổi tại cơ sở nguyên liệu',
  outdoor:'Hoạt động ngoài trời',
  gathering:'Khoảnh khắc gặp gỡ',
  photoNote:'Ảnh do HMV cung cấp. Không mặc định tên cơ sở, quyền sở hữu hoặc danh tính đối tác.',
  processNote:'Các bước mô tả cách tiếp cận điều phối. Phạm vi, đối tác, cơ sở, chứng nhận và điều kiện giao hàng được xác nhận theo từng đề xuất thương mại.',
  fieldText:'Nhìn gần hơn vào những con người và khoảnh khắc phía sau HMV. Những chuyến thăm, trao đổi trực tiếp và hoạt động ngoài trời.',
  notfound:'Không tìm thấy trang này.',
  specNote:'Đây là thông tin đầu vào cho báo giá, không phải kết quả kiểm nghiệm HMV hoặc thông số kỹ thuật cố định.',
  confirmed:'Thông số, xuất xứ, chứng nhận, nguồn cung và điều kiện thương mại được xác nhận theo báo giá.',
 }
};
