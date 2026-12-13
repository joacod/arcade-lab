import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

// The three complete silhouettes interlock across column edges. Follow the
// empty gaps on each master before downsampling to separate transparent cells.
for (const theme of ['', 'deluxe/']) {
  const path = file => fileURLToPath(new URL(theme + file, import.meta.url));
  const master = await sharp(path('source/actions.png')).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = master.info;
  if (width !== 1254 || height !== 1254 || channels !== 4) throw new Error('Re-register the action master.');
  const sheets = [];
  for (let i = 0; i < 3; ++i) {
    const data = Buffer.from(master.data);
    const left = [0, 320, 754][i];
    for (let y = 0; y < height; y++) {
      const first = y < 600 ? 400 : 330;
      const second = y < 500 ? 875 : 750;
      const start = [0, first, second][i], end = [first, second, width][i];
      data.fill(0, y * width * 4, (y * width + start) * 4);
      data.fill(0, (y * width + end) * 4, (y + 1) * width * 4);
    }
    const input = await sharp(data, { raw: { width, height, channels } })
      .extract({ left, top: 0, width: [420, 560, 500][i], height })
      .resize({ height: 627 }).png().toBuffer();
    sheets.push({ input, left: [0, 210, 490][i], top: 0 });
  }
  await sharp({ create: { width: 740, height: 627, channels: 4, background: '#00000000' } })
    .composite(sheets).webp({ quality: 92 }).toFile(path('actions.webp'));
}
