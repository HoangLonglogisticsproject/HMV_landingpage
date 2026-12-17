// HMV CMS public API contract (docs/cms-integration.md), shared by the transports and the response mappers.
// A transport is `get(path, params) → Promise<body>` that rejects with `{ status }` (the HTTP status, 0 when the body
// is malformed): the server one of the Next.js app (src/next/cms.ts) and, in unit tests, tests/support/cmsTransport.js. Mappers
// (features/*/api.js) take the transport as an argument, so they never touch fetch, caching or the environment.
// Plain .js with no aliases or import.meta so `node --test` can load it.

export const cmsUrl = (path, params) => `/api/v1/public${path}?${new URLSearchParams(params)}`;

export const cmsError = (status, message) => Object.assign(new Error(message), { status });

export const malformed = () => cmsError(0, 'Malformed CMS response');

// The CMS accepts only these slugs (CMS_HMV backend SLUG_RE, max 200): anything else cannot exist, so it is never fetched.
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const isCmsSlug = slug => typeof slug === 'string' && slug.length <= 200 && SLUG.test(slug);
