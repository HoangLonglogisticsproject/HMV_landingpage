// Test transport for the CMS mappers (src/features/articles/api.js, src/features/pages/api.js): the contract of src/lib/cms.js, a
// `get(path, params)` that resolves the JSON body or throws `cmsError(status)`, over the global `fetch` the test mocks. The
// production transport is server-only (src/next/cms.ts: origin, caching, timeout) and is exercised by tests/next-cms.
import { cmsError, cmsUrl } from '../lib/cms.js';

export const testCms = () => async (path, params) => {
  const res = await fetch(cmsUrl(path, params), { headers: { Accept: 'application/json' } });
  if (!res.ok) throw cmsError(res.status, `CMS ${res.status} for ${path}`);
  return res.json();
};
