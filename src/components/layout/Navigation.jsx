'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, Menu, X } from 'lucide-react';
import { BrandIcon, BrandName } from '@/components/common/BrandMark';
import { BrandLogo } from '@/components/common/BrandLogo';
import { StatusBadge } from '@/components/common/StatusBadge';
import { BUTTON } from '@/components/common/pageClasses';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { architecture } from '@/data/ecosystem/architecture';
import { brandMedia } from '@/data/ecosystem/brandMedia';
import Image from '@/lib/image';
import { Link, useRoutePath } from '@/lib/navigation';
import { cn } from '@/lib/utils';

// The site header: Home | Our Ecosystems | Our Services ▾ (exactly the four business brands) | About Us | Insights |
// Contact | language | the partnership call to action. Products are under HMV Global AgriTrade, not in the header; the shared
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

/** "Our Services": a button that opens the four brands. The links are in the HTML at all times, hidden while it is closed. */
function ServicesMenu({ label, lang, active, open, setOpen, close }) {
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
        <ChevronDown className={cn('size-4 transition-transform motion-reduce:transition-none', open && 'rotate-180')} aria-hidden="true" />
      </CollapsibleTrigger>
      <CollapsibleContent id="services-menu" forceMount hidden={!open} className="nav-services-panel">
        <ul className="grid gap-1 min-[1240px]:grid-cols-4 min-[1240px]:gap-3">
          {architecture(lang).brands.map(brand => {
            const photo = brandMedia[brand.id];
            return (
              <li key={brand.id} data-brand={brand.id}>
                <Link to={brand.path} onClick={close} className="group flex h-full gap-3.5 rounded-xl p-2.5 transition-colors hover:bg-(--tone-wash) focus-visible:outline-2 focus-visible:outline-brand min-[1240px]:flex-col min-[1240px]:gap-3">
                  {/* Hidden by its wrapper: the legacy `img { display: block }` is unlayered and outranks the utility on the image. */}
                  <span className="hidden min-[1240px]:block">
                    <Image src={photo.src} alt="" width={photo.width} height={photo.height} sizes="260px" loading="lazy" className="aspect-[16/9] w-full rounded-lg object-cover" style={{ objectPosition: photo.position }} />
                  </span>
                  <BrandIcon id={brand.id} className="size-10 min-[1240px]:hidden" />
                  <span className="flex flex-col gap-1">
                    <span className="font-display text-[16px] leading-snug font-bold"><BrandName name={brand.name} short /></span>
                    <span className="text-[13px] leading-relaxed text-ink-muted">{brand.summary}</span>
                    {brand.status && <span className="mt-1"><StatusBadge>{label.proposed}</StatusBadge></span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}

export function Navigation({ lang = 'en' }) {
  const label = LABELS[lang];
  const [menu, setMenu] = useState(false);
  const [services, setServices] = useState(false);
  const header = useRef(/** @type {HTMLElement | null} */ (null));
  const section = sectionOf(useRoutePath());

  const close = useCallback(() => {
    setMenu(false);
    setServices(false);
  }, []);

  // Escape closes what is open, the brands before the drawer around them, and gives its button the focus back. A press
  // outside closes it too: outside the brands in the full row, outside the header in the drawer (the language menu is drawn
  // outside it, but belongs to it). A finger has no hover to leave, and Safari sends no click for a tap on plain text:
  // `pointerdown`. The press still does what it was for, a link below included.
  useEffect(() => {
    if (!menu && !services) return undefined;
    const onKey = event => {
      // Prevented: the language menu was open and took it.
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      const [shut, button] = services ? [setServices, '.nav-toggle'] : [setMenu, '.mobile-toggle'];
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
  }, [menu, services, close]);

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
            <ServicesMenu label={label} lang={lang} active={section === 'services'} open={services} setOpen={setServices} close={close} />
            {entry('about', '/about')}
            {entry('insights', '/insights')}
            {entry('contact', '/contact')}
          </div>

          <div className="nav-right">
            <LanguageSwitcher currentLang={lang} onSelect={close} />
            <Link to="/contact" onClick={close} className={cn(BUTTON, 'nav-cta min-h-11 px-5 text-sm whitespace-nowrap')}>
              {label.cta}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}
