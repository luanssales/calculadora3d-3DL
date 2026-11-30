import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const TARGET_DIRS = ['android', 'node_modules'];
const SKIP_DIRS = new Set(['.git', '.gradle', 'build', 'dist', 'release', '.bin', '.cache']);
const PROGUARD_REGEX = /getDefaultProguardFile\(\s*(['"])proguard-android\.txt\1\s*\)/g;

function isGradleFile(name) {
  return name.endsWith('.gradle') || name.endsWith('.gradle.kts');
}

function walkGradleFiles(dirPath, found = []) {
  if (!fs.existsSync(dirPath)) return found;

  let entries;
  try {
    entries = fs.readdirSync(dirPath, { withFileTypes: true });
  } catch {
    return found;
  }

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walkGradleFiles(fullPath, found);
    } else if (entry.isFile() && isGradleFile(entry.name)) {
      found.push(fullPath);
    }
  }

  return found;
}

function main() {
  const gradleFiles = [];
  for (const relDir of TARGET_DIRS) {
    walkGradleFiles(path.join(rootDir, relDir), gradleFiles);
  }

  const updatedFiles = [];

  for (const filePath of gradleFiles) {
    const original = fs.readFileSync(filePath, 'utf-8');
    if (!PROGUARD_REGEX.test(original)) {
      PROGUARD_REGEX.lastIndex = 0;
      continue;
    }
    PROGUARD_REGEX.lastIndex = 0;

    const updated = original.replace(
      PROGUARD_REGEX,
      'getDefaultProguardFile($1proguard-android-optimize.txt$1)'
    );

    if (updated !== original) {
      fs.writeFileSync(filePath, updated, 'utf-8');
      updatedFiles.push(path.relative(rootDir, filePath));
    }
  }

  if (updatedFiles.length > 0) {
    console.log(
      `[Android ProGuard] Corrigidos ${updatedFiles.length} arquivo(s) para proguard-android-optimize.txt:`
    );
    for (const file of updatedFiles) {
      console.log(`  - ${file}`);
    }
  } else {
    console.log(
      `[Android ProGuard] Verificados ${gradleFiles.length} arquivo(s) build.gradle — todos já compatíveis com proguard-android-optimize.txt.`
    );
  }
}

main();
