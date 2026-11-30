import { execSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import AdmZip from 'adm-zip';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const pkgPath = path.join(rootDir, 'package.json');
const otaConfigPath = path.join(rootDir, 'ota.config.json');
const distDir = path.join(rootDir, 'dist');
const publicDir = path.join(rootDir, 'public');
const releaseDir = path.join(rootDir, 'release');

const DEFAULT_RELEASE_BUNDLE_URL =
  'https://github.com/luanssales/calculadora3d-3DL/releases/latest/download/calculadora-3dl-ota.zip';

// Data fixa UTC para garantir ZIP 100% determinístico (mesmo SHA-256 em execuções no GitHub Actions)
const FIXED_ZIP_DATE = new Date('2026-01-01T00:00:00.000Z');

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf-8');
}

function parseArgs(argv) {
  let bump = null; // null | 'patch' | 'minor' | 'major'
  let notesOverride = null;
  let skipBuild = false;

  for (const arg of argv) {
    if (arg === '--bump') {
      bump = 'patch';
    } else if (arg.startsWith('--bump=')) {
      const val = arg.slice('--bump='.length).toLowerCase();
      if (val === 'patch' || val === 'minor' || val === 'major') {
        bump = val;
      }
    } else if (arg.startsWith('--notes=')) {
      notesOverride = arg.slice('--notes='.length).trim();
    } else if (arg === '--skip-build') {
      skipBuild = true;
    }
  }

  return { bump, notesOverride, skipBuild };
}

function bumpSemver(version, kind) {
  const parts = String(version || '1.0.0')
    .replace(/^v/i, '')
    .split('.')
    .map((p) => {
      const n = Number.parseInt(p, 10);
      return Number.isFinite(n) && n >= 0 ? n : 0;
    });
  while (parts.length < 3) parts.push(0);

  if (kind === 'major') {
    return `${parts[0] + 1}.0.0`;
  }
  if (kind === 'minor') {
    return `${parts[0]}.${parts[1] + 1}.0`;
  }
  return `${parts[0]}.${parts[1]}.${parts[2] + 1}`;
}

function collectDistFiles(dir, baseDir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const relPath = path.relative(baseDir, fullPath).split(path.sep).join('/');

    // Exclui metadados OTA de dentro do próprio pacote web ZIP
    if (relPath === 'ota' || relPath.startsWith('ota/') || relPath === 'version.json') {
      continue;
    }

    if (entry.isDirectory()) {
      results.push(...collectDistFiles(fullPath, baseDir));
    } else if (entry.isFile()) {
      results.push({ fullPath, relPath });
    }
  }

  return results.sort((a, b) => a.relPath.localeCompare(b.relPath));
}

function main() {
  const { bump, notesOverride, skipBuild } = parseArgs(process.argv.slice(2));

  const pkg = readJson(pkgPath);
  const otaConfig = fs.existsSync(otaConfigPath)
    ? readJson(otaConfigPath)
    : {
        buildCode: 1,
        minNativeBuildCode: 1,
        publicBaseUrl: 'https://luanssales.github.io/calculadora3d-3DL',
        bundleUrl: DEFAULT_RELEASE_BUNDLE_URL,
        notes: '',
      };

  // 1. Lê ou incrementa a versão do package.json (+ buildCode em ota.config.json)
  let version = String(pkg.version || '1.0.0').trim();
  let buildCode = Math.max(1, Math.floor(Number(otaConfig.buildCode) || 1));

  if (bump) {
    const previousVersion = version;
    version = bumpSemver(version, bump);
    buildCode += 1;
    pkg.version = version;
    otaConfig.buildCode = buildCode;
    if (notesOverride) {
      otaConfig.notes = notesOverride;
    }
    writeJson(pkgPath, pkg);
    writeJson(otaConfigPath, otaConfig);
    console.log(
      `[OTA] Versão incrementada (${bump}): v${previousVersion} -> v${version} (Build ${buildCode})`
    );
  } else if (notesOverride) {
    otaConfig.notes = notesOverride;
    writeJson(otaConfigPath, otaConfig);
  }

  const minNativeBuildCode = Math.max(1, Math.floor(Number(otaConfig.minNativeBuildCode) || 1));
  const notes = String(otaConfig.notes || '').trim();
  const bundleUrl = (
    process.env.OTA_BUNDLE_URL ||
    otaConfig.bundleUrl ||
    DEFAULT_RELEASE_BUNDLE_URL
  ).trim();

  // 2. Roda npm run build para compilar dist/ com a versão/buildCode atuais
  if (!skipBuild) {
    console.log('[OTA] Executando npm run build...');
    const npmBin = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    execSync(`${npmBin} run build`, { cwd: rootDir, stdio: 'inherit' });
  }

  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    console.error('[OTA] dist/index.html não encontrado após o build.');
    process.exit(1);
  }

  // Compacta o conteúdo da pasta dist/ de forma determinística em release/calculadora-3dl-ota.zip
  const files = collectDistFiles(distDir, distDir);
  if (files.length === 0) {
    console.error('[OTA] Nenhum arquivo encontrado em dist/ para empacotar.');
    process.exit(1);
  }

  const zip = new AdmZip();
  for (const file of files) {
    const buffer = fs.readFileSync(file.fullPath);
    zip.addFile(file.relPath, buffer, '', 0o644);
    const entry = zip.getEntry(file.relPath);
    if (entry) {
      entry.header.time = FIXED_ZIP_DATE;
      entry.header.attr = 0;
    }
  }

  fs.mkdirSync(releaseDir, { recursive: true });
  const zipOutputPath = path.join(releaseDir, 'calculadora-3dl-ota.zip');
  zip.writeZip(zipOutputPath);

  const zipBuffer = fs.readFileSync(zipOutputPath);
  const sha256 = crypto.createHash('sha256').update(zipBuffer).digest('hex');
  const sizeBytes = zipBuffer.length;

  // 3. Gera/atualiza public/version.json e copia para dist/version.json
  const manifest = {
    version,
    buildCode,
    minNativeBuildCode,
    bundleUrl,
    sha256,
    sizeBytes,
    publishedAt: new Date().toISOString(),
    notes,
  };

  const publicManifestPath = path.join(publicDir, 'version.json');
  const distManifestPath = path.join(distDir, 'version.json');
  writeJson(publicManifestPath, manifest);
  fs.copyFileSync(publicManifestPath, distManifestPath);

  console.log('');
  console.log('[OTA] Pacote OTA gerado com sucesso:');
  console.log(`  - Versão   : v${version} (Build ${buildCode}, minNative ${minNativeBuildCode})`);
  console.log(`  - Pacote   : release/calculadora-3dl-ota.zip (${(sizeBytes / 1024).toFixed(1)} KB)`);
  console.log(`  - SHA-256  : ${sha256}`);
  console.log(`  - Manifesto: public/version.json + dist/version.json`);
  console.log(`  - bundleUrl: ${bundleUrl}`);
  console.log('');
}

main();
