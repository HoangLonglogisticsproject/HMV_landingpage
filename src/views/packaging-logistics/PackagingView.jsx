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
import { packagingData } from '@/data/logistics/operationalLogistics';
import { cn } from '@/lib/utils';
import { ImagePreview } from './ImagePreview';
import Image from '@/lib/image';
import styles from './PackagingView.module.css';

// Type roles of the page: Plus Jakarta Sans for headings (the site's heading face), the legacy h1–h3 rules handed back to the
// utilities by `styles.heading`; body and supporting copy in the muted ink. Spacing on the 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 scale.
const HEADING = `${styles.heading} font-['Plus_Jakarta_Sans'] text-navy`;
const H2 = `${HEADING} text-[clamp(1.5rem,2.6vw,2.125rem)] leading-tight font-extrabold`;
const H3 = `${HEADING} text-lg leading-snug font-bold`;
const BODY = 'text-[15px] leading-relaxed text-ink-muted';
// A call to action: at least 44 px high, wraps instead of widening the page, full width on a phone.
const CTA = 'h-auto min-h-11 shrink py-2.5 text-center whitespace-normal max-[599px]:w-full';
// The zoom icon and the overlay labels sit inside the photograph's frame; the frame clips nothing it shows.
const ZOOM = 'absolute right-3 bottom-3 grid size-8 place-items-center rounded-full bg-white/90 text-navy shadow-sm';

const BADGE_TONES = {
  green: 'border-(--farm-green)/30 bg-[#e2f7f0] text-(--farm-green-ink)',
  navy: 'border-deep-blue/20 bg-[#ebeef4] text-deep-blue',
  cyan: 'border-sky-600/30 bg-[#d8eaf6] text-sky-700',
};

// The checklist of every stage (the same three points, as before).
const STAGE_CHECKLIST = {
  vi: [
    'Kiểm đếm và danh mục kiểm tra đóng hàng thống nhất cho lô hàng',
    'Tình trạng container và nhiệt độ cài đặt được kiểm tra theo thỏa thuận',
    'Ký hiệu hàng dễ vỡ theo thỏa thuận; ảnh đóng hàng khi có yêu cầu',
  ],
  en: [
    'Piece counts and a loading checklist agreed for the shipment',
    'Container condition and temperature settings checked as agreed',
    'Fragile-cargo marks as agreed; loading photos on request',
  ],
};

// The three capabilities beside the product protection call to action.
const FEATURES = [
  {
    icon: ThermometerSnowflake,
    titleVi: 'Ghi nhận nhiệt độ',
    titleEn: 'Temperature Recording',
    textVi: 'Thiết bị ghi nhiệt độ có thể được chỉ định cho lô hàng lạnh khi sản phẩm hoặc người mua yêu cầu.',
    textEn: 'Temperature recorders can be specified for refrigerated shipments where the product or buyer requires them.',
  },
  {
    icon: Container,
    titleVi: 'Vận tải container ra cảng',
    titleEn: 'Container Trucking to Port',
    textVi: 'Vận tải container từ điểm đóng hàng đến cảng được bố trí theo từng lô hàng.',
    textEn: 'Container trucking from the loading point to the port is arranged for each shipment.',
  },
  {
    icon: Layers,
    titleVi: 'Giải pháp đóng gói theo yêu cầu',
    titleEn: 'Custom Packaging Solutions',
    textVi: 'Linh hoạt quy cách theo yêu cầu của người mua: thùng carton, túi hút chân không, thùng xốp hoặc phuy 200L.',
    textEn: 'Flexible buyer-specified formats: cartons, vacuum packs, insulated cartons, or 200L drums.',
  },
];

// Packaging page body, shared by both builds. Server-rendered; the photo preview is the only client island.
export function PackagingView({ lang }) {
  const vi = lang === 'vi';
  const { standards, transportStages, stats } = packagingData;

  return (
    <div className="pack-logistics-page bg-(--surface-light)">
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

// A small uppercase label with an icon: the page's eyebrow.
function Badge({ tone, icon: Icon, children }) {
  return (
    <div className={cn(styles.tracked, 'inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold uppercase', BADGE_TONES[tone])}>
      <Icon size={13} aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

// The head of a section: its eyebrow and heading beside a short paragraph from 901 px, stacked below.
function SectionHeading({ tone, icon, eyebrow, title, children }) {
  return (
    <div className="grid gap-4 min-[901px]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] min-[901px]:items-end min-[901px]:gap-12">
      <div className="flex flex-col items-start gap-3">
        <Badge tone={tone} icon={icon}>
          {eyebrow}
        </Badge>
        <h2 className={H2}>{title}</h2>
      </div>
      <p className={cn(BODY, 'max-w-[56ch]')}>{children}</p>
    </div>
  );
}

function PackagingHero({ vi, stats }) {
  return (
    <section className="pack-hero-section bg-[linear-gradient(180deg,rgb(16_185_129/0.05)_0%,rgb(248_250_252/0)_100%)] pt-8 pb-8 min-[901px]:pt-12">
      <div className="content-width flex flex-col gap-8">
        <div className="flex max-w-5xl flex-col items-start gap-4">
          <Badge tone="green" icon={PackageCheck}>
            {vi ? 'NĂNG LỰC VẬN HÀNH THỰC TẾ · PACKAGING & FREIGHT' : 'ON-SITE OPERATIONAL CAPACITY · PACKAGING & FREIGHT'}
          </Badge>
          <h1 className={`${HEADING} text-[clamp(1.75rem,4vw,3rem)] leading-[1.1] font-extrabold`}>
            {vi ? 'Quy cách đóng gói chuẩn quốc tế' : 'Export-Grade Packaging Standards'}{' '}
            <span className="block text-brand">{vi ? 'và vận chuyển container xuất khẩu' : '& High-Cube Container Freight'}</span>
          </h1>
          <p className="max-w-[62ch] text-base leading-relaxed text-ink-muted min-[600px]:text-[17px]">
            {vi
              ? 'Ảnh do HMV Global cung cấp, minh họa quy trình đóng gói, đóng pallet và đóng container. Không mặc định tên hoặc quyền sở hữu cơ sở.'
              : 'Photographs supplied by HMV Global showing packing, palletising and container-loading practices. Facility names and ownership are not asserted.'}
          </p>
        </div>

        {/* QUICK STATS STRIP: hairlines between the cells at every column count (four, two, one) */}
        <div className="grid gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 shadow-sm min-[600px]:grid-cols-2 min-[1024px]:grid-cols-4">
          {stats.map((s) => (
            <div key={s.labelEn} className="pack-stat-item flex flex-col gap-1 bg-white p-5">
              <strong className="font-['Plus_Jakarta_Sans'] text-lg leading-snug font-bold text-navy">{vi ? s.valueVi : s.valueEn}</strong>
              <span className="text-sm leading-snug text-ink-muted">{vi ? s.labelVi : s.labelEn}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function PackagingStandards({ vi, standards }) {
  return (
    <section className="pack-standards-section py-14 max-[599px]:py-9">
      <div className="content-width flex flex-col gap-8">
        <SectionHeading
          tone="green"
          icon={Boxes}
          eyebrow={vi ? 'TIÊU CHUẨN ĐÓNG KIỆN' : 'PACKAGING & PALLETIZATION'}
          title={vi ? 'Quy chuẩn đóng gói bảo vệ đa tầng' : 'Multi-Tiered Protective Packaging Standards'}
        >
          {vi
            ? 'Quy cách đóng gói được lựa chọn theo đặc điểm sản phẩm, điều kiện vận chuyển và yêu cầu đã thống nhất với người mua nhằm hạn chế rủi ro trong quá trình xếp dỡ và vận chuyển.'
            : 'Packaging specifications are selected according to product characteristics, transport conditions and agreed buyer requirements, with the aim of reducing handling and transit risks.'}
        </SectionHeading>

        <div className="grid gap-6 min-[600px]:grid-cols-2 min-[1200px]:grid-cols-4">
          {standards.map((item, idx) => (
            <article
              key={item.id}
              className="pack-card group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              <ZoomTrigger image={item.image} title={vi ? 'Xem ảnh phóng to' : 'Zoom photo'} className="pack-card-media relative aspect-[4/3] cursor-zoom-in overflow-hidden bg-slate-900">
                <Image
                  src={item.image}
                  alt={vi ? item.titleVi : item.titleEn}
                  sizes="(max-width: 600px) calc(100vw - 40px), (max-width: 1199px) 46vw, 270px"
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none"
                />
                <span className={cn(styles.tracked, 'absolute top-3 left-3 rounded-md bg-slate-900/85 px-2.5 py-1 text-[11px] font-bold text-slate-100 backdrop-blur-sm')}>
                  {vi ? item.tagVi : item.tagEn}
                </span>
                {/* Decorative: the card itself is the zoom button (ZoomTrigger), so this is an icon, not a nested button. */}
                <span className={cn('pack-zoom-btn', ZOOM)} aria-hidden="true">
                  <Maximize2 size={15} />
                </span>
              </ZoomTrigger>
              <div className="flex grow flex-col gap-3 p-5">
                {/* The badge may wrap inside its own pill; the number keeps the top right of the row, never a line of its own. */}
                <div className="pack-card-meta flex items-start justify-between gap-3">
                  <span className="pack-card-badge min-w-0 rounded-xl bg-slate-100 px-2.5 py-1 text-xs leading-snug font-semibold text-deep-blue">{vi ? item.badgeVi : item.badgeEn}</span>
                  <span className="pack-card-num shrink-0 pt-1 text-sm leading-none font-bold text-ink-muted tabular-nums">0{idx + 1}</span>
                </div>
                <h3 className={H3}>{vi ? item.titleVi : item.titleEn}</h3>
                <p className={BODY}>{vi ? item.descVi : item.descEn}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function TransportStages({ vi, transportStages }) {
  const checklist = STAGE_CHECKLIST[vi ? 'vi' : 'en'];
  return (
    <section className="pack-stages-section border-y border-slate-200 bg-white py-14 max-[599px]:py-9">
      <div className="content-width flex flex-col gap-8">
        <SectionHeading
          tone="navy"
          icon={Truck}
          eyebrow={vi ? 'VẬN HÀNH LOGISTICS THỰC ĐỊA' : 'ON-SITE FREIGHT EXECUTION'}
          title={vi ? 'Quy trình xếp dỡ và vận chuyển container' : 'Cross-Dock Loading & Container Drayage'}
        >
          {vi
            ? 'Trình tự ba bước thường gặp từ kho đến container: xếp dỡ bằng xe nâng, đóng hàng theo yêu cầu nhiệt độ và niêm phong container.'
            : 'A typical three-stage sequence from warehouse to container: forklift handling, loading planned around temperature, and container sealing.'}
        </SectionHeading>

        <div className="flex flex-col gap-8">
          {transportStages.map((stage, idx) => (
            <div
              key={stage.id}
              // From 1024 px the photograph and the text alternate sides, the photograph keeping the wider column; below it
              // the photograph comes first, the order of the markup.
              className={cn(
                'transport-stage-row grid items-center gap-5 rounded-[20px] border border-slate-200 bg-slate-50 p-4.5 shadow-sm min-[600px]:p-6 min-[1024px]:gap-10 min-[1024px]:p-8',
                idx % 2 === 1 ? 'min-[1024px]:grid-cols-[1fr_1.1fr] min-[1024px]:*:first:order-2' : 'min-[1024px]:grid-cols-[1.1fr_1fr]',
              )}
            >
              <ZoomTrigger image={stage.image} title={vi ? 'Xem ảnh phóng to' : 'Zoom photo'} className="stage-media group relative aspect-[16/10] cursor-zoom-in overflow-hidden rounded-[14px] bg-slate-900 shadow-lg">
                <Image
                  src={stage.image}
                  alt={vi ? stage.titleVi : stage.titleEn}
                  sizes="(max-width: 960px) calc(100vw - 72px), (max-width: 1280px) 44vw, 554px"
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
                />
                {/* Inside the frame, over the photograph: a label with its figure, never below the photograph where the frame would clip it. */}
                <span className="stage-stat-pill absolute right-3 bottom-3 left-3 flex flex-col gap-0.5 rounded-xl bg-slate-900/80 px-4 py-2.5 text-white backdrop-blur-sm min-[600px]:right-auto min-[600px]:max-w-[80%]">
                  <strong className="text-sm font-bold">{vi ? stage.statVi : stage.statEn}</strong>
                  <span className="text-xs leading-snug text-slate-200">{vi ? stage.statLabelVi : stage.statLabelEn}</span>
                </span>
                <span className={cn(ZOOM, 'top-3 bottom-auto')} aria-hidden="true">
                  <Maximize2 size={15} />
                </span>
              </ZoomTrigger>

              <div className="stage-content flex flex-col gap-3">
                <span className="stage-step-tag inline-flex w-fit items-center rounded-full bg-brand/10 px-3 py-1 text-xs font-bold text-brand">{vi ? stage.stageVi : stage.stageEn}</span>
                <h3 className={`${HEADING} text-[clamp(1.25rem,2vw,1.5rem)] leading-snug font-bold`}>{vi ? stage.titleVi : stage.titleEn}</h3>
                <p className={BODY}>{vi ? stage.descVi : stage.descEn}</p>

                {/* One checkmark per point: the icon below (the legacy `li::before` mark is gone). */}
                <ul className="stage-checklist mt-1 flex flex-col gap-2.5">
                  {checklist.map((text) => (
                    <li key={text} className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700">
                      <CheckCircle2 size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-(--farm-green-ink)" />
                      <span>{text}</span>
                    </li>
                  ))}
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
    <section className="pack-assurance-section py-14 max-[599px]:py-9">
      <div className="content-width">
        <div className="pack-assurance-card grid gap-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm min-[600px]:p-8 min-[1024px]:grid-cols-[1.1fr_1fr] min-[1024px]:items-center min-[1024px]:gap-12 min-[1024px]:p-10">
          <div className="flex flex-col items-start gap-4">
            <Badge tone="cyan" icon={ShieldCheck}>
              {vi ? 'BẢO VỆ CHẤT LƯỢNG SẢN PHẨM' : 'PRODUCT PROTECTION'}
            </Badge>
            <h2 className={H2}>{vi ? 'Bảo vệ giá trị sản phẩm từ nông trại đến thị trường toàn cầu' : 'Preserving Product Integrity from Origin Farms to Global Markets'}</h2>
            <p className={cn(BODY, 'max-w-[56ch] text-base')}>
              {vi
                ? 'Tại HMV Global, quy cách đóng gói và logistics là một phần của giao dịch. Đóng gói, đóng hàng và chứng từ được hoạch định để bảo vệ chất lượng và khả năng truy xuất; điều kiện giao hàng, kiểm định và trách nhiệm được thống nhất trong từng hợp đồng.'
                : 'At HMV Global, packaging and logistics are part of the trade itself. Packing, loading and documents are planned to protect product condition and traceability; delivery terms, inspection and responsibilities are agreed in each contract.'}
            </p>
            {/* 24 px below the paragraph (the column's 16 px gap and 8 px), 12 px between the buttons, wrapping or stacked on a phone. */}
            <div className="assurance-actions mt-2 flex w-full flex-wrap gap-3 max-[599px]:flex-col">
              {/* A freight and packaging request is a logistics inquiry: the Contact page's logistics lane, not the agricultural one. */}
              <Button asChild variant="brand" size="lg" className={CTA}>
                <Link to="/contact?service=logistics">
                  {vi ? 'Yêu cầu báo giá và quy cách vận chuyển' : 'Request Freight & Packaging Quotation'}
                  <ArrowRight size={16} />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className={CTA}>
                <Link to="/supply-chain">
                  {vi ? 'Xem toàn bộ chuỗi cung ứng' : 'Explore Complete Supply Chain'}
                  <ArrowUpRight size={16} />
                </Link>
              </Button>
            </div>
          </div>

          <ul className="flex flex-col divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50">
            {FEATURES.map(({ icon: Icon, ...feature }) => (
              <li key={feature.titleEn} className="assurance-feature-box flex items-start gap-4 p-5">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand" aria-hidden="true">
                  <Icon size={22} />
                </span>
                <div className="flex flex-col gap-2">
                  <h3 className={`${HEADING} text-base leading-snug font-bold`}>{vi ? feature.titleVi : feature.titleEn}</h3>
                  <p className="text-sm leading-relaxed text-ink-muted">{vi ? feature.textVi : feature.textEn}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
