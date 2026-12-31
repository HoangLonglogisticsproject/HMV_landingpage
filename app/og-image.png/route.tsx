import { readFile } from 'node:fs/promises';
import { ImageResponse } from 'next/og';
import { WORLD_LAND } from '@/components/common/worldLand';
import { architecture } from '@/data/ecosystem/architecture';

// The picture a shared link shows (src/next/seo.ts OG_IMAGE), drawn once at build time from the official logo, the site's
// trade map and the names of the four brands, so it cannot fall behind the brand architecture. The renderer reads no WebP
// (the site's logo file), so the logo is cut from the approved share image it replaces, down to the
// name: the line under it is itself cut in that file (docs/architecture/IMAGE_ASSET_DEBT.md); its built-in font has one weight.
export const dynamic = 'force-static';

const SIZE = { width: 1200, height: 630 };
const NAVY = '#00297b';
const BLUE = '#0b57c2';
// The brands' text shades (styles/index.css --tone-ink).
const TONE: Record<string, string> = { 'agri-trade': '#257a1b', 'border-trade': '#b45309', sourcing: BLUE, 'commerce-network': '#6b32b8' };
const HUB = '374 222';
const ROUTES = [`M${HUB}Q250 60 108 112`, `M${HUB}Q300 130 214 178`, `M${HUB}Q392 168 440 146`, `M${HUB}Q470 238 512 330`];

export async function GET() {
  const logo = `data:image/jpeg;base64,${(await readFile('public/og-image.jpg')).toString('base64')}`;
  return new ImageResponse(
    (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '100%', height: '100%', padding: '44px 72px 56px', color: NAVY, backgroundImage: 'linear-gradient(180deg, #ffffff 42%, #dcecfc 100%)' }}>
        <svg viewBox="0 0 1000 398" width="1080" height="430" fill="none" aria-hidden="true" style={{ position: 'absolute', left: 605, top: 62 }}>
          <path d={WORLD_LAND} fill="#cfe4f8" />
          {ROUTES.map(d => <path key={d} d={d} stroke="#1a7ff0" strokeWidth="2.2" strokeLinecap="round" opacity="0.75" />)}
          <circle cx="374" cy="222" r="17" fill="#1a7ff0" opacity="0.18" />
          <circle cx="374" cy="222" r="7.5" fill="#1a7ff0" stroke="#ffffff" strokeWidth="2.5" />
        </svg>
        <div style={{ display: 'flex', width: 252, height: 156, overflow: 'hidden' }}>
          <img src={logo} alt="" {...SIZE} style={{ marginLeft: -72, marginTop: -70 }} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: 66, lineHeight: 1.14, letterSpacing: -1.6 }}>
          <span>An international</span>
          <span>B2B trade ecosystem</span>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          {architecture('en').brands.map(({ id, name }: { id: string; name: string }) => (
            <span key={id} style={{ padding: '10px 16px', borderRadius: 999, backgroundColor: '#ffffff', border: `2px solid ${TONE[id]}`, color: TONE[id], fontSize: 19 }}>{name}</span>
          ))}
        </div>
      </div>
    ),
    SIZE,
  );
}
