import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { buildSeedCurriculum } from '../src/lib/curriculumCatalog.ts';
import { SAMPLE_DATASETS } from '../src/lib/sampleDatasets.ts';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const PHP_BACKEND_DIR = path.join(ROOT, 'php-backend');
const OUT_DIR = path.join(ROOT, 'dist-hostinger');
const ZIP_PATH = path.join(ROOT, 'dist-hostinger.zip');

if (!fs.existsSync(DIST_DIR)) {
  throw new Error('Missing dist/ directory. Run `vite build` before `build-hostinger.ts`.');
}
if (!fs.existsSync(PHP_BACKEND_DIR)) {
  throw new Error('Missing php-backend/ directory.');
}

fs.rmSync(OUT_DIR, { recursive: true, force: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

// 1. Copy compiled Vite SPA frontend
fs.cpSync(DIST_DIR, OUT_DIR, { recursive: true, force: true });

// 2. Copy PHP backend & Apache .htaccess files
fs.cpSync(PHP_BACKEND_DIR, OUT_DIR, { recursive: true, force: true });

// 3. Write pre-built curriculum seed & sample datasets JSON for PHP
const apiDir = path.join(OUT_DIR, 'api');
fs.mkdirSync(apiDir, { recursive: true });

const seedBundle = buildSeedCurriculum('system_admin');
fs.writeFileSync(
  path.join(apiDir, 'seed-curriculum.json'),
  JSON.stringify(seedBundle),
  'utf8'
);
fs.writeFileSync(
  path.join(apiDir, 'sample-datasets.json'),
  JSON.stringify(SAMPLE_DATASETS),
  'utf8'
);

// Ensure writable data/ and uploads/ directories exist with .htaccess guards
const dataDir = path.join(OUT_DIR, 'data');
const uploadsDir = path.join(OUT_DIR, 'uploads');
fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(uploadsDir, { recursive: true });
const denyHtaccess = `<IfModule mod_authz_core.c>
  Require all denied
</IfModule>
<IfModule !mod_authz_core.c>
  Order allow,deny
  Deny from all
</IfModule>
`;
fs.writeFileSync(path.join(dataDir, '.htaccess'), denyHtaccess, 'utf8');
fs.writeFileSync(path.join(uploadsDir, '.htaccess'), denyHtaccess, 'utf8');

// 4. Package dist-hostinger/ into dist-hostinger.zip for direct Hostinger File Manager upload
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function walkFiles(dir: string, base = dir): Array<{ relPath: string; absPath: string }> {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: Array<{ relPath: string; absPath: string }> = [];
  for (const entry of entries) {
    const absPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(absPath, base));
    } else if (entry.isFile()) {
      const relPath = path.relative(base, absPath).split(path.sep).join('/');
      files.push({ relPath, absPath });
    }
  }
  return files;
}

function createZipArchive(sourceDir: string, outZipPath: string): number {
  const files = walkFiles(sourceDir);
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  for (const file of files) {
    const raw = fs.readFileSync(file.absPath);
    const compressed = zlib.deflateRawSync(raw, { level: 6 });
    const useDeflate = compressed.length < raw.length;
    const payload = useDeflate ? compressed : raw;
    const method = useDeflate ? 8 : 0;
    const checksum = crc32(raw);
    const nameBuf = Buffer.from(file.relPath, 'utf8');

    const localHeader = Buffer.alloc(30 + nameBuf.length);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4); // version needed
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(raw.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);
    nameBuf.copy(localHeader, 30);

    localParts.push(localHeader, payload);

    const centralHeader = Buffer.alloc(46 + nameBuf.length);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4); // version made by
    centralHeader.writeUInt16LE(20, 6); // version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 flag
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(raw.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);
    nameBuf.copy(centralHeader, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + payload.length;
  }

  const centralSize = centralParts.reduce((sum, b) => sum + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  const archive = Buffer.concat([...localParts, ...centralParts, eocd]);
  fs.writeFileSync(outZipPath, archive);
  return files.length;
}

const fileCount = createZipArchive(OUT_DIR, ZIP_PATH);
const zipSizeMb = (fs.statSync(ZIP_PATH).size / (1024 * 1024)).toFixed(2);
console.log(
  `Built Hostinger PHP/HTML bundle in dist-hostinger/ and dist-hostinger.zip (${fileCount} files, ${zipSizeMb} MB).`
);
