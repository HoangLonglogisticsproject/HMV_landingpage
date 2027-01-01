'use client';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Boxes, ChevronDown, Leaf, Menu, PackageSearch, Ship, X } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { BUTTON } from '@/components/common/pageClasses';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuPortal, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { PARENT, architecture, importMenu, parcelMenu } from '@/data/ecosystem/architecture';
import { Link, useRoutePath } from '@/lib/navigation';
import { cn } from '@/lib/utils';

// The site header: Home | Our Ecosystems | Our Services ▾ (exactly the four business brands) | About Us | Insights | Contact |
// language | the partnership call to action. HMV Global AgriTrade opens a list of its own pages there (its catalogue, and
// its imports once their page is open: `imports`), so no page of the brand carries a second menu; HMV Global Logistics does once the page of
// personal parcels is open (`parcels`). The brands are one short list, chosen by the owner on 2026-12-31: shadcn's
// Dropdown Menu in the full row, Collapsible in the drawer (40-header-navigation.css). The shared supply-chain capability, the
// corridors and the packaging page belong to Our Ecosystems. Sticky on scroll; a drawer up to the tablet width. The HMV Trade
// Desk has its own launcher (TradeDeskLauncher).
const LABELS = {
  en: { nav: 'Main navigation', logo: 'HMV Global home', open: 'Open navigation', shut: 'Close navigation', home: 'Home', ecosystem: 'Our Ecosystems', services: 'Our Services', about: 'About Us', insights: 'Insights', contact: 'Contact', cta: 'Partner with us', proposed: 'In development' },
  vi: { nav: 'Điều hướng chính', logo: 'Trang chủ HMV Global', open: 'Mở menu', shut: 'Đóng menu', home: 'Trang chủ', ecosystem: 'Hệ sinh thái', services: 'Dịch vụ', about: 'Về HMV', insights: 'Góc nhìn', contact: 'Liên hệ', cta: 'Hợp tác với HMV', proposed: 'Đang phát triển' },
};

// The header entry a page belongs to, by its English key path; the first match wins (/ecosystem/<brand> is a service).
const SECTIONS = [
  ['services', ['/ecosystem/', '/products', '/logistics', '/trade-solutions', '/international-parcels']],
  ['ecosystem', ['/ecosystem', '/corridors', '/supply-chain', '/packaging-logistics']],
  ['about', ['/about', '/activities']],
  ['insights', ['/insights', '/blog']],
  ['contact', ['/contact']],
];
const sectionOf = path => (path === '/' ? 'home' : SECTIONS.find(([, starts]) => starts.some(start => path.startsWith(start)))?.[0]);

// The full row (40-header-navigation.css). The server renders the drawer's menu, whose links are in the HTML at all times.
const FULL_ROW = '(min-width: 1240px)';
const watchFullRow = notify => {
  const query = window.matchMedia(FULL_ROW);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};
const useFullRow = () => useSyncExternalStore(watchFullRow, () => window.matchMedia(FULL_ROW).matches, () => false);
// The menu follows the mouse, but not one that only crosses the header, and gives it time to reach the list.
const OPEN_DELAY = 145;
const CLOSE_DELAY = 240;

// As in common/BrandMark.jsx, but a ship for the freight brand: on its pages the stamp stands for its customs work.
const ICONS = { 'agri-trade': Leaf, 'border-trade': Ship, sourcing: PackageSearch, 'commerce-network': Boxes };

/** A brand in the menu: its icon in its tone and, beside the parent's logo, its own name alone. */
function BrandLabel({ brand, label }) {
  const Icon = ICONS[brand.id];
  return (
    <>
      <Icon data-brand={brand.id} className="nav-item-icon" aria-hidden="true" />
      <span>
        {brand.name.slice(PARENT.length + 1)}
        {brand.status && <span data-status={brand.status} className="nav-item-status">{label.proposed}</span>}
      </span>
    </>
  );
}

function MenuLink({ to, className, ...props }) {
  const current = useRoutePath() === to.split('?')[0];
  return <Link to={to} aria-current={current ? 'page' : undefined} className={cn('nav-item', className)} {...props} />;
}

/** A brand whose pages open beside it, in the full row. `item`: one of them. */
function BrandPages({ brand, label, open, onOpen, item }) {
  const trigger = useRef(/** @type {HTMLDivElement | null} */ (null));
  return (
    <DropdownMenuSub open={open} onOpenChange={onOpen}>
      <DropdownMenuSubTrigger ref={trigger} className="nav-item">
        <BrandLabel brand={brand} label={label} />
      </DropdownMenuSubTrigger>
      <DropdownMenuPortal>
        <DropdownMenuSubContent
          sideOffset={7}
          alignOffset={-5}
          collisionPadding={12}
          loop
          className="nav-menu nav-menu-pages"
          // Escape closes the innermost list only.
          onEscapeKeyDown={event => {
            event.preventDefault();
            onOpen(false);
            trigger.current?.focus({ preventScroll: true });
          }}
        >
          {brand.menu.map(entry => (entry.pages ? (
            <DropdownMenuGroup key={entry.title} aria-label={entry.title} className="nav-group">
              <DropdownMenuLabel className="nav-group-title">{entry.title}</DropdownMenuLabel>
              {entry.pages.map(item)}
            </DropdownMenuGroup>
          ) : item(entry)))}
        </DropdownMenuSubContent>
      </DropdownMenuPortal>
    </DropdownMenuSub>
  );
}

/** One brand's pages are open at a time: `setPages` holds its id, or false. */
const turnPages = (setPages, id) => open => setPages(held => (open ? id : held !== id && held));

/** "Our Services" in the full row. A brand's pages open beside the brands; only choosing a page leads anywhere. */
function ServicesDropdown({ label, brands, active }) {
  const [open, setOpen] = useState(false);
  const [pages, setPages] = useState(/** @type {string | false} */ (false));
  const timer = useRef(/** @type {ReturnType<typeof setTimeout> | undefined} */ (undefined));
  // Opened by the mouse passing over: the element that had the focus, which gets it back when the mouse leaves.
  const hovered = useRef(/** @type {Element | null} */ (null));
  // Closed by a press elsewhere, which keeps the focus it took.
  const pressed = useRef(false);
  const toggle = useRef(/** @type {HTMLButtonElement | null} */ (null));

  const change = useCallback(next => {
    clearTimeout(timer.current);
    setOpen(next);
    if (!next) setPages(false);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  // A finger's press outside: Radix waits for its click, which Safari does not send for a tap on plain text.
  useEffect(() => {
    if (!open) return undefined;
    const onPress = event => {
      if (event.target.closest('.nav-services, .nav-menu')) return;
      pressed.current = true;
      change(false);
    };
    window.addEventListener('pointerdown', onPress);
    return () => window.removeEventListener('pointerdown', onPress);
  }, [open, change]);

  const item = page => (
    <DropdownMenuItem key={page.path} asChild>
      <MenuLink to={page.path}>{page.name}</MenuLink>
    </DropdownMenuItem>
  );

  return (
    // The lists are drawn outside this element but are its children in React: the mouse over them has not left it.
    <div
      className="nav-services"
      onPointerEnter={event => {
        if (event.pointerType !== 'mouse') return;
        clearTimeout(timer.current);
        if (!open) timer.current = setTimeout(() => {
          hovered.current = document.activeElement;
          change(true);
        }, OPEN_DELAY);
      }}
      onPointerLeave={event => {
        if (event.pointerType !== 'mouse') return;
        clearTimeout(timer.current);
        if (hovered.current) timer.current = setTimeout(() => change(false), CLOSE_DELAY);
      }}
    >
      <DropdownMenu
        modal={false}
        open={open}
        onOpenChange={next => {
          hovered.current = null;
          change(next);
        }}
      >
        <DropdownMenuTrigger
          ref={toggle}
          className={cn('nav-toggle', active && 'nav-active')}
          // The mouse has opened it on the way here: the first press keeps it open, the next one closes it.
          onPointerDown={event => {
            clearTimeout(timer.current);
            if (!open || !hovered.current || event.pointerType !== 'mouse') return;
            hovered.current = null;
            event.preventDefault();
          }}
        >
          {label.services}
          <ChevronDown className="nav-chevron size-3.5" aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          alignOffset={-14}
          sideOffset={7}
          collisionPadding={12}
          loop
          className="nav-menu"
          // The button above answers for itself.
          onInteractOutside={event => {
            if (toggle.current?.contains(/** @type {Node} */ (event.target))) event.preventDefault();
          }}
          onCloseAutoFocus={event => {
            if (!hovered.current && !pressed.current) return;
            event.preventDefault();
            if (!pressed.current) /** @type {HTMLElement} */ (hovered.current).focus({ preventScroll: true });
            pressed.current = false;
            hovered.current = null;
          }}
        >
          {brands.map(brand => (brand.menu ? (
            <BrandPages key={brand.id} brand={brand} label={label} open={pages === brand.id} onOpen={turnPages(setPages, brand.id)} item={item} />
          ) : (
            <DropdownMenuItem key={brand.id} asChild>
              <MenuLink to={brand.path}><BrandLabel brand={brand} label={label} /></MenuLink>
            </DropdownMenuItem>
          )))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

/** "Our Services" in the drawer: each list opens below its entry. */
function ServicesDrawer({ label, brands, active, open, setOpen, pages, setPages, close }) {
  const item = page => (
    <li key={page.path}>
      <MenuLink to={page.path} onClick={close}>{page.name}</MenuLink>
    </li>
  );
  return (
    <Collapsible className="nav-services" open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger className={cn('nav-toggle', active && 'nav-active')} aria-controls="services-menu">
        {label.services}
        <ChevronDown className="nav-chevron size-4" aria-hidden="true" />
      </CollapsibleTrigger>
      <CollapsibleContent id="services-menu" forceMount hidden={!open} className="nav-drawer-list">
        <ul>
          {brands.map(brand => (brand.menu ? (
            <li key={brand.id}>
              <Collapsible open={pages === brand.id} onOpenChange={turnPages(setPages, brand.id)}>
                <CollapsibleTrigger className="nav-item nav-brand-toggle" aria-controls={`${brand.id}-menu`}>
                  <BrandLabel brand={brand} label={label} />
                  <ChevronDown className="nav-chevron ml-auto size-4" aria-hidden="true" />
                </CollapsibleTrigger>
                <CollapsibleContent id={`${brand.id}-menu`} forceMount hidden={pages !== brand.id} className="nav-drawer-pages">
                  <ul>
                    {brand.menu.map(entry => (entry.pages ? (
                      <li key={entry.title} className="nav-group">
                        <p className="nav-group-title">{entry.title}</p>
                        <ul>{entry.pages.map(item)}</ul>
                      </li>
                    ) : item(entry)))}
                  </ul>
                </CollapsibleContent>
              </Collapsible>
            </li>
          ) : (
            <li key={brand.id}>
              <MenuLink to={brand.path} onClick={close}><BrandLabel brand={brand} label={label} /></MenuLink>
            </li>
          )))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}

/** @param {{ lang?: 'en' | 'vi', imports?: string[], parcels?: boolean }} props `imports`: the markets whose import page may be shown; `parcels`: the page of personal parcels may (src/next/openImports.ts openMenu) */
export function Navigation({ lang = 'en', imports = [], parcels = false }) {
  const label = LABELS[lang];
  const [menu, setMenu] = useState(false);
  const [services, setServicesOpen] = useState(false);
  const [pages, setPages] = useState(/** @type {string | false} */ (false));
  const header = useRef(/** @type {HTMLElement | null} */ (null));
  const section = sectionOf(useRoutePath());
  const fullRow = useFullRow();
  const brands = architecture(lang).brands.map(brand => {
    if (brand.menu) return { ...brand, menu: [...brand.menu, ...importMenu(lang, imports)] };
    return parcels && brand.id === 'border-trade' ? { ...brand, menu: parcelMenu(lang) } : brand;
  });

  // The brand's list belongs to the services': it is closed with them, and closed when they open again.
  const setServices = useCallback(open => {
    setServicesOpen(open);
    if (!open) setPages(false);
  }, []);
  const close = useCallback(() => {
    setMenu(false);
    setServices(false);
  }, [setServices]);

  // The drawer: Escape closes what is open, the innermost first (a brand's pages, the brands, the drawer), and gives its button the
  // focus back. A press outside the header closes it too (the language menu is drawn outside it, but belongs to it). A finger has no
  // hover to leave, and Safari sends no click for a tap on plain text: `pointerdown`. The press still does what it was for.
  useEffect(() => {
    if (!menu) return undefined;
    const onKey = event => {
      // Prevented: the language menu was open and took it.
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      const [shut, button] = [[pages, setPages, '.nav-brand-toggle[aria-expanded=true]'], [services, setServices, '.nav-toggle'], [menu, setMenu, '.mobile-toggle']].find(([open]) => open).slice(1);
      shut(false);
      header.current?.querySelector(button)?.focus();
    };
    const onPress = event => {
      if (!event.target.closest('.site-nav, .hmv-lang-menu-content')) close();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPress);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPress);
    };
  }, [menu, services, pages, setServices, close]);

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
            {fullRow
              ? <ServicesDropdown label={label} brands={brands} active={section === 'services'} />
              : <ServicesDrawer label={label} brands={brands} active={section === 'services'} open={services} setOpen={setServices} pages={pages} setPages={setPages} close={close} />}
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
