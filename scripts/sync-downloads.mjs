/*
 * Sincroniza os artefatos reais de build com o site de download.
 *
 * Uso (na raiz do projeto):
 *   node scripts/sync-downloads.mjs
 *
 * O que faz:
 *  1. Procura os instaladores gerados (Windows NSIS, Linux AppImage/deb, Android APK, código-fonte).
 *  2. Copia os encontrados para apps/web/public/downloads/ (servidos pelo site em ./downloads/...).
 *  3. Gera apps/web/src/lib/downloads.generated.ts com nome, tamanho e SHA-256 de cada arquivo —
 *     a página /baixar só mostra links para artefatos que realmente existem.
 */
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
const publicDir = join(root, 'apps', 'web', 'public', 'downloads');
const outFile = join(root, 'apps', 'web', 'src', 'lib', 'downloads.generated.ts');

function walk(dir, depth = 0) {
  if (!existsSync(dir) || depth > 5) return [];
  const found = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...walk(full, depth + 1));
    else found.push(full);
  }
  return found;
}

function humanSize(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

function sha256(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

const desktopRelease = join(root, 'apps', 'desktop', 'release');
const androidOutputs = join(root, 'apps', 'android', 'android', 'app', 'build', 'outputs', 'apk');
const extraDir = join(root, 'dist-artifacts');

const candidates = [
  {
    id: 'windows',
    file: `VYTRON-Setup-${version}.exe`,
    from: join(desktopRelease, `VYTRON-Setup-${version}.exe`),
  },
];

const releaseFiles = existsSync(desktopRelease) ? readdirSync(desktopRelease) : [];
const appImage = releaseFiles.find((f) => /\.AppImage$/i.test(f));
if (appImage) {
  candidates.push({
    id: 'linux-appimage',
    file: `VYTRON-${version}-linux-x86_64.AppImage`,
    from: join(desktopRelease, appImage),
  });
}
const deb = releaseFiles.find((f) => /\.deb$/i.test(f));
if (deb) {
  candidates.push({
    id: 'linux-deb',
    file: `VYTRON-${version}-linux-amd64.deb`,
    from: join(desktopRelease, deb),
  });
}

const apks = walk(androidOutputs)
  .filter((f) => /\.apk$/i.test(f))
  .sort((a, b) => {
    const score = (p) => (p.includes('release') ? 0 : 1) + (p.includes('unsigned') ? 1 : 0);
    return score(a) - score(b);
  });
if (apks[0]) {
  candidates.push({
    id: 'android',
    file: `VYTRON-${version}-android.apk`,
    from: apks[0],
  });
}

for (const src of [join(extraDir, `VYTRON-${version}-source.zip`), join(root, `VYTRON-${version}.zip`)]) {
  if (existsSync(src)) {
    candidates.push({ id: 'source', file: `VYTRON-${version}-source.zip`, from: src });
    break;
  }
}

rmSync(publicDir, { recursive: true, force: true });
mkdirSync(publicDir, { recursive: true });

const artifacts = [];
for (const c of candidates) {
  if (!existsSync(c.from)) {
    console.log(`[sync-downloads] ausente: ${relative(root, c.from)}`);
    continue;
  }
  const target = join(publicDir, c.file);
  copyFileSync(c.from, target);
  const bytes = statSync(target).size;
  artifacts.push({
    id: c.id,
    file: c.file,
    href: `./downloads/${c.file}`,
    sizeBytes: bytes,
    sizeLabel: humanSize(bytes),
    sha256: sha256(target),
  });
  console.log(`[sync-downloads] incluído: ${c.file} (${humanSize(bytes)})`);
}

const banner = `/*
 * ARQUIVO GERADO por scripts/sync-downloads.mjs — não edite manualmente.
 * Só contém artefatos que existem de fato em apps/web/public/downloads.
 */
export type ArtifactId = 'windows' | 'linux-appimage' | 'linux-deb' | 'android' | 'source';

export interface DownloadArtifact {
  id: ArtifactId;
  file: string;
  href: string;
  sizeBytes: number;
  sizeLabel: string;
  sha256: string;
}

export const APP_VERSION = '${version}';
export const DOWNLOADS_GENERATED_AT = '${new Date().toISOString()}';
export const DOWNLOAD_ARTIFACTS: DownloadArtifact[] = ${JSON.stringify(artifacts, null, 2)};
`;
writeFileSync(outFile, banner, 'utf8');
console.log(`[sync-downloads] ${artifacts.length} artefato(s) → ${relative(root, outFile)}`);

// O projeto Android copia apps/web/dist para os assets; removemos a pasta downloads
// para o APK não carregar instaladores de outras plataformas dentro de si.
const androidDownloads = join(root, 'apps', 'android', 'android', 'app', 'src', 'main', 'assets', 'public', 'downloads');
if (existsSync(androidDownloads)) {
  rmSync(androidDownloads, { recursive: true, force: true });
  console.log('[sync-downloads] removido: assets/public/downloads do projeto Android');
}
