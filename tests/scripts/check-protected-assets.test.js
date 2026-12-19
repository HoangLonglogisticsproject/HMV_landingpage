import { test } from 'vitest';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PUBLIC_DOCUMENT, findViolations, readManifest, readTracked } from '../../scripts/check-protected-assets.js';

const APPROVED = {
  'public/favicon.png': 'a1', 'public/og-image.jpg': 'a2', 'src/assets/favicon.png': 'a3',
  'src/assets/golden-fruit-scene.webp': 'a4', 'src/assets/passion-fruit/orchard-trellis.webp': 'a5',
};
const BASELINE = 'tests/next-visual/visual.spec.js-snapshots/en-home-chromium-desktop-linux.png';
// The approved files are always tracked here, so only the files under test can be violations (no stale entries).
const check = (files, extra = {}) => findViolations([...files, ...Object.keys(APPROVED)], { manifest: APPROVED, ...extra });

test('the approved public assets, the visual baselines and ordinary files pass', () => {
  assert.deepEqual(check([
    ...Object.keys(APPROVED), BASELINE, 'docs/architecture/PASSION_FRUIT.md', 'public/llms.txt', 'src/data/passion-fruit/passionFruitPages.js',
  ]), []);
});

test('an image that is not in the manifest is refused, in every format and letter case', () => {
  for (const file of [
    'src/assets/passion-fruit/new.webp', 'src/assets/passion-fruit/new.WEBP', 'src/assets/new.avif', 'src/assets/new.AVIF', 'src/assets/new.Avif',
    'src/assets/new.jxl', 'src/assets/new.heic', 'src/assets/new.HEIF', 'src/assets/new.jpg', 'src/assets/new.JPG', 'src/assets/new.jpeg', 'src/assets/new.png',
    'src/assets/new.gif', 'src/assets/new.bmp', 'src/assets/new.tif', 'src/assets/new.TIFF', 'src/assets/new.svg', 'src/assets/new.ico', 'src/assets/new.apng',
    'src/assets/new.dng', 'src/assets/new.cr2', 'src/assets/ảnh vùng trồng.jpg', 'docs/architecture/figure.png', 'tests/screenshots/home.png',
    'tests/next-visual/other-folder/x.png', 'tests/next-visual/visual.spec.js-snapshots/nested/x.png', 'public/photo.png', 'scripts/original.tif',
  ]) assert.equal(check([file]).length, 1, file);
});

test('an approved name with other content is refused, and an entry for a file that is gone is stale', () => {
  const same = { 'public/favicon.png': 'a1' };
  assert.deepEqual(findViolations(['public/favicon.png'], { manifest: same, ids: same }), []);
  assert.equal(findViolations(['public/favicon.png'], { manifest: same, ids: { 'public/favicon.png': 'other' } }).length, 1);
  assert.equal(findViolations([], { manifest: same }).length, 1);
});

test('names that exist on the Object prototype are not approved by inheritance', () => {
  for (const file of ['constructor.webp', '__proto__.avif', 'toString.png', 'hasOwnProperty.jpg']) assert.equal(check([file]).length, 1, file);
});

test('private design references, supplier and customer papers and archives are refused', () => {
  for (const file of [
    'specs/references/mockup.png', 'specs/references/notes.md', 'private/anything.txt', 'internal/prices.csv', 'suppliers/list.txt', 'supplier/list.txt',
    'docs/quotation.pdf', 'docs/contract.docx', 'data/prices.xlsx', 'data/customers.csv', 'backup.zip', 'mail.eml', 'BACKUP.ZIP',
    'docs/supplier-quotes.tar.gz', 'docs/quotes.tar', 'docs/quotes.tgz', 'docs/quotes.tar.bz2', 'docs/quotes.tar.xz', 'data/dump.gz', 'data/dump.zst', 'media.iso',
  ]) assert.equal(check([file]).length, 1, file);
});

test('everything under passion-fruit/private-sources is refused: any depth, extension, letter case and manifest entry', () => {
  const root = 'src/assets/passion-fruit/private-sources';
  const files = [
    `${root}/farming/ảnh vùng trồng.jpg`, `${root}/operations/chanh dây organic.jpg`, `${root}/product/chanh day 2.png`, `${root}/v2-media/signature-drinks.png`,
    `${root}/v2-media/signature-drinks.webp`, `${root}/v2-media/notes.txt`, `${root}/README`, `${root}/a/b/c/d/deep.avif`, `${root}/quote.pdf`,
    'src/assets/Passion-Fruit/Private-Sources/x.webp', 'src/assets/passion-fruit/PRIVATE-SOURCES/x.md',
  ];
  for (const file of files) assert.equal(check([file]).length, 1, file);
  // An approval, even one with the right blob id, does not admit it.
  for (const file of files) assert.equal(findViolations([file], { manifest: { [file]: 'x' }, ids: { [file]: 'x' } }).length, 1, file);
  // The production folders next to it are not private.
  assert.deepEqual(findViolations(['src/assets/passion-fruit/production/retail/x.webp'], { manifest: { 'src/assets/passion-fruit/production/retail/x.webp': 'x' } }), []);
});

test('unfinished browser downloads are refused: any folder, any letter case, even with a manifest entry', () => {
  const files = [
    'src/assets/passion-fruit/production/foodservice/Unconfirmed 235061.crdownload', 'src/assets/new.webp.crdownload', 'public/photo.CRDOWNLOAD',
    'src/assets/passion-fruit/hero.png.part', 'hero.PART', 'src/assets/x.jpg.download', 'x.Download',
  ];
  for (const file of files) {
    assert.equal(check([file]).length, 1, file);
    assert.equal(findViolations([file], { manifest: { [file]: 'x' }, ids: { [file]: 'x' } }).length, 1, file);
  }
  // A name that merely contains the word is not a download.
  assert.deepEqual(check(['docs/download-guide.md', 'src/data/partners.js']), []);
});

test('Git ignores unfinished downloads in any letter case, even on a case-sensitive file system', () => {
  const root = path.resolve(import.meta.dirname, '../..');
  for (const file of ['a/Unconfirmed 1.crdownload', 'a/Unconfirmed 1.CRDOWNLOAD', 'b.CrDownload', 'c.part', 'c.PART', 'd.Part', 'e.download', 'e.DOWNLOAD', 'f.DownLoad']) {
    // `check-ignore -q` exits 0 for an ignored path and 1 otherwise; the case-sensitive mode is Linux's.
    assert.doesNotThrow(() => execFileSync('git', ['-c', 'core.ignorecase=false', 'check-ignore', '-q', file], { cwd: root, stdio: 'pipe' }), file);
  }
});

test('a force-added file inside private-sources is refused in the index and in a commit', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'protected-private-'));
  const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: dir, stdio: 'pipe' }).toString();
  try {
    git('init', '-q');
    mkdirSync(path.join(dir, 'src/assets/passion-fruit/private-sources/v2-media'), { recursive: true });
    writeFileSync(path.join(dir, '.gitignore'), '/src/assets/passion-fruit/private-sources/\n');
    writeFileSync(path.join(dir, 'src/assets/passion-fruit/private-sources/v2-media/concept.png'), 'private bytes');
    git('add', '-A');
    assert.deepEqual(readTracked(dir).files, ['.gitignore'], 'the ignore rule keeps it out of git add -A');
    git('add', '-f', 'src/assets/passion-fruit/private-sources/v2-media/concept.png');
    const staged = readTracked(dir);
    const file = 'src/assets/passion-fruit/private-sources/v2-media/concept.png';
    // Approved by path and blob id, it is still refused.
    assert.equal(findViolations(staged.files, { manifest: { [file]: staged.ids[file] }, ids: staged.ids }).length, 1);
    git('commit', '-q', '-m', 'x');
    const committed = readTracked(dir, 'HEAD');
    assert.equal(findViolations(committed.files, { manifest: { [file]: committed.ids[file] }, ids: committed.ids }).length, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a violation names what to do about it; redacted for public logs it shows no file name', () => {
  const [message] = check(['src/assets/x.jpg']);
  assert.match(message, /^src\/assets\/x\.jpg: /);
  const secret = 'src/assets/passion-fruit/Acme Farms Co price list.AVIF';
  const [redacted] = check([secret], { redact: true });
  assert.match(redacted, /^src\/assets\/passion-fruit\/<file [0-9a-f]{8}>\.avif: /);
  assert.ok(!/Acme|price/i.test(redacted));
  assert.ok(!/Acme/.test(check(['specs/references/Acme.png', 'docs/Acme quote.pdf', 'src/assets/Acme.png'], { redact: true }).join(' ')));
  assert.deepEqual(check([]), []);
});

test('the committed manifest covers exactly the tracked images, and is checked against the real index', () => {
  const root = path.resolve(import.meta.dirname, '../..');
  const { files, ids, modes } = readTracked(root);
  assert.deepEqual(findViolations(files, { manifest: readManifest(root), ids, modes }), []);
});

test('against a real Git repository: the index and a commit are both checked, a staged AVIF fails before it is committed', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'protected-assets-'));
  const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: dir, stdio: 'pipe' }).toString();
  try {
    git('init', '-q');
    mkdirSync(path.join(dir, 'src/assets'), { recursive: true });
    writeFileSync(path.join(dir, 'src/assets/ok.webp'), 'approved bytes');
    writeFileSync(path.join(dir, 'src/assets/new.AVIF'), 'unreviewed bytes');
    git('add', '-A');
    const { files, ids } = readTracked(dir);
    assert.deepEqual(files.sort(), ['src/assets/new.AVIF', 'src/assets/ok.webp']);
    const manifest = { 'src/assets/ok.webp': ids['src/assets/ok.webp'] };
    assert.equal(findViolations(files, { manifest, ids }).length, 1);
    git('commit', '-q', '-m', 'x');
    const committed = readTracked(dir, 'HEAD');
    assert.deepEqual(committed.ids, ids);
    assert.equal(findViolations(committed.files, { manifest, ids: committed.ids }).length, 1);
    writeFileSync(path.join(dir, 'src/assets/ok.webp'), 'swapped bytes');
    git('add', '-A');
    const swapped = readTracked(dir);
    assert.equal(findViolations(swapped.files, { manifest: { ...manifest, 'src/assets/new.AVIF': ids['src/assets/new.AVIF'] }, ids: swapped.ids }).length, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the approvals are those of the snapshot checked: an unstaged edit of the manifest approves nothing that is staged', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'protected-manifest-'));
  const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: dir, stdio: 'pipe' }).toString();
  const manifestFile = path.join(dir, 'scripts/approved-assets.json');
  try {
    git('init', '-q');
    mkdirSync(path.join(dir, 'scripts'), { recursive: true });
    mkdirSync(path.join(dir, 'src/assets'), { recursive: true });
    writeFileSync(manifestFile, JSON.stringify({ assets: {} }));
    git('add', 'scripts');
    git('commit', '-q', '-m', 'manifest');
    // The image is staged; its approval is only in the working tree.
    writeFileSync(path.join(dir, 'src/assets/new.avif'), 'unreviewed bytes');
    git('add', 'src/assets/new.avif');
    const { files, ids } = readTracked(dir);
    writeFileSync(manifestFile, JSON.stringify({ assets: { 'src/assets/new.avif': ids['src/assets/new.avif'] } }));
    assert.deepEqual(readManifest(dir), {});
    assert.equal(findViolations(files, { manifest: readManifest(dir), ids }).length, 1);
    // Staged together, the approval counts, in the index and in the commit that follows.
    git('add', 'scripts/approved-assets.json');
    assert.equal(findViolations(files, { manifest: readManifest(dir), ids }).length, 0);
    git('commit', '-q', '-m', 'image and approval');
    const committed = readTracked(dir, 'HEAD');
    assert.deepEqual(findViolations(committed.files, { manifest: readManifest(dir, 'HEAD'), ids: committed.ids }), []);
    // The earlier commit holds the manifest without it: that snapshot has no approval, whatever the disk says.
    assert.deepEqual(readManifest(dir, 'HEAD~1'), {});
    // A snapshot without a manifest approves nothing.
    assert.deepEqual(readManifest(dir, '4b825dc642cb6eb9a060e54bf8d69288fbee4904'), {});
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the pre-push hook checks every commit a push publishes: a file added in one commit and removed in the next is refused', () => {
  const root = path.resolve(import.meta.dirname, '../..');
  const dir = mkdtempSync(path.join(tmpdir(), 'protected-push-'));
  const remote = path.join(dir, 'remote.git');
  const work = path.join(dir, 'work');
  const run = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd, stdio: 'pipe' }).toString();
  try {
    mkdirSync(work, { recursive: true });
    run(dir, 'init', '-q', '--bare', remote);
    run(work, 'init', '-q', '-b', 'main');
    mkdirSync(path.join(work, 'scripts'), { recursive: true });
    mkdirSync(path.join(work, '.githooks'), { recursive: true });
    copyFileSync(path.join(root, 'scripts/check-protected-assets.js'), path.join(work, 'scripts/check-protected-assets.js'));
    copyFileSync(path.join(root, '.githooks/pre-push'), path.join(work, '.githooks/pre-push'));
    writeFileSync(path.join(work, 'package.json'), '{"type":"module"}');
    writeFileSync(path.join(work, 'scripts/approved-assets.json'), '{"assets":{}}');
    run(work, 'config', 'core.hooksPath', '.githooks');
    run(work, 'remote', 'add', 'origin', remote);
    run(work, 'add', '-A');
    run(work, 'commit', '-q', '-m', 'base');
    run(work, 'push', '-q', 'origin', 'main');
    // A clean commit is published.
    writeFileSync(path.join(work, 'notes.md'), 'notes');
    run(work, 'add', 'notes.md');
    run(work, 'commit', '-q', '-m', 'clean');
    run(work, 'push', '-q', 'origin', 'main');
    // A adds a supplier document, B removes it: the tip is clean, the history is not.
    writeFileSync(path.join(work, 'quotation.pdf'), 'confidential');
    run(work, 'add', 'quotation.pdf');
    run(work, 'commit', '-q', '-m', 'A');
    run(work, 'rm', '-q', 'quotation.pdf');
    run(work, 'commit', '-q', '-m', 'B');
    assert.equal(execFileSync('node', ['scripts/check-protected-assets.js'], { cwd: work, stdio: 'pipe' }).toString().includes('OK'), true);
    assert.throws(() => run(work, 'push', 'origin', 'main'));
    assert.equal(run(remote, 'rev-list', '--count', 'main').trim(), '2');
    // A new branch is checked the same way, and a branch without such a commit is published.
    assert.throws(() => run(work, 'push', 'origin', 'main:refs/heads/other'));
    run(work, 'checkout', '-q', '-b', 'clean-branch', 'HEAD~2');
    run(work, 'push', '-q', 'origin', 'clean-branch');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}, 60_000);

// ---- The one authorized public document (owner decision, PR #50) -------------------------------------------------------------
// The site's own checklist, at exactly this path, is the only workbook the repository may hold. The path is pinned here, so
// widening it is a conscious edit of this test as well as of the guard.
const RESOURCE = 'public/resources/hmv-supplier-quotation-checklist.xlsx';
const approvedResource = (extra = {}) => ({ manifest: { ...APPROVED, [RESOURCE]: 'w1' }, ids: { [RESOURCE]: 'w1' }, modes: { [RESOURCE]: '100644' }, ...extra });
// The approved images are always tracked here too, so the file under test is the only thing that can be a violation.
const checkResource = (files, options) => findViolations([...files, RESOURCE, ...Object.keys(APPROVED)], options);
// Every other file under test is approved in the manifest, with its id and a regular mode: nothing but its own name may refuse it.
const fullyApproved = file => approvedResource({
  manifest: { ...approvedResource().manifest, [file]: 'x1' }, ids: { [RESOURCE]: 'w1', [file]: 'x1' }, modes: { [RESOURCE]: '100644', [file]: '100644' },
});

test('the authorized checklist passes at its exact path, with its approved blob id, as a regular file; the path is pinned', () => {
  assert.equal(PUBLIC_DOCUMENT, RESOURCE);
  assert.deepEqual(checkResource([], approvedResource()), []);
  // Beside the approved images, a visual baseline and ordinary files.
  assert.deepEqual(checkResource([BASELINE, 'public/llms.txt', 'src/data/articles/resources.js'], approvedResource()), []);
});

test('the checklist without an approval, or with a missing, empty, non-string, inherited, different or unknown blob id, fails: closed', () => {
  const base = approvedResource();
  const cases = {
    'no manifest entry': { ...base, manifest: APPROVED },
    'an empty approval, even next to an empty id': { ...base, manifest: { ...APPROVED, [RESOURCE]: '' }, ids: { [RESOURCE]: '' } },
    'a non-string approval': { ...base, manifest: { ...APPROVED, [RESOURCE]: ['w1'] } },
    'an inherited approval': { ...base, manifest: Object.assign(Object.create({ [RESOURCE]: 'w1' }), APPROVED) },
    'no content id': { ...base, ids: {} },
    'another content id': { ...base, ids: { [RESOURCE]: 'w2' } },
    'no mode': { ...base, modes: {} },
  };
  for (const [name, options] of Object.entries(cases)) assert.equal(checkResource([], options).length, 1, name);
  // The three failures say what to do: approve it, re-approve it, or restore a regular file.
  assert.match(checkResource([], cases['no manifest entry'])[0], /^public\/resources\/hmv-supplier-quotation-checklist\.xlsx: a public document that is not in the approved-asset manifest/);
  assert.match(checkResource([], cases['another content id'])[0], /an approved public document whose content changed since its approval, or whose content id is unknown/);
  // Content that changed is refused until its new blob id is approved in the manifest.
  assert.deepEqual(checkResource([], { ...base, manifest: { ...APPROVED, [RESOURCE]: 'w2' }, ids: { [RESOURCE]: 'w2' } }), []);
});

test('the checklist must be a regular file: a symbolic link, an executable file or a submodule in its place fails', () => {
  for (const mode of ['120000', '100755', '160000', '040000', '', undefined]) {
    assert.equal(checkResource([], approvedResource({ modes: { [RESOURCE]: mode } })).length, 1, String(mode));
  }
  assert.match(checkResource([], approvedResource({ modes: { [RESOURCE]: '120000' } }))[0], /not a regular file \(a symbolic link, an executable or a submodule\)/);
});

test('every other Excel file fails, in any folder and format, beside the authorized one and with a manifest entry, a matching id and a regular mode', () => {
  const others = [
    'public/resources/other.xlsx', 'public/resources/hmv-supplier-quotation-checklist-v2.xlsx', 'public/resources/hmv-supplier-quotation-checklist-copy.xlsx',
    ...['xls', 'xlsm', 'xlsb', 'xlt', 'xltx', 'xltm', 'xla', 'xlam', 'xlw', 'XLSX', 'Xlsm'].map(ext => `public/resources/hmv-supplier-quotation-checklist.${ext}`),
    'data/prices.xlsx', 'src/data/customers.XLSX', 'docs/hmv-supplier-quotation-checklist.xlsx', 'public/hmv-supplier-quotation-checklist.xlsx', 'scripts/macro.xlsm',
  ];
  for (const file of others) assert.equal(checkResource([file], fullyApproved(file)).length, 1, file);
  // Without the manifest entry the message is the same: it is a document, not an unapproved image.
  assert.match(checkResource(['public/resources/other.xlsx'], approvedResource())[0], /^public\/resources\/other\.xlsx: a document, design source or archive/);
});

test('case variants, nested paths, trailing characters and lookalikes of the authorized name fail, whatever the manifest says', () => {
  const lookalikes = [
    'public/resources/HMV-Supplier-Quotation-Checklist.xlsx', 'public/resources/hmv-supplier-quotation-checklist.XLSX', 'public/resources/hmv-supplier-quotation-checklist.Xlsx',
    'Public/Resources/hmv-supplier-quotation-checklist.xlsx', 'PUBLIC/RESOURCES/hmv-supplier-quotation-checklist.xlsx', 'public/RESOURCES/hmv-supplier-quotation-checklist.xlsx',
    'public/resources/sub/hmv-supplier-quotation-checklist.xlsx', 'public/resources/a/b/c/hmv-supplier-quotation-checklist.xlsx', 'public/resources/resources/hmv-supplier-quotation-checklist.xlsx',
    'public/resource/hmv-supplier-quotation-checklist.xlsx', 'resources/hmv-supplier-quotation-checklist.xlsx', 'public/resources/hmv-supplier-quotation-checklist.xlsx.xlsx',
    'public/resources/hmv_supplier_quotation_checklist.xlsx', 'public/resources/hmv-supplier-quotation-checklist .xlsx', 'public/resources/hmv-supplier-quotation-chеcklist.xlsx',
    'public/resources/hmv-supplier-quotation-checklist.xlsx ', 'public/resources/hmv-supplier-quotation-checklist.xlsx.', 'public/resources/hmv-supplier-quotation-checklist.xlsx. ',
    './public/resources/hmv-supplier-quotation-checklist.xlsx', 'public/resources/../resources/hmv-supplier-quotation-checklist.xlsx',
    String.raw`public\resources\hmv-supplier-quotation-checklist.xlsx`,
  ];
  for (const file of lookalikes) {
    assert.notEqual(file, RESOURCE);
    assert.equal(checkResource([file], fullyApproved(file)).length, 1, JSON.stringify(file));
  }
});

test('a stale approval of the checklist fails: the file is gone, the manifest still lists it', () => {
  assert.equal(findViolations([...Object.keys(APPROVED)], { manifest: { ...APPROVED, [RESOURCE]: 'w1' } }).length, 1);
  assert.match(findViolations([...Object.keys(APPROVED)], { manifest: { ...APPROVED, [RESOURCE]: 'w1' } })[0], /in the approved-asset manifest but not tracked \(remove the entry\)/);
  // And a lookalike approved in the manifest is stale too when it is not tracked.
  assert.equal(findViolations([...Object.keys(APPROVED)], { manifest: { ...APPROVED, 'public/resources/other.xlsx': 'x' } }).length, 1);
});

test('private folders, prohibited documents and archives still fail, whatever the manifest and the workbook approval say', () => {
  const forbidden = [
    ...['private', 'internal', 'suppliers', 'supplier', 'specs/references', 'src/assets/passion-fruit/private-sources', 'src/assets/Passion-Fruit/Private-Sources'].map(dir => `${dir}/hmv-supplier-quotation-checklist.xlsx`),
    'private/anything.txt', 'internal/prices.csv', 'suppliers/list.txt',
    'public/resources/supplier-quotation.pdf', 'public/resources/contract.docx', 'public/resources/customers.csv', 'public/resources/backup.zip', 'public/resources/quotes.tar.gz',
    'public/resources/price-list.pptx', 'public/resources/mail.eml', 'public/resources/design.psd', 'docs/quotation.pdf', 'media.iso',
  ];
  for (const file of forbidden) assert.equal(checkResource([file], fullyApproved(file)).length, 1, file);
  // No approval admits a private folder: the message says why.
  assert.match(checkResource(['private/hmv-supplier-quotation-checklist.xlsx'], fullyApproved('private/hmv-supplier-quotation-checklist.xlsx'))[0], /a private folder/);
});

test('unfinished downloads still fail, beside the checklist and with a manifest entry', () => {
  for (const file of [`${RESOURCE}.crdownload`, `${RESOURCE}.part`, `${RESOURCE}.download`, `${RESOURCE}.CRDOWNLOAD`, 'public/resources/Unconfirmed 235061.crdownload', 'public/resources/hmv-supplier-quotation-checklist.PART']) {
    assert.equal(checkResource([file], fullyApproved(file)).length, 1, file);
    assert.match(checkResource([file], fullyApproved(file))[0], /an unfinished browser download/);
  }
});

test('existing approvals stay intact beside the checklist: an image still needs its path and content, a baseline is still a baseline', () => {
  assert.equal(checkResource(['src/assets/new.webp'], approvedResource()).length, 1);
  assert.equal(checkResource([], approvedResource({ ids: { [RESOURCE]: 'w1', 'public/favicon.png': 'changed' } })).length, 1);
  assert.deepEqual(checkResource([BASELINE, 'tests/next-visual/visual.spec.js-snapshots/vi-about-chromium-mobile-linux.png'], approvedResource()), []);
  assert.equal(checkResource(['tests/next-visual/other-folder/x.png'], approvedResource()).length, 1);
});

test('CI redaction: no violation about the checklist or any lookalike shows a file name', () => {
  const secret = 'public/resources/Acme price list.xlsx';
  for (const [files, options] of [
    [[RESOURCE], { manifest: {}, redact: true }],
    [[RESOURCE], { manifest: { [RESOURCE]: 'w1' }, ids: { [RESOURCE]: 'w2' }, modes: { [RESOURCE]: '100644' }, redact: true }],
    [[RESOURCE], { manifest: { [RESOURCE]: 'w1' }, ids: { [RESOURCE]: 'w1' }, modes: { [RESOURCE]: '120000' }, redact: true }],
    [[secret], { ...fullyApproved(secret), redact: true }],
    [['private/Acme.xlsx', 'public/resources/Acme.crdownload'], { redact: true }],
    [[], { manifest: { [secret]: 'x' }, redact: true }],
  ]) {
    const messages = findViolations(files, { manifest: {}, ...options });
    assert.ok(messages.length >= 1);
    for (const message of messages) {
      assert.match(message, /^[^:]*<file [0-9a-f]{8}>\.[a-z]+: /);
      assert.doesNotMatch(message, /Acme|price list|hmv-supplier-quotation-checklist/i);
    }
  }
});

test('readTracked reports the Git mode of every file, from the index and from a commit', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'protected-modes-'));
  const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: dir, stdio: 'pipe' }).toString();
  try {
    git('init', '-q');
    writeFileSync(path.join(dir, 'plain.txt'), 'plain');
    writeFileSync(path.join(dir, 'run.sh'), 'echo');
    git('add', '-A');
    git('update-index', '--chmod=+x', 'run.sh');
    const link = git('hash-object', '-w', '--stdin').trim();
    assert.match(link, /^[0-9a-f]{40}$/);
    git('update-index', '--add', '--cacheinfo', `120000,${link},linked.xlsx`);
    const staged = readTracked(dir);
    assert.deepEqual(staged.modes, { 'plain.txt': '100644', 'run.sh': '100755', 'linked.xlsx': '120000' });
    git('commit', '-q', '-m', 'x');
    assert.deepEqual(readTracked(dir, 'HEAD').modes, staged.modes);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// The real CLI, in a real repository, as the pre-commit hook and `npm run lint` run it: the workbook is admitted only as a
// regular file whose blob id is approved in the manifest of the snapshot checked (the index, or a commit with `--rev`).
test('through the real script: the checklist passes only with its staged approval, a changed file fails until re-approved, a symbolic link fails, CI hides the name', () => {
  const root = path.resolve(import.meta.dirname, '../..');
  const dir = mkdtempSync(path.join(tmpdir(), 'protected-resource-'));
  const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: dir, stdio: 'pipe' }).toString();
  // The script as `npm run lint` and the hooks run it: its exit status and what it printed (`env.CI` set: public logs).
  const guard = (args = [], env = {}) => {
    try {
      return { status: 0, output: execFileSync('node', ['scripts/check-protected-assets.js', ...args], { cwd: dir, stdio: 'pipe', env: { ...process.env, CI: '', ...env } }).toString() };
    } catch (error) {
      return { status: error.status, output: `${error.stdout}${error.stderr}` };
    }
  };
  // The manifest on disk: nothing approved, or one entry [path, blob id].
  const approve = entry => writeFileSync(path.join(dir, 'scripts/approved-assets.json'), JSON.stringify({ assets: entry ? { [entry[0]]: entry[1] } : {} }));
  const blob = file => git('hash-object', file).trim();
  try {
    git('init', '-q');
    mkdirSync(path.join(dir, 'scripts'), { recursive: true });
    mkdirSync(path.join(dir, 'public/resources'), { recursive: true });
    copyFileSync(path.join(root, 'scripts/check-protected-assets.js'), path.join(dir, 'scripts/check-protected-assets.js'));
    writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
    approve(null);
    git('add', '-A');
    git('commit', '-q', '-m', 'base');
    // 1. Staged without an approval: refused.
    const file = path.join(dir, RESOURCE);
    writeFileSync(file, 'workbook v1');
    git('add', RESOURCE);
    assert.equal(guard().status, 1);
    assert.match(guard().output, /a public document that is not in the approved-asset manifest/);
    // 2. Approved only in the working tree: still refused (the manifest of the index decides).
    approve([RESOURCE, blob(file)]);
    assert.equal(guard().status, 1);
    // 3. Approved in the index: admitted, and the commit and its snapshot are admitted too.
    git('add', 'scripts/approved-assets.json');
    assert.equal(guard().status, 0);
    git('commit', '-q', '-m', 'checklist');
    assert.equal(guard(['--rev', 'HEAD']).status, 0);
    // 4. The content changes: refused until the new blob id is approved; the committed snapshot is unaffected.
    writeFileSync(file, 'workbook v2');
    git('add', RESOURCE);
    assert.equal(guard().status, 1);
    assert.match(guard().output, /whose content changed since its approval/);
    assert.equal(guard(['--rev', 'HEAD']).status, 0);
    approve([RESOURCE, blob(file)]);
    git('add', 'scripts/approved-assets.json');
    assert.equal(guard().status, 0);
    // The reviewer's listing names nothing that is already approved.
    assert.deepEqual(JSON.parse(guard(['--manifest']).output), {});
    git('commit', '-q', '-m', 'v2');
    // 5. A symbolic link in its place, even approved by its own blob id: refused.
    const target = execFileSync('git', ['hash-object', '-w', '--stdin'], { cwd: dir, input: 'elsewhere.xlsx' }).toString().trim();
    git('rm', '-q', '-f', '--cached', RESOURCE);
    git('update-index', '--add', '--cacheinfo', `120000,${target},${RESOURCE}`);
    approve([RESOURCE, target]);
    git('add', 'scripts/approved-assets.json');
    const link = guard();
    assert.equal(link.status, 1);
    assert.match(link.output, /not a regular file/);
    // 6. Another workbook beside it, approved in the manifest: refused as a document.
    git('rm', '-q', '-f', '--cached', RESOURCE);
    writeFileSync(file, 'workbook v2');
    git('add', RESOURCE);
    writeFileSync(path.join(dir, 'public/resources/other.xlsx'), 'other');
    git('add', 'public/resources/other.xlsx');
    writeFileSync(path.join(dir, 'scripts/approved-assets.json'), JSON.stringify({ assets: { [RESOURCE]: blob(file), 'public/resources/other.xlsx': blob(path.join(dir, 'public/resources/other.xlsx')) } }));
    git('add', 'scripts/approved-assets.json');
    const other = guard();
    assert.equal(other.status, 1);
    assert.match(other.output, /public\/resources\/other\.xlsx: a document, design source or archive/);
    assert.doesNotMatch(other.output, /hmv-supplier-quotation-checklist\.xlsx:/);
    // 7. Where CI logs are public, no file name is printed.
    const ci = guard([], { CI: 'true' });
    assert.equal(ci.status, 1);
    assert.match(ci.output, /public\/resources\/<file [0-9a-f]{8}>\.xlsx: a document, design source or archive/);
    assert.doesNotMatch(ci.output, /other\.xlsx|hmv-supplier-quotation-checklist/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}, 60_000);