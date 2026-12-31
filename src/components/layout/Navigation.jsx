'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, Menu, X } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { BrandIcon } from '@/components/common/BrandMark';
import { BUTTON } from '@/components/common/pageClasses';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { PARENT, architecture, importMenu } from '@/data/ecosystem/architecture';
import { Link, useRoutePath } from '@/lib/navigation';
import { cn } from '@/lib/utils';

// The site header: Home | Our Ecosystems | Our Services ▾ (exactly the four business brands) | About Us | Insights |
// Contact | language | the partnership call to action. HMV AgriTrade opens a list of its own pages there (its catalogue,
// and its imports once their page is open: `imports`), so no page of the brand carries a second menu. The menus look like shadcn's Navigation Menu (40-header-navigation.css). The shared
// supply-chain capability, the corridors and the packaging page belong to Our Ecosystems. Sticky on scroll; a drawer up to
// the tablet width. The HMV Trade Desk has its own launcher (TradeDeskLauncher).
const LABELS = {
  en: { nav: 'Main navigation', logo: 'HMV Global home', open: 'Open navigation', shut: 'Close navigation', home: 'Home', ecosystem: 'Our Ecosystems', services: 'Our Services', about: 'About Us', insights: 'Insights', contact: 'Contact', cta: 'Partner with us', proposed: 'In development' },
  vi: { nav: 'Điều hướng chính', logo: 'Trang chủ HMV Global', open: 'Mở menu', shut: 'Đóng menu', home: 'Trang chủ', ecosystem: 'Hệ sinh thái', services: 'Dịch vụ', about: 'Về HMV', insights: 'Góc nhìn', contact: 'Liên hệ', cta: 'Hợp tác với HMV', proposed: 'Đang phát triển' },
};

// The header entry a page belongs to, by its English key path; the first match wins (/ecosystem/<brand> is a service).
const SECTIONS = [
  ['services', ['/ecosystem/', '/products', '/logistics', '/trade-solutions']],
  ['ecosystem', ['/ecosystem', '/corridors', '/supply-chain', '/packaging-logistics']],
  ['about', ['/about', '/activities']],
  ['insights', ['/insights', '/blog']],
  ['contact', ['/contact']],
];
const sectionOf = path => (path === '/' ? 'home' : SECTIONS.find(([, starts]) => starts.some(start => path.startsWith(start)))?.[0]);

// The full row (40-header-navigation.css): only there does the menu follow the mouse. In the drawer it opens on a tap.
const isFullRow = () => window.matchMedia('(min-width: 1240px)').matches;
const CLOSE_DELAY = 180;

/** One page of a brand, in the brand's own list. */
function MenuPage({ to, name, close }) {
  const current = useRoutePath() === to;
  return (
    <li>
      <Link to={to} className="nav-item nav-item-name" aria-current={current ? 'page' : undefined} onClick={close}>{name}</Link>
    </li>
  );
}

/** A brand with pages of its own to choose from: a button that opens them, beside the brands in the full row, below its name in the drawer. */
function BrandPages({ brand, name, imports, open, setOpen, close }) {
  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger className="nav-item nav-brand nav-brand-toggle" aria-controls="brand-menu">
        <BrandIcon id={brand.id} className="size-10" />
        <span className="flex-1">
          <span className="nav-item-name">{name}</span>
          <span className="nav-item-text">{brand.positioning}</span>
        </span>
        <ChevronRight className={cn('size-4 shrink-0 text-ink-muted', open && 'max-[1239px]:rotate-90')} aria-hidden="true" />
      </CollapsibleTrigger>
      <CollapsibleContent id="brand-menu" forceMount hidden={!open} className="nav-brand-panel">
        <ul>
          {[...brand.menu, ...imports].map(({ title, pages, path, name: label }) => (pages ? (
            <li key={title} className="nav-group">
              <p className="nav-group-title">{title}</p>
              <ul>{pages.map(page => <MenuPage key={page.path} to={page.path} name={page.name} close={close} />)}</ul>
            </li>
          ) : <MenuPage key={path} to={path} name={label} close={close} />))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}

/** "Our Services": a button that opens the four brands. The links are in the HTML at all times, hidden while it is closed. */
function ServicesMenu({ label, lang, imports, active, open, setOpen, brandOpen, setBrandOpen, close }) {
  const timer = useRef(/** @type {ReturnType<typeof setTimeout> | undefined} */ (undefined));
  const hovered = useRef(false);
  const byMouse = event => event.pointerType === 'mouse' && isFullRow();

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <Collapsible
      className="nav-services"
      open={open}
      onOpenChange={setOpen}
      onPointerEnter={event => {
        clearTimeout(timer.current);
        hovered.current = byMouse(event);
        if (hovered.current) setOpen(true);
      }}
      onPointerLeave={event => {
        if (byMouse(event)) timer.current = setTimeout(() => setOpen(false), CLOSE_DELAY);
      }}
      onBlur={event => {
        if (isFullRow() && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <CollapsibleTrigger
        className={cn('nav-toggle', active && 'nav-active')}
        aria-controls="services-menu"
        // A mouse has opened it on the way here: its click keeps it open. A tap or a key (detail 0) turns it on and off.
        // How the pointer came decides, not the click: Safari calls the click of a tap a mouse's.
        onClick={event => {
          if (open && hovered.current && event.detail > 0) event.preventDefault();
        }}
      >
        {label.services}
        <ChevronDown className={cn('size-3.5 transition-transform motion-reduce:transition-none', open && 'rotate-180')} aria-hidden="true" />
      </CollapsibleTrigger>
      <CollapsibleContent id="services-menu" forceMount hidden={!open} className="nav-services-panel">
        <ul>
          {architecture(lang).brands.map(brand => {
            // Beside the parent's logo, the brand's own name is enough.
            const name = brand.name.slice(PARENT.length + 1);
            return (
              <li key={brand.id} data-brand={brand.id}>
                {brand.menu ? <BrandPages brand={brand} name={name} imports={importMenu(lang, imports)} open={brandOpen} setOpen={setBrandOpen} close={close} /> : (
                  <Link to={brand.path} onClick={close} className="nav-item nav-brand">
                    <BrandIcon id={brand.id} className="size-10" />
                    <span className="flex-1">
                      <span className="nav-item-name">
                        {name}
                        {brand.status && <span data-status={brand.status} className="nav-item-status">{label.proposed}</span>}
                      </span>
                      <span className="nav-item-text">{brand.positioning}</span>
                    </span>
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}

/** @param {{ lang?: 'en' | 'vi', imports?: string[] }} props `imports`: the markets whose import page may be shown (src/next/openImports.ts) */
export function Navigation({ lang = 'en', imports = [] }) {
  const label = LABELS[lang];
  const [menu, setMenu] = useState(false);
  const [services, setServicesOpen] = useState(false);
  const [brand, setBrand] = useState(false);
  const header = useRef(/** @type {HTMLElement | null} */ (null));
  const section = sectionOf(useRoutePath());

  // The brand's list belongs to the services': it is closed with them, and closed when they open again.
  const setServices = useCallback(open => {
    setServicesOpen(open);
    if (!open) setBrand(false);
  }, []);
  const close = useCallback(() => {
    setMenu(false);
    setServices(false);
  }, [setServices]);

  // Escape closes what is open, the innermost first (a brand's pages, the brands, the drawer), and gives its button the focus back. A press
  // outside closes it too: outside the brands in the full row, outside the header in the drawer (the language menu is drawn
  // outside it, but belongs to it). A finger has no hover to leave, and Safari sends no click for a tap on plain text:
  // `pointerdown`. The press still does what it was for, a link below included.
  useEffect(() => {
    if (!menu && !services) return undefined;
    const onKey = event => {
      // Prevented: the language menu was open and took it.
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      const [shut, button] = [[brand, setBrand, '.nav-brand-toggle'], [services, setServices, '.nav-toggle'], [menu, setMenu, '.mobile-toggle']].find(([open]) => open).slice(1);
      shut(false);
      header.current?.querySelector(button)?.focus();
    };
    const onPress = event => {
      if (!event.target.closest(isFullRow() ? '.nav-services' : '.site-nav, .hmv-lang-menu-content')) close();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPress);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPress);
    };
  }, [menu, services, brand, setServices, close]);

  const entry = (id, to) => (
    <Link className={section === id ? 'nav-active' : ''} aria-current={section === id ? 'true' : undefined} to={to} onClick={close}>
      {label[id]}
    </Link>
  );

  return (
    <nav ref={header} className="site-nav" aria-label={label.nav}>
      <div className="nav-inner">
        <div className="nav-left">
          <Link to="/" className="wordmark" onClick={close} aria-label={label.logo}>
            <BrandLogo />
          </Link>
        </div>

        {/* Hidden on desktop. 44 px for a finger around the 36 px that show. */}
        <Button className="mobile-toggle relative after:absolute after:-inset-1" variant="ghost" size="icon" aria-label={menu ? label.shut : label.open} aria-expanded={menu} onClick={() => setMenu(!menu)}>
          {menu ? <X /> : <Menu />}
        </Button>

        {/* Centred on desktop, the drawer on tablets and phones */}
        <div className={`nav-links-wrap ${menu ? 'nav-open' : ''}`}>
          <div className="nav-center">
            {entry('home', '/')}
            {entry('ecosystem', '/ecosystem')}
            <ServicesMenu label={label} lang={lang} imports={imports} active={section === 'services'} open={services} setOpen={setServices} brandOpen={brand} setBrandOpen={setBrand} close={close} />
            {entry('about', '/about')}
            {entry('insights', '/insights')}
            {entry('contact', '/contact')}
          </div>

          <div className="nav-right">
            <LanguageSwitcher currentLang={lang} onSelect={close} />
            <Link to="/contact" onClick={close} className={cn(BUTTON, 'nav-cta min-h-11 px-5 text-sm whitespace-nowrap')}>
              {label.cta}
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}
