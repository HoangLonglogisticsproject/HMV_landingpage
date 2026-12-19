'use client';
import { ChevronDown } from 'lucide-react';
import { Link } from '@/lib/navigation';
import { products } from '@/data/hmv';
import { logisticsHub } from '@/data/logistics/logisticsServices';

const WIND = [
  { en: 'Onshore & Offshore Wind Projects', vi: 'Dự án điện gió trên bờ & ngoài khơi' },
  { en: 'Turbine & Infrastructure Supply Chain', vi: 'Chuỗi vật tư & cấu kiện tuabin' },
  { en: 'Green Transition & Net Zero Goals', vi: 'Chuyển đổi xanh & Tiêu chuẩn CBAM' },
];

// The logistics groups, each a set of links into /logistics (the hub's sections) or the pages the hub points to. The labels
// follow the hub's copy (data/logistics/logisticsServices.js): they name no cargo category, network, fleet, route coverage or timing.
const LOGISTICS = [
  {
    key: 'caps',
    to: '/logistics#capabilities',
    title: { en: 'Customs & port coordination', vi: 'Hải quan & điều phối tại cảng' },
    toggle: 'Toggle Customs and Port Coordination menu',
    links: [
      { to: '/logistics#capabilities', en: 'Customs & documentation', vi: 'Hải quan & chứng từ' },
      { to: '/logistics#capabilities', en: 'Port & inland coordination', vi: 'Điều phối tại cảng & nội địa' },
      { to: '/logistics#capabilities', en: 'Trade cost planning', vi: 'Hoạch định chi phí thương mại' },
    ],
  },
  {
    key: 'cb',
    to: '/logistics#cross-border',
    title: { en: 'Vietnam–Cambodia consolidation', vi: 'Ghép hàng Việt Nam – Campuchia' },
    toggle: 'Toggle Cross Border menu',
    links: [
      { to: '/logistics/vietnam-cambodia-consolidation', en: 'Consolidation service', vi: 'Dịch vụ ghép hàng' },
      { to: '/packaging-logistics', en: 'Packaging & logistics', vi: 'Quy cách đóng gói & vận chuyển' },
    ],
  },
  {
    key: 'intel',
    to: '/logistics#trade-intelligence',
    title: { en: 'Trade & Logistics Intelligence', vi: 'Kiến thức thương mại & logistics' },
    toggle: 'Toggle Trade Intelligence menu',
    links: logisticsHub.intelligence.guides.map(g => ({ to: `/blog/${g.slug}`, ...g.title })), // the guides' titles in both languages
  },
];

/** One group of the menu: its title links to the section, and the toggle shows or hides its links. */
function NavGroup({ to, title, titleStyle, toggleLabel, chevronSize = 14, listStyle, open, onToggle, close, children }) {
  return (
    <div className="log-text-group">
      <div className={`log-text-parent-row ${open ? 'is-active-dropdown' : ''}`}>
        <Link to={to} onClick={close} className="log-parent-title" style={titleStyle}>
          {title}
        </Link>
        <button
          type="button"
          className={`log-parent-toggle ${open ? 'is-open' : ''}`}
          onClick={e => {
            e.preventDefault();
            e.stopPropagation();
            onToggle();
          }}
          aria-label={toggleLabel}
          aria-expanded={open}
        >
          <ChevronDown size={chevronSize} />
        </button>
      </div>

      {open && (
        <div className="log-text-sublist" style={listStyle}>
          {children}
        </div>
      )}
    </div>
  );
}

/**
 * The supply chain mega dropdown: commodities, wind energy, logistics and its groups, and the overview.
 * Which groups are open is the header's state (`groups`), so they reopen as the visitor left them.
 */
export function SupplyChainMenu({ lang, close, groups, toggleGroup }) {
  const vi = lang === 'vi';
  const group = key => ({ open: Boolean(groups[key]), onToggle: () => toggleGroup(key), close });
  return (
    <div className="dropdown-panel logistics-text-dropdown" role="menu">
      <NavGroup
        to="/supply-chain#commodities"
        title={vi ? 'Nông nghiệp & Nông sản xuất khẩu' : 'Farming & Export Commodities'}
        toggleLabel="Toggle Farming Commodities menu"
        {...group('farming')}
      >
        {products.map(p => (
          <Link key={p.id} to={`/products/${p.id}`} onClick={close}>
            {p[lang]}
          </Link>
        ))}
        <Link to="/supply-chain#commodities" onClick={close} style={{ fontWeight: 600, color: 'var(--brand, #00297b)', marginTop: '4px' }}>
          {vi ? 'Tất cả sản phẩm & quy cách' : 'All products & specifications'}
        </Link>
      </NavGroup>

      <NavGroup
        to="/supply-chain#wind-energy"
        title={vi ? 'Dự án & Năng lượng điện gió' : 'Wind Energy & Clean Horizons'}
        toggleLabel="Toggle Wind Energy menu"
        {...group('wind')}
      >
        {WIND.map(l => (
          <Link key={l.en} to="/supply-chain#wind-energy" onClick={close}>
            {l[lang]}
          </Link>
        ))}
      </NavGroup>

      <NavGroup to="/logistics" title="Logistics" toggleLabel="Toggle Logistics menu" listStyle={{ paddingLeft: '12px' }} {...group('logistics')}>
        {LOGISTICS.map(s => (
          <NavGroup key={s.key} to={s.to} title={s.title[lang]} titleStyle={{ fontSize: '13px' }} toggleLabel={s.toggle} chevronSize={13} {...group(s.key)}>
            {s.links.map(l => (
              <Link key={l.en} to={l.to} onClick={close}>
                {l[lang]}
              </Link>
            ))}
          </NavGroup>
        ))}
      </NavGroup>

      <div className="log-text-group">
        <div className="log-text-parent-row">
          <Link to="/supply-chain" onClick={close} className="log-parent-title" style={{ borderTop: '1px solid #f1f5f9', paddingTop: '10px' }}>
            {vi ? 'Tổng quan chuỗi cung ứng HMV' : 'HMV Supply Chain Overview'}
          </Link>
        </div>
      </div>
    </div>
  );
}
