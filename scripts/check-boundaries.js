// Dependency direction between the two layers of the Next.js application (docs/architecture/NEXTJS_TARGET_ARCHITECTURE.md §2):
//   shared → shared · next → shared and next. Nothing else: shared code (views, components, data, features, i18n, lib) knows no
//   framework adapter, no server-only module and no secret.
// The `next` layer is the App Router (app/), the Next.js adapters and server code (src/next/: metadata, the CMS server
// transport, the inquiry API and its delivery adapters), proxy.ts and next.config.ts. A client component is shared code, so
// it cannot import what holds a credential: the origin of the CMS and the delivery endpoints are read in the next layer only.
// Shared code reaches navigation, images and the inquiry endpoint through the ports `@/lib/navigation`, `@/lib/image` and
// `@/lib/inquiry` (tsconfig.json `paths`), the one place a framework dependency of the UI is named.
// The legacy Vite frontend is retired: its APIs (React Router, react-helmet-async, `import.meta.env`) are refused everywhere.
// Inside shared code, views → features → components → lib, with data and i18n usable from anywhere (Dependency rules in
// docs/architecture.md): a view never imports another route's view, no other shared module imports one (all of src/ but
// views/ and next/), components/layout alone may compose features, and components/ui and lib name no data.
// Unit tests, their fixtures and doubles live in tests/ (tests/unit mirrors src/), the one place Vitest collects them: one left
// in src/ or scripts/ would never run.
// No import cycle between source files, of any length (a type-only import is erased, so it is no edge). Between the folders
// of src/data/ only the dependencies of scripts/data-domain-policy.json, across folders through `@/data/…` except the exact
// relative imports listed there for modules plain Node loads (Domains in docs/architecture.md).
// Imports are read from the TypeScript AST: static imports, re-exports, `import('…')`, and the type imports of TypeScript and
// JSDoc (`import('…')` types, `@import`). The leading string of a computed `import(…)` is held to the layer rules, as a module
// or, naming none, as the start of a folder path; it is no edge. The ports' targets, like every exact alias, are read from tsconfig.json `paths`; which names are ports is fixed here.
// Run by `npm run lint`; tested by tests/scripts/check-boundaries.test.js.
import { readFileSync, readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const NEXT_LAYER = [/^app\//, /^src\/next\//, /^proxy\.ts$/, /^next\.config\.ts$/];
const NEXT_PACKAGE = /^(next|server-only)(\/|$)/;
const LEGACY_PACKAGE = /^(react-router|react-router-dom|react-helmet-async|vite|@vitejs\/.+|@tailwindcss\/vite)(\/|$)/;
const EXTENSIONS = ['', '.js', '.jsx', '.ts', '.tsx', '/index.js', '/index.jsx', '/index.ts', '/index.tsx'];
const MISPLACED_TEST = /^(src|scripts)\/(.+\.test\.[jt]sx?|(.+\/)?fixtures\/.+)$/;
const POLICY = JSON.parse(readFileSync(new URL('./data-domain-policy.json', import.meta.url), 'utf8'));

// The only names shared code may import from the next layer. A new exact alias in tsconfig.json is resolved, never exempted.
const PORTS = new Set(['@/lib/navigation', '@/lib/image', '@/lib/inquiry']);

/** The exact (non-wildcard) entries of tsconfig.json `compilerOptions.paths`, name → repository path. */
export function aliasesFrom(tsconfigText) {
  const { config, error } = ts.parseConfigFileTextToJson('tsconfig.json', tsconfigText);
  if (error) throw new Error(`tsconfig.json: ${ts.flattenDiagnosticMessageText(error.messageText, '\n')}`);
  return new Map(Object.entries(config.compilerOptions?.paths ?? {})
    .filter(([name]) => !name.includes('*'))
    .map(([name, [target]]) => [name, path.posix.normalize(target)]));
}
const ALIASES = aliasesFrom(readFileSync(new URL('../tsconfig.json', import.meta.url), 'utf8'));

// The direction inside shared code below views: [importer, imported, rule]. Views themselves: directionViolations.
const SHARED_DIRECTION = [
  [/^src\/(components\/(?!layout\/)|lib\/)/, /^src\/features\//, 'only components/layout composes a feature'],
  [/^src\/lib\//, /^src\/components\//, 'lib is the bottom layer'],
  [/^src\/(components\/ui|lib)\//, /^src\/data\//, 'components/ui and lib are business-agnostic'],
];

const layerOf = file => (NEXT_LAYER.some(re => re.test(file)) ? 'next' : 'shared');
// The route of a view: `views/<route>/…`, a product's own folder `views/products/<product>/…`; null for a module of views/
// itself (meta.js).
const routeOf = file => /^src\/views\/(products\/[^/]+(?=\/)|[^/]+(?=\/))/.exec(file)?.[1] ?? null;
const isLocal = specifier => /^(\.|@\/)/.test(specifier);
// `src/data/x.js` → 'root', `src/data/<folder>/…` → the folder; null outside src/data/.
const domainOf = file => (file.startsWith('src/data/') ? (file.split('/').length === 3 ? 'root' : file.split('/')[2]) : null);

// `import type { A }`, `import { type A }`, `export type { A }`, `export { type A }`: erased, no runtime dependency.
// A mixed list, a default or namespace import, `export *` and a side-effect import load the module.
function isTypeOnly(node) {
  const clause = ts.isImportDeclaration(node) ? node.importClause : node;
  if (!clause) return false;
  if (clause.isTypeOnly) return true;
  const named = ts.isImportDeclaration(node) ? (!clause.name && clause.namedBindings) : node.exportClause;
  return Boolean(named && (ts.isNamedImports(named) || ts.isNamedExports(named)) && named.elements.length && named.elements.every(e => e.isTypeOnly));
}

// The string a computed `import(…)` argument starts with (`'next/' + name`, `` `@/next/${name}` ``), each branch of a
// condition; a later piece (`base + '/next'`) is not a specifier and is not read.
function leadingStrings(node) {
  if (ts.isStringLiteralLike(node)) return [node.text];
  if (ts.isTemplateExpression(node)) return [node.head.text];
  if (ts.isParenthesizedExpression(node)) return leadingStrings(node.expression);
  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) return leadingStrings(node.left);
  if (ts.isConditionalExpression(node)) return [...leadingStrings(node.whenTrue), ...leadingStrings(node.whenFalse)];
  return [];
}

/**
 * The module specifiers `code` imports: { specifier, typeOnly, computed }. A computed one is the leading string of a
 * non-literal `import(…)` argument: the layer rules see it (as the former regex did), the import graph does not (its
 * target is unknown).
 */
function importsOf(file, code) {
  const found = [];
  const visit = node => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      found.push({ specifier: node.moduleSpecifier.text, typeOnly: isTypeOnly(node) });
    } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword && node.arguments[0]) {
      const [argument] = node.arguments;
      if (ts.isStringLiteralLike(argument)) found.push({ specifier: argument.text, typeOnly: false });
      else for (const piece of leadingStrings(argument)) if (piece) found.push({ specifier: piece, typeOnly: false, computed: true });
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) && ts.isStringLiteral(node.argument.literal)) {
      found.push({ specifier: node.argument.literal.text, typeOnly: true }); // `import('…')` in a type, a JSDoc one included
    } else if (ts.isJSDocImportTag(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      found.push({ specifier: node.moduleSpecifier.text, typeOnly: true }); // `/** @import { A } from '…' */`
    }
    for (const doc of node.jsDoc ?? []) visit(doc);
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile(file, code, ts.ScriptTarget.Latest));
  return found;
}

function resolve(files, from, specifier, aliases = ALIASES) {
  if (aliases.has(specifier)) return aliases.get(specifier);
  const base = specifier.startsWith('@/') ? path.posix.normalize(`src/${specifier.slice(2)}`) : path.posix.join(path.posix.dirname(from), specifier);
  // A `.js` or `.jsx` specifier also names the TypeScript source of that module, as TypeScript's bundler resolution does.
  const bases = /\.jsx?$/.test(base) ? [base, base.replace(/\.jsx?$/, '')] : [base];
  return bases.flatMap(b => EXTENSIONS.map(ext => b + ext)).find(file => files.has(file)) ?? base;
}

// The leading string of a computed `import(…)` names a module, or else the start of a folder path: `'../home' + '/HomeView'`
// and `'@/features' + '/trade-desk/open'` are read as `…/views/home/` and `src/features/`, so the folder rules see them.
function prefixTarget(files, from, prefix, aliases) {
  const target = resolve(files, from, prefix, aliases);
  return files.has(target) || target.endsWith('/') ? target : `${target}/`;
}

// Each import cycle once, as a path: Tarjan's strongly connected components over the sorted graph, then a walk from the
// component's first file back to itself.
function findCycles(graph) {
  const index = new Map(), low = new Map(), stack = [], cycles = [];
  const connect = v => {
    index.set(v, index.size);
    low.set(v, index.get(v));
    stack.push(v);
    for (const w of graph.get(v)) {
      if (!index.has(w)) connect(w);
      if (stack.includes(w)) low.set(v, Math.min(low.get(v), low.get(w)));
    }
    if (low.get(v) !== index.get(v)) return;
    const members = new Set(stack.splice(stack.indexOf(v)));
    if (members.size > 1 || graph.get(v).has(v)) cycles.push(cycleThrough(graph, [...members].sort()[0], members));
  };
  for (const v of [...graph.keys()].sort()) if (!index.has(v)) connect(v);
  return cycles;
}

function cycleThrough(graph, start, members) {
  const trail = [start], seen = new Set(trail);
  const walk = v => [...graph.get(v)].some(w => {
    if (w === start) return true;
    if (!members.has(w) || seen.has(w)) return false;
    seen.add(w);
    trail.push(w);
    if (walk(w)) return true;
    trail.pop();
    return false;
  });
  walk(start);
  return [...trail, start];
}

/**
 * Violations in `files`: a Map of repository-relative path (forward slashes) → source code. `policy` is the data-domain
 * policy and `aliases` the exact tsconfig.json aliases (`aliasesFrom`), both read from the repository by default.
 */
export function findViolations(files, policy = POLICY, aliases = ALIASES) {
  const violations = [];
  const graph = new Map();
  const allowed = new Set(policy.dependencies.map(d => `${d.from} → ${d.to}`));
  const nodeRelative = new Set(policy.nodeRelativeImports.map(e => `${e.file} ${e.specifier}`));
  for (const [file, code] of files) {
    if (MISPLACED_TEST.test(file)) {
      violations.push(`${file}: unit tests and fixtures live in tests/ (tests/unit mirrors src/)`);
      continue;
    }
    const layer = layerOf(file);
    const edges = new Set();
    graph.set(file, edges);
    // Shared code neither reads configuration nor does I/O: the next layer does, and passes data or a transport in.
    if (layer === 'shared' && /\bprocess\.env\b/.test(code)) violations.push(`${file}: shared code reads the environment`);
    if (layer === 'shared' && /\bfetch\(/.test(code)) violations.push(`${file}: shared code calls fetch`);
    if (/\bimport\.meta\.env\b/.test(code)) violations.push(`${file}: import.meta.env belongs to the retired Vite frontend`);
    for (const { specifier, typeOnly, computed } of importsOf(file, code)) {
      if (LEGACY_PACKAGE.test(specifier)) violations.push(`${file} → ${specifier} (the Vite frontend is retired)`);
      else if (layer === 'shared' && NEXT_PACKAGE.test(specifier)) violations.push(`${file} (shared) → ${specifier} (a Next.js package: use the port)`);
      if (!isLocal(specifier)) continue;
      const target = computed ? prefixTarget(files, file, specifier, aliases) : resolve(files, file, specifier, aliases);
      if (layer === 'shared' && !PORTS.has(specifier) && layerOf(target) === 'next') violations.push(`${file} (shared) → ${specifier} (next layer)`);
      violations.push(...directionViolations(file, specifier, target));
      if (computed) continue;
      // A misplaced test or fixture is reported above and is no node of the graph.
      if (files.has(target) && !MISPLACED_TEST.test(target) && !typeOnly) edges.add(target);
      violations.push(...dataViolations(file, specifier, target, allowed, nodeRelative));
    }
  }
  for (const cycle of findCycles(graph)) violations.push(`import cycle: ${cycle.join(' → ')}`);
  return violations;
}

// An import inside shared code against its direction, or from one route's view into another's. Only a view (or a route
// file of the next layer) imports a view: every other shared module, whatever its folder, does not. A route may import its
// own sub-routes (views/products/ProductView picks a product's page), never the reverse or a sibling.
function directionViolations(file, specifier, target) {
  const violations = SHARED_DIRECTION.filter(([from, to]) => from.test(file) && to.test(target))
    .map(([, , rule]) => `${file} → ${specifier} (${rule})`);
  if (layerOf(file) === 'shared' && !file.startsWith('src/views/') && target.startsWith('src/views/')) {
    violations.push(`${file} → ${specifier} (only a route file or a view imports a view)`);
  }
  const from = routeOf(file), to = routeOf(target);
  if (from && to && to !== from && !to.startsWith(`${from}/`)) violations.push(`${file} → ${specifier} (a view never imports another view)`);
  return violations;
}

// An import between two folders of src/data/: a dependency the policy lists, through `@/data/…` or an exact Node exception.
function dataViolations(file, specifier, target, allowed, nodeRelative) {
  const from = domainOf(file), to = domainOf(target);
  if (!from || !to || from === to) return [];
  const violations = [];
  if (!allowed.has(`${from} → ${to}`)) violations.push(`${file} → ${specifier} (data ${from} → ${to} is not in scripts/data-domain-policy.json)`);
  if (specifier.startsWith('.') && !nodeRelative.has(`${file} ${specifier}`)) {
    violations.push(`${file} → ${specifier} (across data folders: import @/data/…; a relative import only for a module plain Node loads, listed in scripts/data-domain-policy.json)`);
  }
  return violations;
}

/** Entries of the data-domain policy that no import of `files` uses any more. */
export function unusedPolicy(files, policy = POLICY) {
  const used = new Set();
  for (const [file, code] of files) {
    if (!domainOf(file) || MISPLACED_TEST.test(file)) continue;
    for (const { specifier, computed } of importsOf(file, code)) {
      if (computed) continue;
      used.add(`${file} ${specifier}`);
      if (isLocal(specifier)) used.add(`${domainOf(file)} → ${domainOf(resolve(files, file, specifier))}`);
    }
  }
  return [
    ...policy.dependencies.filter(d => !used.has(`${d.from} → ${d.to}`)).map(d => `data-domain-policy.json: no import uses ${d.from} → ${d.to}`),
    ...policy.nodeRelativeImports.filter(e => !used.has(`${e.file} ${e.specifier}`)).map(e => `data-domain-policy.json: ${e.file} no longer imports ${e.specifier}`),
  ];
}

function* sources(root, dir) {
  for (const entry of readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const file = `${dir}/${entry.name}`;
    if (entry.isDirectory()) yield* sources(root, file);
    else if (/\.(js|jsx|ts|tsx)$/.test(entry.name) || MISPLACED_TEST.test(file)) yield file;
  }
}

/** The files the check reads, as `findViolations` takes them. Read together: one by one, a fresh checkout on Windows took most of a test's five seconds. */
export async function repositoryFiles(root = path.resolve(import.meta.dirname, '..')) {
  // scripts/ is not a layer: it is walked only for a misplaced test.
  const misplaced = [...sources(root, 'scripts')].filter(file => MISPLACED_TEST.test(file));
  const paths = [...sources(root, 'src'), ...sources(root, 'app'), ...misplaced, 'proxy.ts', 'next.config.ts'];
  return new Map(await Promise.all(paths.map(async file => /** @type {[string, string]} */ ([file, await readFile(path.join(root, file), 'utf8')]))));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = await repositoryFiles();
  const violations = [...findViolations(files), ...unusedPolicy(files)];
  if (violations.length) {
    console.error(`Layer boundary violations (scripts/check-boundaries.js):\n  ${violations.join('\n  ')}`);
    process.exit(1);
  }
  console.log('Layer boundaries: OK');
}
