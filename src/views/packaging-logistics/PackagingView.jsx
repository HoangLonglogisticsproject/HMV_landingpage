import {
  PackageCheck,
  Truck,
  ShieldCheck,
  CheckCircle2,
  ArrowUpRight,
  Boxes,
  ThermometerSnowflake,
  Container,
  Layers,
  ArrowRight,
  Maximize2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Lightbox, ZoomTrigger } from '@/components/common/Lightbox';
import { Link } from '@/lib/navigation';
import { packagingData } from '@/data/operationalLogistics';
import { ImagePreview } from './ImagePreview';
import Image from '@/lib/image';

// Packaging page body, shared by both builds. Server-rendered; the photo preview is the only client island.
export function PackagingView({ lang }) {
  const vi = lang === 'vi';
  const { standards, transportStages, stats } = packagingData;

  return (
    <div className="pack-logistics-page">
      <Lightbox>

      {/* HERO SECTION */}
      <PackagingHero vi={vi} stats={stats} />

      {/* PART 1: PACKAGING STANDARDS & PALLETIZATION */}
      <PackagingStandards vi={vi} standards={standards} />

      {/* PART 2: TRANSPORTATION & DISPATCH WORKFLOW */}
      <TransportStages vi={vi} transportStages={transportStages} />

      {/* PART 3: QUALITY ASSURANCE & BOTTOM CTA */}
      <QualityAssurance vi={vi} />

      {/* FULLSCREEN PHOTO PREVIEW MODAL */}
      <ImagePreview lang={lang} />
      </Lightbox>
    </div>
  );
}

function PackagingHero({ vi, stats }) {
  return (
    <section className="pack-hero-section">
      <div className="content-width">
        <div className="pack-hero-header">
          <div className="pack-badge">
            <PackageCheck size={13} />
            <span>
              {vi
                ? 'NĂNG LỰC VẬN HÀNH THỰC TẾ · PACKAGING & FREIGHT'
                : 'ON-SITE OPERATIONAL CAPACITY · PACKAGING & FREIGHT'}
            </span>
          </div>
          <h1>
            {vi ? (
              <>
                Quy Cách Đóng Gói Chuẩn Quốc Tế <br />
                <span>& Vận Chuyển Container Xuất Khẩu</span>
              </>
            ) : (
              <>
                Export-Grade Packaging Standards <br />
                <span>& High-Cube Container Freight</span>
              </>
            )}
          </h1>
          <p className="pack-hero-desc">
            {vi
              ? 'Ảnh do HMV Global cung cấp, minh họa quy trình đóng gói, đóng pallet và đóng container. Không mặc định tên hoặc quyền sở hữu cơ sở.'
              : 'Photographs supplied by HMV Global showing packing, palletising and container-loading practices. Facility names and ownership are not asserted.'}
          </p>
        </div>

        {/* QUICK STATS STRIP */}
        <div className="pack-stats-banner">
          {stats.map((s) => (
            <div key={s.labelEn} className="pack-stat-item">
              <strong>{vi ? s.valueVi : s.valueEn}</strong>
              <span>{vi ? s.labelVi : s.labelEn}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function PackagingStandards({ vi, standards }) {
  return (
    <section className="section-pad pack-standards-section">
      <div className="content-width">
        <div className="section-heading-split">
          <div>
            <div className="pack-badge badge-green">
              <Boxes size={13} />
              <span>
                {vi ? 'TIÊU CHUẨN ĐÓNG KIỆN' : 'PACKAGING & PALLETIZATION'}
              </span>
            </div>
            <h2>
              {vi
                ? 'Quy Chuẩn Đóng Gói Bảo Vệ Đa Tầng'
                : 'Multi-Tiered Protective Packaging Standards'}
            </h2>
          </div>
          <p>
            {vi
              ? 'Mọi kiện hàng xuất khẩu của HMV Global đều được đóng gói theo quy chuẩn quốc tế nghiêm ngặt, triệt tiêu nguy cơ móp méo, va đập hoặc ngưng tụ hơi nước trong các hải trình xuyên đại dương kéo dài 25–35 ngày.'
              : 'Every export consignment handled by HMV Global adheres to rigorous international protocols, eliminating crushing, shifting, and humidity condensation risks throughout 25-35 day intercontinental sea routes.'}
          </p>
        </div>

        <div className="pack-grid">
          {standards.map((item, idx) => (
            <article key={item.id} className="pack-card">
              <ZoomTrigger image={item.image} className="pack-card-media">
                <Image
                  src={item.image}
                  alt={vi ? item.titleVi : item.titleEn}
                  sizes="(max-width: 600px) calc(100vw - 40px), (max-width: 960px) 46vw, (max-width: 1200px) 30vw, 270px"
                  loading="lazy"
                  decoding="async"
                />
                <div className="pack-card-tag">
                  <span>{vi ? item.tagVi : item.tagEn}</span>
                </div>
                {/* Decorative: the card itself is the zoom button (ZoomTrigger), so this is an icon, not a nested button. */}
                <span className="pack-zoom-btn inline-block" title={vi ? 'Xem ảnh phóng to' : 'Zoom photo'} aria-hidden="true">
                  <Maximize2 size={15} />
                </span>
              </ZoomTrigger>
              <div className="pack-card-body">
                <div className="pack-card-meta">
                  <span className="pack-card-badge">
                    {vi ? item.badgeVi : item.badgeEn}
                  </span>
                  <span className="pack-card-num">0{idx + 1}</span>
                </div>
                <h3>{vi ? item.titleVi : item.titleEn}</h3>
                <p>{vi ? item.descVi : item.descEn}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function TransportStages({ vi, transportStages }) {
  return (
    <section className="section-pad pack-stages-section">
      <div className="content-width">
        <div className="section-heading-split">
          <div>
            <div className="pack-badge badge-navy">
              <Truck size={13} />
              <span>
                {vi
                  ? 'VẬN HÀNH LOGISTICS THỰC ĐỊA'
                  : 'ON-SITE FREIGHT EXECUTION'}
              </span>
            </div>
            <h2>
              {vi
                ? 'Quy Trình Xếp Dỡ & Vận Chuyển Container'
                : 'Cross-Dock Loading & Container Drayage'}
            </h2>
          </div>
          <p>
            {vi
              ? 'Trình tự ba bước thường gặp từ kho đến container: xếp dỡ bằng xe nâng, đóng hàng theo yêu cầu nhiệt độ và niêm phong container.'
              : 'A typical three-stage sequence from warehouse to container: forklift handling, loading planned around temperature, and container sealing.'}
          </p>
        </div>

        <div className="transport-stages-list">
          {transportStages.map((stage, idx) => (
            <div
              key={stage.id}
              className={`transport-stage-row ${idx % 2 === 1 ? 'row-reversed' : ''}`}
            >
              <ZoomTrigger image={stage.image} className="stage-media">
                <Image
                  src={stage.image}
                  alt={vi ? stage.titleVi : stage.titleEn}
                  sizes="(max-width: 960px) calc(100vw - 72px), (max-width: 1280px) 44vw, 554px"
                  loading="lazy"
                  decoding="async"
                />
                <div className="stage-stat-pill">
                  <strong>{vi ? stage.statVi : stage.statEn}</strong>
                  <span>{vi ? stage.statLabelVi : stage.statLabelEn}</span>
                </div>
              </ZoomTrigger>

              <div className="stage-content">
                <span className="stage-step-tag">
                  {vi ? stage.stageVi : stage.stageEn}
                </span>
                <h3>{vi ? stage.titleVi : stage.titleEn}</h3>
                <p className="stage-desc">
                  {vi ? stage.descVi : stage.descEn}
                </p>

                <ul className="stage-checklist">
                  <li>
                    <CheckCircle2 size={16} />
                    <span>
                      {vi
                        ? 'Đội ngũ kỹ thuật kho giám sát và ký biên bản kiểm đếm'
                        : 'Dock superintendents supervise piece counts and checklist sign-off'}
                    </span>
                  </li>
                  <li>
                    <CheckCircle2 size={16} />
                    <span>
                      {vi
                        ? 'Kiểm tra thông số kỹ thuật sàn xe và nhiệt độ trước khi nhồi hàng'
                        : 'Pre-trip container floor integrity and temperature validation'}
                    </span>
                  </li>
                  <li>
                    <CheckCircle2 size={16} />
                    <span>
                      {vi
                        ? 'Dán nhãn an toàn hàng hóa & cung cấp hồ sơ ảnh xếp dỡ cho đối tác'
                        : 'Dangerous/fragile placards and full photographic loading dossier'}
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function QualityAssurance({ vi }) {
  return (
    <section className="section-pad pack-assurance-section">
      <div className="content-width">
        <div className="pack-assurance-card">
          <div className="assurance-left">
            <div className="pack-badge badge-cyan">
              <ShieldCheck size={13} />
              <span>
                {vi
                  ? 'BẢO VỆ CHẤT LƯỢNG SẢN PHẨM'
                  : 'PRODUCT PROTECTION'}
              </span>
            </div>
            <h2>
              {vi
                ? 'Bảo Vệ Giá Trị Sản Phẩm Từ Nông Trại Đến Thị Trường Toàn Cầu'
                : 'Preserving Product Integrity from Origin Farms to Global Markets'}
            </h2>
            <p>
              {vi
                ? 'Tại HMV Global, quy cách đóng gói và logistics là một phần của giao dịch. Đóng gói, đóng hàng và chứng từ được hoạch định để bảo vệ chất lượng và khả năng truy xuất; điều kiện giao hàng, kiểm định và trách nhiệm được thống nhất trong từng hợp đồng.'
                : 'At HMV Global, packaging and logistics are part of the trade itself. Packing, loading and documents are planned to protect product condition and traceability; delivery terms, inspection and responsibilities are agreed in each contract.'}
            </p>
            <div className="assurance-actions">
              <Button asChild variant="brand" size="lg">
                <Link to="/contact">
                  {vi
                    ? 'Yêu Cầu Báo Giá & Quy Cách Vận Chuyển'
                    : 'Request Freight & Packaging Quotation'}
                  <ArrowRight size={16} />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link to="/supply-chain">
                  {vi
                    ? 'Xem Toàn Bộ Chuỗi Cung Ứng'
                    : 'Explore Complete Supply Chain'}
                  <ArrowUpRight size={16} />
                </Link>
              </Button>
            </div>
          </div>

          <div className="assurance-right">
            <div className="assurance-feature-box">
              <ThermometerSnowflake size={26} className="feature-icon" />
              <div>
                <h4>
                  {vi
                    ? 'Ghi nhận nhiệt độ'
                    : 'Temperature Recording'}
                </h4>
                <p>
                  {vi
                    ? 'Thiết bị ghi nhiệt độ có thể được chỉ định cho lô hàng lạnh khi sản phẩm hoặc người mua yêu cầu.'
                    : 'Temperature recorders can be specified for refrigerated shipments where the product or buyer requires them.'}
                </p>
              </div>
            </div>

            <div className="assurance-feature-box">
              <Container size={26} className="feature-icon" />
              <div>
                <h4>
                  {vi
                    ? 'Vận tải container ra cảng'
                    : 'Container Trucking to Port'}
                </h4>
                <p>
                  {vi
                    ? 'Vận tải container từ điểm đóng hàng đến cảng được bố trí theo từng lô hàng.'
                    : 'Container trucking from the loading point to the port is arranged for each shipment.'}
                </p>
              </div>
            </div>

            <div className="assurance-feature-box">
              <Layers size={26} className="feature-icon" />
              <div>
                <h4>
                  {vi
                    ? 'Đóng Gói Tùy Biến Theo Yêu Cầu (Custom OEM)'
                    : 'Custom OEM & Private Label Packaging'}
                </h4>
                <p>
                  {vi
                    ? 'Linh hoạt quy cách thùng carton in thương hiệu riêng, đóng túi hút chân không, thùng xốp hoặc phuy 200L.'
                    : 'Flexible buyer-specified private label boxes, vacuum packs, insulated cartons, or aseptic 200L drums.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
