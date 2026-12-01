import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const SOURCE_LOGO = path.join(ROOT_DIR, 'public', 'logo.png');
const ASSETS_DIR = path.join(ROOT_DIR, 'assets');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const ANDROID_RES_DIR = path.join(ROOT_DIR, 'android', 'app', 'src', 'main', 'res');

if (!fs.existsSync(SOURCE_LOGO)) {
  console.error(`[Icones] Logo base nao encontrada em: ${SOURCE_LOGO}`);
  process.exit(1);
}

if (process.platform !== 'win32') {
  console.log('[Icones] Ambiente Linux/macOS detectado — mantendo icones oficiais 3DL versionados no repositorio.');
  process.exit(0);
}

fs.mkdirSync(ASSETS_DIR, { recursive: true });

// Gera um arquivo .ico multi-resolucao contendo frames PNG (suportado nativamente no Windows Vista+)
function writeMultiResIco(pngBuffersWithSizes, outPath) {
  const count = pngBuffersWithSizes.length;
  const headerSize = 6 + count * 16;
  const header = Buffer.alloc(headerSize);

  header.writeUInt16LE(0, 0); // Reserved
  header.writeUInt16LE(1, 2); // Type: 1 = ICO
  header.writeUInt16LE(count, 4); // Image count

  let offset = headerSize;
  for (let i = 0; i < count; i++) {
    const { size, buffer } = pngBuffersWithSizes[i];
    const entryOffset = 6 + i * 16;
    header.writeUInt8(size >= 256 ? 0 : size, entryOffset); // Width (0 = 256)
    header.writeUInt8(size >= 256 ? 0 : size, entryOffset + 1); // Height (0 = 256)
    header.writeUInt8(0, entryOffset + 2); // Color palette
    header.writeUInt8(0, entryOffset + 3); // Reserved
    header.writeUInt16LE(1, entryOffset + 4); // Color planes
    header.writeUInt16LE(32, entryOffset + 6); // Bits per pixel
    header.writeUInt32LE(buffer.length, entryOffset + 8); // Image data size
    header.writeUInt32LE(offset, entryOffset + 12); // Offset
    offset += buffer.length;
  }

  const finalBuf = Buffer.concat([header, ...pngBuffersWithSizes.map((item) => item.buffer)]);
  fs.writeFileSync(outPath, finalBuf);
}

// Monta a lista de PNGs a renderizar via System.Drawing (Windows nativo, zero dependencias extras)
const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256];
const TMP_ICO_DIR = path.join(ASSETS_DIR, '.tmp-ico');
fs.mkdirSync(TMP_ICO_DIR, { recursive: true });

const jobs = [
  // 1) Asset base 1024x1024 (fundo escuro 3DL #181030 + logo centralizada)
  {
    out: path.join(ASSETS_DIR, 'icon-base.png'),
    size: 1024,
    bg: '#181030',
    padding: 0.12,
    round: false,
  },
  // 2) Web / PWA
  {
    out: path.join(PUBLIC_DIR, 'icon-192.png'),
    size: 192,
    bg: '#181030',
    padding: 0.12,
    round: false,
  },
  {
    out: path.join(PUBLIC_DIR, 'icon-512.png'),
    size: 512,
    bg: '#181030',
    padding: 0.12,
    round: false,
  },
  {
    out: path.join(PUBLIC_DIR, 'apple-touch-icon.png'),
    size: 180,
    bg: '#181030',
    padding: 0.12,
    round: false,
  },
];

// 3) Frames para o Windows .ico e favicon.ico
for (const size of ICO_SIZES) {
  jobs.push({
    out: path.join(TMP_ICO_DIR, `ico-${size}.png`),
    size,
    bg: '#181030',
    padding: size <= 32 ? 0.06 : 0.1,
    round: false,
  });
}

// 4) Android mipmaps (somente se a pasta android/ existir)
const ANDROID_DENSITIES = [
  { folder: 'mipmap-mdpi', launcher: 48, foreground: 108 },
  { folder: 'mipmap-hdpi', launcher: 72, foreground: 162 },
  { folder: 'mipmap-xhdpi', launcher: 96, foreground: 216 },
  { folder: 'mipmap-xxhdpi', launcher: 144, foreground: 324 },
  { folder: 'mipmap-xxxhdpi', launcher: 192, foreground: 432 },
];

if (fs.existsSync(ANDROID_RES_DIR)) {
  for (const d of ANDROID_DENSITIES) {
    const dir = path.join(ANDROID_RES_DIR, d.folder);
    fs.mkdirSync(dir, { recursive: true });
    jobs.push(
      {
        out: path.join(dir, 'ic_launcher.png'),
        size: d.launcher,
        bg: '#181030',
        padding: 0.12,
        round: false,
      },
      {
        out: path.join(dir, 'ic_launcher_round.png'),
        size: d.launcher,
        bg: '#181030',
        padding: 0.14,
        round: true,
      },
      {
        out: path.join(dir, 'ic_launcher_foreground.png'),
        size: d.foreground,
        bg: 'transparent',
        padding: 0.22, // Safe zone de 66% para Android Adaptive Icons
        round: false,
      }
    );
  }
}

const jobsJsonPath = path.join(TMP_ICO_DIR, 'jobs.json');
fs.writeFileSync(jobsJsonPath, JSON.stringify({ source: SOURCE_LOGO, jobs }, null, 2), 'utf-8');

const psScript = `
Add-Type -AssemblyName System.Drawing
$cfg = Get-Content -Raw -Path $env:ICON_JOBS_JSON | ConvertFrom-Json
$src = [System.Drawing.Image]::FromFile($cfg.source)

foreach ($job in $cfg.jobs) {
  $size = [int]$job.size
  $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

  $g.Clear([System.Drawing.Color]::Transparent)

  if ($job.round) {
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddEllipse(0, 0, $size, $size)
    $g.SetClip($path)
  }

  if ($job.bg -ne 'transparent') {
    $bgColor = [System.Drawing.ColorTranslator]::FromHtml($job.bg)
    $brush = New-Object System.Drawing.SolidBrush($bgColor)
    $g.FillRectangle($brush, 0, 0, $size, $size)
    $brush.Dispose()
  }

  $pad = [double]$job.padding
  $maxW = $size * (1.0 - 2.0 * $pad)
  $maxH = $size * (1.0 - 2.0 * $pad)
  $scale = [Math]::Min($maxW / $src.Width, $maxH / $src.Height)
  $drawW = [float]($src.Width * $scale)
  $drawH = [float]($src.Height * $scale)
  $drawX = [float](($size - $drawW) / 2.0)
  $drawY = [float](($size - $drawH) / 2.0)

  $g.DrawImage($src, $drawX, $drawY, $drawW, $drawH)
  $g.Dispose()

  $outDir = Split-Path -Parent $job.out
  if (-not (Test-Path $outDir)) { New-Item -ItemType Directory -Path $outDir -Force | Out-Null }
  $bmp.Save($job.out, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

$src.Dispose()
`;

execFileSync('powershell', ['-NoProfile', '-Command', psScript], {
  env: { ...process.env, ICON_JOBS_JSON: jobsJsonPath },
  stdio: 'inherit',
});

// Empacota o Windows .ico multi-resolucao (assets/icon.ico) e o public/favicon.ico
const icoFrames = ICO_SIZES.map((size) => ({
  size,
  buffer: fs.readFileSync(path.join(TMP_ICO_DIR, `ico-${size}.png`)),
}));

writeMultiResIco(icoFrames, path.join(ASSETS_DIR, 'icon.ico'));
writeMultiResIco(
  icoFrames.filter((f) => f.size <= 64),
  path.join(PUBLIC_DIR, 'favicon.ico')
);

// Limpa pasta temporaria
fs.rmSync(TMP_ICO_DIR, { recursive: true, force: true });

console.log('[Icones] Todos os icones 3DL gerados com sucesso:');
console.log('  - Base 1024x1024 : assets/icon-base.png');
console.log('  - Windows ICO    : assets/icon.ico (16..256px)');
console.log('  - Web / PWA      : public/favicon.ico, icon-192.png, icon-512.png, apple-touch-icon.png');
if (fs.existsSync(ANDROID_RES_DIR)) {
  console.log('  - Android        : mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/ic_launcher*.png');
}
