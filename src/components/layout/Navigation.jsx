'use client';
import { BrandLogo } from '@/components/common/BrandLogo';
import { useState, useEffect } from 'react';
import { Link, useRoutePath } from '@/lib/navigation';
import { ChevronDown, Menu, X, ArrowUpRight, ClipboardList } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { copy, products } from '@/data/hmv';
import { architecture, corridorPath, linePath } from '@/data/ecosystem/architecture';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { openTradeDesk } from '@/features/trade-desk/open';
import { insightsName } from '@/data/articles/insights';

// The site header, in the order of the business architecture: Home | HMV Ecosystem ▾ (the three business lines, the cargo
// program under Logistics Services, then the integrated supply chain) | Products ▾ | Markets ▾ (the three trade corridors) |
// HMV Insights | About HMV ▾ | language | HMV Trade Desk. Strategic projects are in no menu. Sticky on scroll; a drawer up
// to the tablet width.
const LABELS = {
  en: { ecosystem: 'Ecosystem', products: 'Products', markets: 'Markets', allProducts: 'All products' },
  vi: { ecosystem: 'Hệ sinh thái HMV', products: 'Sản phẩm', markets: 'Thị trường', allProducts: 'Tất cả sản phẩm' },
};

// 'nav-active' when the page is in one of the sections.
const activeIn = (pathname, sections) => (sections.some(s => pathname.startsWith(s)) ? 'nav-active' : '');

/** A top-level entry with a menu: its label links to the section, the chevron opens the menu (hover opens it on desktop). */
function NavDropdown({ id, label, to, sections, links, pathname, drop, setDrop, close }) {
  const open = drop === id;
  return (
    <div className="nav-dropdown" onMouseEnter={() => setDrop(id)} onMouseLeave={() => setDrop(null)}>
      <div className="nav-group">
        <Link className={activeIn(pathname, sections)} to={to} onClick={close}>
          {label}
        </Link>
        <Button variant="ghost" size="icon-xs" aria-label={`${label} submenu`} aria-expanded={open} onClick={() => setDrop(open ? null : id)}>
          <ChevronDown />
        </Button>
      </div>

      {open && (
        <div className="dropdown-panel">
          {links.map(l => (
            <Link key={l.to} to={l.to} onClick={close} className={l.sub ? 'dropdown-sub' : undefined}>
              {l.label}
              <ArrowUpRight size={15} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function Navigation({ lang = 'en' }) {
  const t = copy[lang];
  const label = LABELS[lang];
  const vi = lang === 'vi';
  const [menu, setMenu] = useState(false);
  const [drop, setDrop] = useState(/** @type {string | null} */ (null));
  const pathname = useRoutePath();
  const arch = architecture(lang);

  const close = () => {
    setMenu(false);
    setDrop(null);
  };

  // Close dropdown on Escape key
  useEffect(() => {
    const handleKeyDown = e => {
      if (e.key === 'Escape') setDrop(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const menus = [
    {
      id: 'ecosystem',
      label: label.ecosystem,
      to: '/ecosystem',
      sections: ['/ecosystem', '/trade-solutions', '/supply-chain', '/logistics', '/packaging-logistics'],
      // The three business lines (the cargo program in development under Logistics Services), then the integrated supply
      // chain that connects them: a capability, listed after the lines.
      links: [
        ...arch.lines.flatMap(line => [
          { to: linePath(line.id), label: line.name },
          ...(line.id === arch.commerceCargo.line ? [{ to: linePath(arch.commerceCargo.id), label: arch.commerceCargo.name, sub: true }] : []),
        ]),
        { to: linePath(arch.supplyChain.id), label: arch.supplyChain.name },
      ],
    },
    {
      id: 'products',
      label: label.products,
      to: linePath('agri-trade'),
      sections: ['/products'],
      links: [...products.map(p => ({ to: `/products/${p.id}`, label: p[lang] })), { to: linePath('agri-trade'), label: label.allProducts }],
    },
    {
      id: 'markets',
      label: label.markets,
      to: '/corridors',
      sections: ['/corridors'],
      links: arch.corridors.map(c => ({ to: corridorPath(c.id), label: c.route })),
    },
  ];
  const about = {
    id: 'about',
    label: t.about,
    to: '/about',
    sections: ['/about', '/activities'],
    links: [
      { to: '/about', label: t.storyLabel },
      { to: '/activities', label: t.activities },
    ],
  };
  const dropdown = m => <NavDropdown key={m.id} {...m} pathname={pathname} drop={drop} setDrop={setDrop} close={close} />;

  return (
    <nav className="site-nav" aria-label={vi ? 'Điều hướng chính' : 'Main navigation'}>
      <div className="nav-inner">
        <div className="nav-left">
          <Link to="/" className="wordmark" onClick={close} aria-label="HMV Global home">
            <BrandLogo />
          </Link>
        </div>

        {/* Hidden on desktop */}
        <Button
          className="mobile-toggle"
          variant="ghost"
          size="icon"
          aria-label={menu ? 'Close navigation' : t.menu}
          aria-expanded={menu}
          onClick={() => setMenu(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </Button>

        {/* Centred on desktop, the drawer on tablets and phones */}
        <div className={`nav-links-wrap ${menu ? 'nav-open' : ''}`}>
          <div className="nav-center">
            <Link className={pathname === '/' ? 'nav-active' : ''} aria-current={pathname === '/' ? 'page' : undefined} to="/" onClick={close}>
              {t.home}
            </Link>
            {menus.map(dropdown)}
            <Link className={activeIn(pathname, ['/insights', '/blog'])} to="/insights" onClick={close}>
              {insightsName[lang]}
            </Link>
            {dropdown(about)}
          </div>

          <div className="nav-right">
            <LanguageSwitcher currentLang={lang} onSelect={close} />

            <Button
              variant="brand"
              className="nav-support-btn"
              onClick={() => {
                close();
                openTradeDesk({ source: 'nav' });
              }}
              title={vi ? 'Gửi yêu cầu giao thương có cấu trúc tới HMV' : 'Send HMV a structured trade inquiry'}
              type="button"
            >
              <ClipboardList size={15} />
              <span>HMV Trade Desk</span>
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
}
