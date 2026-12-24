// Builds test images for upload limits. Run from a folder where @playwright/test is installed (a web-qa project):
//   node <skill>/scripts/make-image-fixtures.js <outDir> [limitMB]
// All pictures are plain gradients: no people and no sensitive content.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { createRequire } = require('module');

const out = process.argv[2];
const limit = Number(process.argv[3] || 10);
if (!out) { console.log('Usage: node make-image-fixtures.js <outDir> [limitMB]'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const save = (name, buf) => fs.writeFileSync(path.join(out, name), buf);
const MB = 1024 * 1024;

const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = ~0; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (~c) >>> 0; };
const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const sum = Buffer.alloc(4); sum.writeUInt32BE(crc(body));
  return Buffer.concat([len, body, sum]);
};
// Grey PNG of any size. Rows are compressed as a stream, so huge dimensions give a small file.
async function png(w, h) {
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 0;
  const z = zlib.createDeflate();
  const parts = [];
  z.on('data', (d) => parts.push(d));
  const done = new Promise((r) => z.on('end', r));
  const row = Buffer.alloc(w + 1, 128); row[0] = 0;
  for (let y = 0; y < h; y++) if (!z.write(row)) await new Promise((r) => z.once('drain', r));
  z.end(); await done;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', Buffer.concat(parts)), chunk('IEND', Buffer.alloc(0))]);
}
// Extra bytes after the end of a JPEG are ignored by decoders: gives a valid picture of an exact size.
const pad = (buf, bytes) => Buffer.concat([buf, Buffer.alloc(bytes - buf.length)]);

(async () => {
  const { chromium } = createRequire(path.join(process.cwd(), 'x.js'))('@playwright/test');
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const draw = async (w, h, type) => Buffer.from((await page.evaluate(([w, h, type]) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#246'); g.addColorStop(1, '#ca8');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    return c.toDataURL(type, 0.9);
  }, [w, h, type])).split(',')[1], 'base64');

  const base = await draw(800, 600, 'image/jpeg');
  save('type-jpeg.jpg', base);
  save('type-png.png', await draw(800, 600, 'image/png'));
  save('type-webp.webp', await draw(800, 600, 'image/webp'));
  save('type-gif.gif', Buffer.from('R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==', 'base64'));
  const bmp = Buffer.alloc(58); bmp.write('BM'); bmp.writeUInt32LE(58, 2); bmp.writeUInt32LE(54, 10); bmp.writeUInt32LE(40, 14);
  bmp.writeInt32LE(1, 18); bmp.writeInt32LE(1, 22); bmp.writeUInt16LE(1, 26); bmp.writeUInt16LE(24, 28);
  save('type-bmp.bmp', bmp);
  save('type-tiff.tif', Buffer.from('49492a000800000000000000', 'hex'));
  save('type-heic.heic', Buffer.from('000000186674797068656963000000006d69663168656963', 'hex'));
  save('type-svg.svg', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>'));
  save('type-pdf.pdf', Buffer.from('%PDF-1.4\n%%EOF\n'));
  save('bad-empty.jpg', Buffer.alloc(0));
  save('bad-text.jpg', Buffer.from('this is not an image'));
  save('bad-truncated.jpg', base.subarray(0, Math.floor(base.length / 3)));
  save('bad-header-only.png', (await png(4, 4)).subarray(0, 33));
  save('name-webp-as.jpg', await draw(200, 200, 'image/webp'));

  for (const [name, bytes] of [[`size-under.jpg`, limit * MB - 1024], ['size-exact.jpg', limit * MB], ['size-over1.jpg', limit * MB + 1],
    ['size-2x.jpg', 2 * limit * MB], ['size-5x.jpg', 5 * limit * MB], ['size-10x.jpg', 10 * limit * MB]]) save(name, pad(base, bytes));

  for (const [w, h] of [[1, 1], [16, 16], [64, 64], [512, 512], [2048, 2048], [4000, 3000], [8000, 6000], [4000, 100], [100, 4000]])
    save(`res-${w}x${h}.jpg`, await draw(w, h, 'image/jpeg'));
  for (const [w, h] of [[12000, 12000], [20000, 20000], [60000, 10]]) save(`res-${w}x${h}.png`, await png(w, h));
  await browser.close();
  console.log(`${fs.readdirSync(out).length} files in ${path.resolve(out)}`);
})();
