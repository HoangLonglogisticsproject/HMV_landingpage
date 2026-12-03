import { Link } from '@/lib/navigation';
import {
  ArrowUpRight,
  Sprout,
  Wind,
  Truck,
  ShieldCheck,
  Snowflake,
  FileCheck,
  Anchor,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { products, photos } from '@/data/hmv';
import { productPhotos } from '@/data/productPhotos';
import Image from '@/lib/image';

// The leadership's experience in years, by field: [years, English label, Vietnamese label].
const LEADERSHIP = [
  [30, 'Customs experience', 'Kinh nghiệm hải quan'],
  [25, 'International trade', 'Thương mại quốc tế'],
  [16, 'Logistics & supply chain', 'Logistics & chuỗi cung ứng'],
];

export function SupplyChainPillars({ lang }) {
  const vi = lang === 'vi';

  const logisticsFeatures = vi
    ? [
        {
          icon: Snowflake,
          title: 'Yêu cầu chuỗi lạnh',
          desc: 'Yêu cầu nhiệt độ được thống nhất theo từng sản phẩm và lô hàng, từ khâu đóng gói đến container lạnh, và được theo dõi theo phương án đã thống nhất.',
        },
        {
          icon: FileCheck,
          title: 'Thủ tục hải quan và chứng từ xuất khẩu',
          desc: 'Điều phối chứng từ xuất khẩu như giấy chứng nhận kiểm dịch thực vật và giấy chứng nhận xuất xứ theo sản phẩm và thị trường đích. Yêu cầu nhập khẩu tại nơi đến được phối hợp với người mua hoặc đại lý của người mua.',
        },
        {
          icon: Anchor,
          title: 'Hoạch định vận tải biển quốc tế',
          desc: 'Lô hàng đường biển đi châu Âu và Bắc Mỹ được hoạch định theo từng lô. Thời gian vận chuyển phụ thuộc hãng tàu, tuyến và mùa, và được xác nhận trong từng đề xuất.',
        },
        {
          icon: ShieldCheck,
          title: 'Một đầu mối điều phối khép kín',
          desc: 'Khách hàng B2B quốc tế làm việc với một đầu mối cho chất lượng nguồn hàng, chứng từ và các cam kết giao hàng được thống nhất trong từng hợp đồng.',
        },
      ]
    : [
        {
          icon: Snowflake,
          title: 'Cold Chain Requirements',
          desc: 'Temperature requirements are agreed for each product and shipment, from packing to refrigerated container, and monitored according to the agreed arrangements.',
        },
        {
          icon: FileCheck,
          title: 'Customs & Export Documentation',
          desc: 'Coordination of export documents such as phytosanitary certificates and certificates of origin, according to the product and destination. Import requirements at destination are coordinated with the buyer or its agent.',
        },
        {
          icon: Anchor,
          title: 'Ocean Freight Planning',
          desc: 'Ocean shipments to Europe and North America are planned per shipment. Transit times depend on the carrier, routing and season, and are confirmed in each proposal.',
        },
        {
          icon: ShieldCheck,
          title: 'Single Commercial Point of Contact',
          desc: 'International buyers work with one accountable team for product quality, documentation and the delivery commitments agreed in each contract.',
        },
      ];

  return (
    <div className="supply-pillars-wrapper">
      {/* Quick jump navigation */}
      <PillarNav vi={vi} />

      {/* PILLAR 1: FARMING & EXPORT COMMODITIES (MAIN) */}
      <FarmingPillar vi={vi} lang={lang} />

      {/* PILLAR 2: WIND ENERGY & INFRASTRUCTURE (MAIN) */}
      <WindEnergyPillar vi={vi} />

      {/* PILLAR 3: COMPREHENSIVE LOGISTICS BACKBONE (AUXILIARY / OPERATIONAL CAPACITY) */}
      <LogisticsPillar vi={vi} logisticsFeatures={logisticsFeatures} />
    </div>
  );
}

function PillarNav({ vi }) {
  return (
    <nav
      className="content-width pillar-anchors-bar"
      aria-label={vi ? 'Điều hướng năng lực' : 'Capabilities navigation'}
    >
      <span className="pillar-anchors-label">
        {vi ? 'TRỌNG TÂM CHIẾN LƯỢC:' : 'STRATEGIC FOCUS:'}
      </span>
      <div className="pillar-anchor-links">
        <a href="#commodities" className="pillar-pill pillar-pill-green">
          <Sprout size={14} />
          <span>{vi ? 'Nông sản xuất khẩu ' : 'Agri-Produce '}</span>
        </a>
        <a href="#wind-energy" className="pillar-pill pillar-pill-cyan">
          <Wind size={14} />
          <span>{vi ? 'Dự án điện gió ' : 'Wind Energy '}</span>
        </a>
        <a
          href="#logistics-capacity"
          className="pillar-pill pillar-pill-navy"
        >
          <Truck size={14} />
          <span>{vi ? 'Vận hành logistics ' : 'Logistics Backbone '}</span>
        </a>
        <a href="#supply" className="pillar-pill pillar-pill-muted">
          <span>{vi ? 'Quy trình 6 mắt xích ↓' : '6-Stage Process ↓'}</span>
        </a>
      </div>
    </nav>
  );
}

function FarmingPillar({ vi, lang }) {
  return (
    <section
      id="commodities"
      className="section-pad pillar-block pillar-farming"
    >
      <div className="content-width">
        <div className="pillar-header">
          <div className="pillar-badge badge-green">
            <Sprout size={13} />
            <span>
              {vi
                ? 'MẢNG KINH DOANH CHÍNH · NÔNG NGHIỆP'
                : 'CORE BUSINESS PILLAR · AGRICULTURE'}
            </span>
          </div>
          <h2>
            {vi
              ? 'Năng lực vùng trồng và nông sản xuất khẩu'
              : 'Farming Origins & Export Agri-Commodities'}
          </h2>
          <p className="pillar-desc">
            {vi
              ? 'HMV Global làm việc với các nhà vườn và hợp tác xã liên kết tại Việt Nam. Quy trình canh tác, kiểm nghiệm dư lượng và chứng nhận (nếu có) được xem xét theo từng vùng trồng, sản phẩm và lô hàng trước khi đề xuất.'
              : 'HMV Global works with partner growers and cooperatives in Vietnam. Cultivation practices, residue testing and any certification are reviewed for the specific grower, product and lot before a proposal.'}
          </p>
        </div>

        <div className="pillar-products-grid">
          {products.map(p => {
            const photo = productPhotos[p.id];
            return (
              <article key={p.id} className="pillar-product-card">
                {photo && (
                  <figure className="pillar-card-photo">
                    <Image
                      src={photo.src}
                      width={photo.width}
                      height={photo.height}
                      sizes="(max-width: 800px) calc(100vw - 40px), (max-width: 1100px) 46vw, 369px"
                      alt={vi ? photo.altVi : photo.altEn}
                      loading="lazy"
                      decoding="async"
                    />
                    <span className="pillar-product-cat">{p.category}</span>
                  </figure>
                )}
                <div className="pillar-card-body">
                  <h3>{p[lang]}</h3>
                  <p className="pillar-card-sub">{vi ? p.subVi : p.subEn}</p>
                  <ul className="pillar-card-specs">
                    {p.specs.slice(0, 3).map((spec) => (
                      <li key={spec}>
                        <CheckCircle2 size={13} />
                        <span>{spec.split(' / ')[vi ? 1 : 0]}</span>
                      </li>
                    ))}
                  </ul>
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="pillar-card-cta"
                  >
                    <Link to={`/products/${p.id}`}>
                      {vi ? 'Chi tiết quy cách' : 'Specifications'}
                      <ArrowUpRight size={14} />
                    </Link>
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function WindEnergyPillar({ vi }) {
  return (
    <section
      id="wind-energy"
      className="section-pad pillar-block pillar-wind"
    >
      <div className="content-width">
        <div className="pillar-wind-grid">
          <div className="pillar-wind-content">
            <div className="pillar-badge badge-cyan">
              <Wind size={13} />
              <span>
                {vi
                  ? 'MẢNG KINH DOANH CHÍNH · NĂNG LƯỢNG TÁI TẠO'
                  : 'CORE BUSINESS PILLAR · RENEWABLE ENERGY'}
              </span>
            </div>
            <h2>
              {vi
                ? 'Dự án điện gió và chuyển đổi năng lượng xanh'
                : 'Wind Energy Projects & Renewable Horizons'}
            </h2>
            <p className="pillar-desc">
              {vi
                ? 'Điện gió là trọng tâm chiến lược dài hạn trong hệ sinh thái mở rộng của HMV Global. Chúng tôi tham gia điều phối chuỗi cung ứng vật tư hạ tầng, kết cấu tuabin và giải pháp hậu cần chuyên dụng cho các dự án điện gió ngoài khơi (Offshore) và trên bờ (Onshore) tại Việt Nam.'
                : 'Wind energy represents a strategic long-term horizon within the expanding HMV Global ecosystem. We coordinate infrastructure supply chains, turbine structural components and specialized engineering logistics for onshore and offshore wind farms.'}
            </p>

            <div className="pillar-wind-highlights">
              <div className="wind-point">
                <div className="wind-point-num">01</div>
                <div>
                  <h4>
                    {vi
                      ? 'Chuỗi cung ứng hạ tầng và cấu kiện tuabin'
                      : 'Turbine & Infrastructure Supply Chain'}
                  </h4>
                  <p>
                    {vi
                      ? 'Cung ứng vật tư thiết bị, tháp tuabin, cánh quạt và hỗ trợ kỹ thuật đồng bộ cho các cụm trang trại điện gió quy mô lớn.'
                      : 'Coordinating supply chains for towers, blades, nacelles and specialized auxiliary hardware for utility-scale wind farms.'}
                  </p>
                </div>
              </div>

              <div className="wind-point">
                <div className="wind-point-num">02</div>
                <div>
                  <h4>
                    {vi
                      ? 'Cam kết Net Zero và giảm dấu chân carbon'
                      : 'Net Zero Commitment & Decarbonization'}
                  </h4>
                  <p>
                    {vi
                      ? 'Kết hợp chuỗi cung ứng năng lượng tái tạo với định hướng nông nghiệp tuần hoàn, đáp ứng cơ chế CBAM và tiêu chuẩn phát thải khắt khe của EU.'
                      : 'Harmonizing renewable energy with circular agriculture to comply with the European CBAM mechanism and international sustainability criteria.'}
                  </p>
                </div>
              </div>

              <div className="wind-point">
                <div className="wind-point-num">03</div>
                <div>
                  <h4>
                    {vi
                      ? 'Vận chuyển thiết bị siêu trường siêu trọng'
                      : 'Heavy-Lift & Project Logistics'}
                  </h4>
                  <p>
                    {vi
                      ? 'Phối hợp phương án logistics hàng dự án cho các cấu kiện công nghiệp nặng, theo yêu cầu kỹ thuật của từng dự án.'
                      : 'Project logistics coordination for heavy, oversized wind energy components, planned to the technical requirements of each project.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="pillar-wind-actions">
              <Button asChild variant="brand" size="lg">
                <Link to="/contact?service=logistics">
                  {vi
                    ? 'Trao đổi về dự án điện gió'
                    : 'Discuss Wind Projects'}
                  <ArrowUpRight size={16} />
                </Link>
              </Button>
            </div>
          </div>

          <figure className="pillar-wind-media">
            <Image
              src={photos.wind}
              sizes="(max-width: 1100px) calc(100vw - 40px), 468px"
              alt={
                vi
                  ? 'Dự án điện gió hiện đại tại Việt Nam'
                  : 'Modern wind energy turbines in Vietnam'
              }
              width={1200}
              height={800}
              loading="lazy"
              decoding="async"
            />
            <figcaption>
              {vi
                ? 'Hạ tầng điện gió & chuỗi cung ứng năng lượng tái tạo · Hệ sinh thái HMV Global'
                : 'Wind energy infrastructure & renewable supply chain · HMV Global Ecosystem'}
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}

function LogisticsPillar({ vi, logisticsFeatures }) {
  return (
    <section
      id="logistics-capacity"
      className="section-pad pillar-block pillar-logistics"
    >
      <div className="content-width">
        <div className="pillar-header text-center">
          <div className="pillar-badge badge-navy">
            <Truck size={13} />
            <span>
              {vi
                ? 'NĂNG LỰC VẬN HÀNH PHỤ TRỢ · TOÀN DIỆN'
                : 'AUXILIARY OPERATIONAL BACKBONE · END-TO-END'}
            </span>
          </div>
          <h2>
            {vi
              ? 'Năng lực vận hành logistics khép kín'
              : 'Integrated Logistics Execution Capacity'}
          </h2>
          <div className="logistics-statement-box">
            <p>
              {vi
                ? 'Logistics là một phần cách HMV Global hỗ trợ giao dịch: chuyên môn hải quan, điều phối tại cảng và hoạch định logistics giúp giảm rủi ro có thể tránh được ở mỗi điểm bàn giao. Phạm vi và trách nhiệm được thống nhất theo từng lô hàng.'
                : 'Logistics is part of how HMV Global supports its trade: customs knowledge, port coordination and logistics planning help reduce avoidable risks at each handover. Scope and responsibilities are agreed for each shipment.'}
            </p>
          </div>
        </div>

        <div className="logistics-features-grid">
          {logisticsFeatures.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="logistics-feature-card">
                <div className="logistics-icon-wrap">
                  <Icon size={24} />
                </div>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Specialized Logistics Banner */}
        <LogisticsComplianceCard vi={vi} />

        {/* The leadership's experience, not the age of HMV Global (the same figures as the Logistics hub and Trade Solutions). */}
        <div className="logistics-proof-banner">
          {LEADERSHIP.map(([years, en, viLabel]) => (
            <div key={en} className="proof-metric">
              <strong>{vi ? `${years} năm` : `${years} years`}</strong>
              <span>{vi ? viLabel : en}</span>
            </div>
          ))}
        </div>
        <p className="proof-note">
          {vi
            ? 'Kinh nghiệm của đội ngũ lãnh đạo HMV Global, không phải số năm hoạt động của công ty.'
            : "Experience of HMV Global's leadership team, not the age of the company."}
        </p>

        <div style={{ marginTop: '28px', textAlign: 'center' }}>
          {/* The label is 420 px on one line: it wraps inside the button below about 460 px instead of widening the page (the shared Button does not shrink or wrap). */}
          <Button asChild size="lg" variant="brand" className="h-auto min-h-10 shrink py-2 text-center whitespace-normal">
            <Link to="/packaging-logistics">
              {vi
                ? 'Xem tiêu chuẩn thực tế đóng gói và đóng container'
                : 'View Real Packaging & Container Freight Protocols'}
              <ArrowUpRight size={18} style={{ marginLeft: 8 }} />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

function LogisticsComplianceCard({ vi }) {
  return (
    <div className="logistics-compliance-card">
      <div className="compliance-card-left">
        <div className="compliance-card-badge">
          <Truck size={14} />
          <span>
            {vi
              ? 'LOGISTICS · HẢI QUAN · THƯƠNG MẠI QUỐC TẾ'
              : 'LOGISTICS · CUSTOMS · INTERNATIONAL TRADE'}
          </span>
        </div>
        <h3>
          {vi
            ? 'Logistics hỗ trợ chuỗi cung ứng và thương mại quốc tế'
            : 'Logistics that supports the supply chain and international trade'}
        </h3>
        <p>
          {vi
            ? 'HMV Global kết hợp chuyên môn hải quan, điều phối giao nhận tại cảng và kinh nghiệm thương mại để hỗ trợ chuỗi cung ứng nông sản và các lô hàng xuyên biên giới. Nhu cầu, trách nhiệm và phương án giao nhận được đánh giá theo từng yêu cầu.'
            : 'HMV Global combines customs knowledge, port coordination and commercial experience to support agricultural supply chains and cross-border shipments. Requirements, responsibilities and delivery options are assessed for each inquiry.'}
        </p>
        <div className="compliance-trust-tags">
          <span>{vi ? 'Hải quan & chứng từ' : 'Customs & documentation'}</span>
          <span>{vi ? 'Điều phối tại cảng' : 'Port coordination'}</span>
          <span>{vi ? 'Ghép hàng VN – Campuchia' : 'VN – Cambodia consolidation'}</span>
        </div>
      </div>
      <div className="compliance-card-action">
        <Button
          asChild
          size="lg"
          variant="brand"
          className="compliance-link-btn"
        >
          <Link to="/logistics">
            <span>
              {vi
                ? 'Xem trang Logistics'
                : 'Explore logistics'}
            </span>
            <ArrowUpRight size={18} />
          </Link>
        </Button>
      </div>
    </div>
  );
}
