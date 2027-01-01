// The build the local end-to-end and visual runs test (`npm run test:e2e`, `npm run test:visual`): `next build` with the
// commercial public channels cleared. NEXT_PUBLIC_* values are inlined into the bundle at build time, and the specs expect a
// site without them (no email draft, no WhatsApp or Zalo follow-up). A variable that is set, even empty, in the process
// environment wins over every .env file Next.js loads (.env.local included), so clearing them here, not in the shell and not
// after the build, makes the bundle the same on every machine. The normal `npm run build` is unchanged.
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

export const CHANNEL_VARIABLES = ['NEXT_PUBLIC_HMV_SALES_EMAIL', 'NEXT_PUBLIC_HMV_WHATSAPP', 'NEXT_PUBLIC_HMV_ZALO_URL', 'NEXT_PUBLIC_HMV_GA_MEASUREMENT_ID', 'NEXT_PUBLIC_HMV_META_PIXEL_ID'];

/** `env` with the commercial channel variables set to the empty string. */
export const e2eEnv = env => ({ ...env, ...Object.fromEntries(CHANNEL_VARIABLES.map(name => [name, ''])) });

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  // Next's own entry, run with this Node: no shell, no `.cmd` shim, the same on Windows and Linux.
  const next = createRequire(import.meta.url).resolve('next/dist/bin/next');
  const { status } = spawnSync(process.execPath, [next, 'build'], { env: e2eEnv(process.env), stdio: 'inherit' });
  process.exit(status ?? 1);
}
